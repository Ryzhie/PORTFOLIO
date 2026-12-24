#!/usr/bin/env node
/**
 * perf-brutal.mjs — the brutal rig.
 *
 * One command that answers Rishi's bar: "I should see no lag whatsoever."
 * It measures the rendered thing on a built head or on production, and prints
 * a pass/fail table against the bar:
 *
 *   - no long task over 50 ms on load
 *   - INP under 200 ms
 *   - 0 rAF frames and 0 running CSS animations on a time-based timeline when idle
 *   - no text that is never visible while it is in view, with motion off or no JS
 *   - no scroll jank
 *
 * Everything else it reports (FCP, LCP, TBT, TTI, CLS, request weight, ambient
 * cadence) is supporting evidence, not a bar, unless a bar is named in BAR.
 *
 * Usage
 *   npm run check:perf                          # starts `npm start` on a free port
 *   BASE=https://ryzhe.me npm run check:perf    # measures production
 *   BASE=http://127.0.0.1:3311 npm run check:perf
 *
 * Env
 *   BASE           target origin. Unset = start the built app on a free port.
 *   PERF_GPU       auto | gl | swiftshader. Default auto (real GPU when it works).
 *   PERF_ROUTES    comma-separated paths. Default: the eight reading routes.
 *   PERF_RUNS      repeats per route. Default 3. The row is the median; the
 *                  best and worst are printed beside it so contention shows.
 *   PERF_CPU       CPU throttle factor for a diagnostic pass. Default 1.
 *   PERF_VIEWPORT  WxH. Default 1440x950.
 *   PERF_JSON      JSON output path. Default perf-brutal.json.
 *   PERF_LABEL     label for this row set, e.g. "live ryzhe.me @ cf93a5c".
 *   PERF_QUICK     1 = home only, one run.
 *
 * Honesty rules this file keeps:
 *   - The GPU renderer string is read from the browser and printed. A
 *     SwiftShader row says SwiftShader in the table; it is never mixed with a
 *     real-GPU row.
 *   - The machine's load average is recorded before and after every run and
 *     printed in the header. A loaded box inflates every latency number, so
 *     the row is the median and the best/worst are shown.
 *   - A number that was not measured is printed as "—", never as a guess.
 *   - Scroll has no INP (scroll events are not interaction events). The rig
 *     measures scroll frame pacing and long tasks during scroll instead, and
 *     says so in the row name.
 *   - The fold gradient is the authorised ambient (CREW.md, Motion). While it
 *     is mounted, rAF frames are expected; the strict 0-frame assertion is
 *     made under reduced motion, where the shader mounts at speed 0.
 *
 * Companion gate: check:contrast-pixels (scripts/check-contrast-pixels.mjs)
 * is the rig's composited-pixel contrast scan — it screenshots the built page,
 * hides the text, and measures each text run's ink against the pixels actually
 * painted behind it. The technique is PR #9's author method (PROT-166).
 */

import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createServer } from "node:net";
import os from "node:os";

/* ── the bar ─────────────────────────────────────────────────────────────── */

const BAR = {
  longTasksOnLoad: 0, // count of tasks over 50 ms, navigation start → settle
  inp: 200, // ms, worst interaction
  idleRaf: 0, // frames in a 2 s idle window, reduced motion
  idleCssAnims: 0, // running CSS animations on a TIME-BASED timeline, duration > 50 ms or infinite
  scrollDropped: 0, // frames missed against the display's own cadence
  cls: 0.1, // from lighthouserc.json
  ambientFpsRatio: 0.9, // ambient canvas must hold 90% of the display rate
};

/* ── config ──────────────────────────────────────────────────────────────── */

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
};
const env = (name, fallback) => process.env[name] ?? fallback;

const QUICK = env("PERF_QUICK", "") === "1";
const ROUTES = (
  flag("routes", env("PERF_ROUTES", "")) ||
  (QUICK ? "/" : "/,/about,/explorations,/gallery,/journey,/socials,/projects,/gate")
)
  .split(",")
  .map((r) => r.trim())
  .filter(Boolean);
const RUNS = Number(flag("runs", env("PERF_RUNS", QUICK ? "1" : "3")));
const CPU = Number(flag("cpu", env("PERF_CPU", "1")));
const VIEWPORT = (() => {
  const [w, h] = flag("viewport", env("PERF_VIEWPORT", "1440x950")).split("x").map(Number);
  return { width: w || 1440, height: h || 950 };
})();
const GPU = flag("gpu", env("PERF_GPU", "auto"));
const LABEL = flag("label", env("PERF_LABEL", ""));
const JSON_OUT = resolve(flag("json", env("PERF_JSON", "perf-brutal.json")));
/* Contention gate. CREW.md's first triage cause for a red is "the machine is
   loaded", so the rig refuses to call a red on a loaded box: it waits for the
   load average to fall under PERF_MAX_LOAD before it starts, and marks any row
   measured above it CONTENDED instead of FAIL. A pass is always trustworthy —
   contention can only make a number worse. */
const MAX_LOAD = Number(env("PERF_MAX_LOAD", String(Math.max(1, Math.round(os.cpus().length * 0.75)))));
const QUIET_TIMEOUT = Number(env("PERF_QUIET_TIMEOUT", "600000")); // global, ms
const QUIET_PER_RUN = Number(env("PERF_QUIET_PER_RUN", "20000")); // per measurement, ms
const SETTLE = 3000; // ms after load before the load window closes
const IDLE_MS = 2000; // idle observation window
const QUIET_MS = 2000; // TTI quiet window (Lighthouse uses 5000; 2000 is stricter)

/* ── output ──────────────────────────────────────────────────────────────── */

const rows = [];
const record = (section, metric, bar, value, unit, verdict, detail = "") => {
  rows.push({ section, metric, bar, value, unit, verdict, detail });
  const shown = value === null || value === undefined ? "—" : `${value}${unit || ""}`;
  const barText =
    bar === null || bar === undefined
      ? ""
      : ` (bar ${typeof bar === "number" ? `${bar}${unit || ""}` : bar})`;
  console.log(
    `${verdict.padEnd(5)} ${section} · ${metric}: ${shown}${barText}${detail ? `  — ${detail}` : ""}`,
  );
};

/* A pass is a pass. A red on a loaded box is not a red — it is a rerun. */
const verdictOf = (ok, contended) => (ok ? "PASS" : contended ? "CONTENDED" : "FAIL");

/* ── helpers ─────────────────────────────────────────────────────────────── */

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const min = (xs) => (xs.length ? Math.min(...xs) : null);
const max = (xs) => (xs.length ? Math.max(...xs) : null);
const round = (n, d = 0) => (n === null || n === undefined ? null : Number(n.toFixed(d)));
const spread = (xs) => {
  const clean = xs.filter((x) => x !== null && x !== undefined);
  if (!clean.length) return "";
  const lo = round(min(clean), 0);
  const hi = round(max(clean), 0);
  return lo === hi ? "" : `best ${lo} / worst ${hi}`;
};

const waitForQuiet = async (maxLoad, timeoutMs) => {
  const t0 = Date.now();
  let load = os.loadavg()[0];
  while (load > maxLoad && Date.now() - t0 < timeoutMs) {
    await new Promise((r) => setTimeout(r, 4000));
    load = os.loadavg()[0];
  }
  return { quiet: load <= maxLoad, load: round(load, 2), waited: Date.now() - t0 };
};

const freePort = () =>
  new Promise((res, rej) => {
    const s = createServer();
    s.on("error", rej);
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });

const waitForHttp = async (url, timeoutMs = 90000) => {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const r = await fetch(url, { redirect: "manual" });
      if (r.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
};

/* ── the page-side probe ─────────────────────────────────────────────────── */

const INIT = () => {
  const P = (window.__perf = {
    long: [],
    loaf: [],
    events: [],
    shifts: 0,
    lcp: 0,
    fcp: 0,
    raf: 0,
    resources: [],
  });
  const origRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => {
    return origRaf((t) => {
      if (!cb || !cb.__perfMine) P.raf++;
      return cb(t);
    });
  };
  const observe = (type, fn, opts) => {
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) fn(e);
      }).observe({ type, buffered: true, ...opts });
    } catch {}
  };
  observe("longtask", (e) =>
    P.long.push({
      start: e.startTime,
      duration: e.duration,
      attribution: (e.attribution || []).map((a) => ({
        type: a.containerType,
        src: a.containerSrc,
        id: a.containerId,
        name: a.containerName,
      })),
    }),
  );
  /* LoAF is the attribution longtask lacks: it names the script, the function
     and the invoker behind a frame that ran long, so a red row says what to fix
     instead of only that something was slow. */
  observe("long-animation-frame", (e) =>
    P.loaf.push({
      start: e.startTime,
      duration: e.duration,
      blocking: e.blockingDuration,
      renderStart: e.renderStart,
      styleLayout: e.styleAndLayoutStart,
      scripts: (e.scripts || []).map((s) => ({
        src: s.sourceURL,
        fn: s.sourceFunctionName,
        invoker: s.invoker,
        type: s.invokerType,
        dur: s.duration,
        forcedStyle: s.forcedStyleAndLayoutDuration,
      })),
    }),
  );
  observe(
    "event",
    (e) =>
      P.events.push({
        name: e.name,
        start: e.startTime,
        duration: e.duration,
        interactionId: e.interactionId || 0,
        processingStart: e.processingStart,
        processingEnd: e.processingEnd,
      }),
    { durationThreshold: 16 },
  );
  observe("layout-shift", (e) => {
    if (!e.hadRecentInput) P.shifts += e.value;
  });
  observe("largest-contentful-paint", (e) => {
    P.lcp = Math.max(P.lcp, e.startTime);
  });
  observe("paint", (e) => {
    if (e.name === "first-contentful-paint") P.fcp = e.startTime;
  });
  observe("resource", (e) => P.resources.push({ start: e.startTime, end: e.responseEnd }));
};

/* TTI, Lighthouse-style but with a 2 s quiet window: the first moment after
   FCP from which a quiet window holds (no long task overlapping it, at most
   two requests in flight), reported as the end of the last long task before
   it. Returns null when the page never goes quiet inside the observation. */
const ttiFrom = (fcp, long, resources) => {
  if (!fcp) return null;
  const lastBusy = long.length ? Math.max(...long.map((l) => l.start + l.duration)) : 0;
  const horizon = Math.max(lastBusy, fcp) + QUIET_MS + 500;
  const inFlight = (t) => resources.filter((r) => r.start <= t && r.end > t).length;
  for (let t = Math.floor(fcp); t <= horizon; t += 50) {
    const winEnd = t + QUIET_MS;
    if (long.some((l) => l.start < winEnd && l.start + l.duration > t)) continue;
    let peak = 0;
    for (let s = t; s <= winEnd; s += 50) peak = Math.max(peak, inFlight(s));
    if (peak > 2) continue;
    const prior = long.filter((l) => l.start + l.duration <= t);
    return prior.length ? Math.max(...prior.map((l) => l.start + l.duration)) : fcp;
  }
  return null;
};

/* INP: the worst interaction latency, grouped by interactionId, taking the
   longest event in each interaction (the spec's definition). */
const inpFrom = (events) => {
  const byId = new Map();
  for (const e of events) {
    if (!e.interactionId) continue;
    const cur = byId.get(e.interactionId);
    if (!cur || e.duration > cur.duration) byId.set(e.interactionId, e);
  }
  const latencies = [...byId.values()].map((e) => e.duration);
  return { inp: max(latencies), count: latencies.length, events: [...byId.values()] };
};

/* ── browser ─────────────────────────────────────────────────────────────── */

const GPU_ARGS = {
  gl: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"],
  swiftshader: [],
};

const launch = async (backend) => {
  const browser = await chromium.launch({
    headless: true,
    args: [...(GPU_ARGS[backend] || []), "--force-device-scale-factor=1"],
  });
  const page = await browser.newPage();
  await page.goto("about:blank");
  const renderer = await page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return "no-webgl";
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  await page.close();
  return { browser, renderer, software: /swiftshader|llvmpipe|software/i.test(renderer) };
};

const openBrowser = async () => {
  if (GPU === "swiftshader") return { ...(await launch("swiftshader")), backend: "swiftshader" };
  if (GPU === "gl") return { ...(await launch("gl")), backend: "gl" };
  const gl = await launch("gl");
  if (!gl.software) return { ...gl, backend: "gl" };
  await gl.browser.close();
  return { ...(await launch("swiftshader")), backend: "swiftshader" };
};

/* The display's own cadence, measured on a blank page: the bar for "did the
   ambient hold its frame rate" has to come from the panel, not a constant. */
const measureRefresh = async (browser) => {
  const page = await browser.newPage();
  await page.goto("about:blank");
  const hz = await page.evaluate(
    () =>
      new Promise((res) => {
        const ts = [];
        const tick = (t) => {
          ts.push(t);
          if (ts.length < 90) requestAnimationFrame(tick);
          else {
            const d = [];
            for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);
            const s = d.sort((a, b) => a - b);
            const m = s[s.length >> 1];
            res(m > 0 ? Math.round(1000 / m) : 60);
          }
        };
        requestAnimationFrame(tick);
      }),
  );
  await page.close();
  return hz;
};

/* ── per-route measurement ───────────────────────────────────────────────── */

/* Idle reads three things at once: how many rAF callbacks the page scheduled
   (the rule's number), the cadence the panel actually delivered (the lag
   number), and which CSS animations are still running on a time-based
   timeline (scroll-driven ones are counted separately and never gated). The cadence comes from
   the sampler's own timestamps, not from the callback count — a page can
   schedule two callbacks per frame and still be perfectly smooth. */
const readIdle = (page, ms) =>
  page.evaluate(async (windowMs) => {
    const P = window.__perf;
    const before = P.raf;
    const stamps = [];
    let stop = false;
    const tick = (t) => {
      stamps.push(t);
      if (!stop) requestAnimationFrame(tick);
    };
    tick.__perfMine = true;
    requestAnimationFrame(tick);
    await new Promise((r) => setTimeout(r, windowMs));
    stop = true;
    const frames = P.raf - before;
    const deltas = [];
    for (let i = 1; i < stamps.length; i++) deltas.push(stamps[i] - stamps[i - 1]);
    const sorted = [...deltas].sort((a, b) => a - b);
    const cadence = sorted.length ? sorted[sorted.length >> 1] : 0;
    /* The gate is about animation that keeps running on its own. A
       scroll-driven animation (animation-timeline: scroll() / view()) is
       playState "running" forever while advancing nothing, so counting it
       would fail every page that uses one and say nothing about lag. The
       assertion is therefore time-based timelines only; the scroll-driven
       ones are counted and reported beside it, never hidden. */
    const running = document.getAnimations().filter((a) => a.playState === "running");
    const timeBased = (a) => !a.timeline || a.timeline.constructor.name === "DocumentTimeline";
    const longLived = (a) => {
      const t = a.effect?.getTiming();
      const dur = typeof t?.duration === "number" ? t.duration : Infinity;
      const iters = t?.iterations ?? Infinity;
      return dur > 50 || iters === Infinity;
    };
    const timed = running
      .filter(timeBased)
      .filter(longLived)
      .map((a) => a.animationName || a.constructor.name);
    const scrollDriven = running
      .filter((a) => !timeBased(a))
      .map((a) => {
        const tl = a.timeline?.constructor?.name || "unknown";
        return `${a.animationName || a.constructor.name} (${tl})`;
      });
    return {
      frames,
      fps: cadence > 0 ? Math.round(1000 / cadence) : 0,
      anims: timed,
      scrollAnims: scrollDriven,
      ambient: !!document.querySelector(".fold-gradient canvas, .mesh-field canvas"),
      fold: !!document.querySelector(".fold-gradient canvas"),
      field: !!document.querySelector(".mesh-field canvas"),
    };
  }, ms);

const measureRoute = async (browser, route) => {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  if (CPU > 1) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  }
  const q = await waitForQuiet(MAX_LOAD, QUIET_PER_RUN);
  const loadBefore = os.loadavg()[0];
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);

  const load = await page.evaluate(() => {
    const P = window.__perf;
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      fcp: P.fcp || null,
      lcp: P.lcp || null,
      dcl: nav ? nav.domContentLoadedEventEnd : null,
      load: nav ? nav.loadEventEnd : null,
      long: P.long,
      loaf: P.loaf,
      shifts: P.shifts,
      resources: P.resources,
      requests: P.resources.length,
    };
  });

  const idle = await readIdle(page, IDLE_MS);
  const loadAfter = os.loadavg()[0];
  await ctx.close();
  return { route, ...load, idle, loadBefore, loadAfter, contended: !q.quiet, load: q.load };
};

const measureReduced = async (browser, route) => {
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);
  const idle = await readIdle(page, IDLE_MS);
  await ctx.close();
  return idle;
};

/* The control. A blank page measured with the same observers on the same box
   is the floor this run can resolve: whatever it reports is the machine, not
   the site. A red row that is no worse than the control is a rerun, not a fix. */
const measureControl = async (browser) => {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  await page.goto("data:text/html,<h1 style='font:48px sans-serif'>control</h1>", {
    waitUntil: "load",
  });
  await page.waitForTimeout(SETTLE);
  const load = await page.evaluate(() => ({ long: window.__perf.long, shifts: window.__perf.shifts }));
  const idle = await readIdle(page, IDLE_MS);
  await ctx.close();
  return {
    longTasks: load.long.length,
    longMax: load.long.length ? max(load.long.map((l) => l.duration)) : 0,
    tbt: load.long.reduce((s, x) => s + Math.max(0, x.duration - 50), 0),
    idleFrames: idle.frames,
    fps: idle.fps,
    load: round(os.loadavg()[0], 2),
  };
};

/* How much slower is this box than its own best? A fixed loop of 20 million
   iterations takes the same time on an idle machine every time; run it twenty
   times and the minimum is the machine's real speed while the median is what a
   measurement actually got. The ratio is the contention factor, measured
   rather than asserted — it is the number to divide a red by before believing
   it, and the reason a row can be CONTENDED instead of FAIL. */
const measureCpuCalibration = async (browser) => {
  const page = await browser.newPage();
  await page.goto("about:blank");
  const samples = await page.evaluate(() => {
    const out = [];
    for (let k = 0; k < 20; k++) {
      const t0 = performance.now();
      let x = 0;
      for (let i = 0; i < 2e7; i++) x += i % 7;
      out.push(performance.now() - t0);
    }
    return out;
  });
  await page.close();
  const lo = min(samples);
  const mid = median(samples);
  return {
    min: round(lo, 1),
    median: round(mid, 1),
    max: round(max(samples), 1),
    factor: lo > 0 ? round(mid / lo, 2) : null,
  };
};

/* ── ambient attribution ─────────────────────────────────────────────────── */

/* PROT-148 flags FoldGradientAmbient — a full-viewport WebGL shader at speed 1
   — as the likely continuous-rAF offender. This proves or disproves it by
   removal: measure idle, take the ambient layer out of the DOM, measure again.
   Whatever is left is not the ambient. The removal is an instrument, not a
   change to the site. */
const measureAmbientAttribution = async (browser, route) => {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const q = await waitForQuiet(MAX_LOAD, QUIET_PER_RUN);
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);
  const withAmbient = await readIdle(page, IDLE_MS);
  const removed = await page.evaluate(() => {
    const els = [...document.querySelectorAll(".fold-gradient, .mesh-field")];
    els.forEach((e) => e.remove());
    return els.length;
  });
  await page.waitForTimeout(400);
  const withoutAmbient = await readIdle(page, IDLE_MS);
  await ctx.close();
  return { route, withAmbient, withoutAmbient, removed, contended: !q.quiet };
};

/* ── content with motion off, and with no script at all ──────────────────── */

/* The rule is not "the animation stops", it is "the information survives".
   The trap this had to be rebuilt around: a scroll-driven reveal
   (animation-timeline: view(), range entry 0% → entry 100%) leaves an element
   BELOW the fold at opacity 0 by design, and opens it as it enters. Read the
   page at one scroll position and you measure the scroll position, not the
   content — the first version of this audit did exactly that, walked to the
   bottom, scrolled back to the top, and reported twelve healthy elements on
   swarm/homepage-wave as hidden.

   So the audit is per element, in view: walk the page in viewport steps and
   record visibility only for elements currently intersecting the viewport. An
   element is stranded only if it was IN VIEW at some step and never visible.
   Where the walk ends cannot change the answer. */
const CONTENT_IN_VIEW = () => {
  const sel = "h1,h2,h3,h4,p,li,a,button,figcaption,blockquote,dt,dd,label";
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (el.closest('[aria-hidden="true"], .sr-only, [hidden]')) continue;
    const r = el.getBoundingClientRect();
    const inView = r.bottom > 0 && r.top < window.innerHeight && r.width > 1 && r.height > 1;
    if (!inView) continue;
    const cs = getComputedStyle(el);
    const clip = cs.clipPath && cs.clipPath !== "none" ? cs.clipPath : "";
    const clippedAway = /inset\(\s*(9[0-9]|100)%/.test(clip) || /circle\(\s*0/.test(clip);
    out.push({
      key: text.slice(0, 80),
      tag: el.tagName.toLowerCase(),
      text: text.slice(0, 48),
      visible:
        cs.visibility !== "hidden" &&
        cs.display !== "none" &&
        Number(cs.opacity) >= 0.05 &&
        !clippedAway,
      opacity: cs.opacity,
      clip,
    });
  }
  return out;
};

/* Driven from the harness, not from the page: with JavaScript disabled a
   page-side timer never fires, so an in-page walk hangs forever. */
const auditContent = async (page) => {
  const meta = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    vh: window.innerHeight,
    title: document.title,
    h1: (document.querySelector("h1")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80) || null,
    links: document.querySelectorAll("a[href]").length,
  }));
  const step = Math.max(160, Math.round(meta.vh * 0.5));
  const seen = new Map();
  const counted = new Set();
  let visibleText = 0;
  for (let y = 0; y <= meta.height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(140);
    const batch = await page.evaluate(CONTENT_IN_VIEW);
    for (const b of batch) {
      const cur = seen.get(b.key) || { ...b, everVisible: false };
      if (b.visible) cur.everVisible = true;
      cur.opacity = b.opacity;
      cur.clip = b.clip;
      seen.set(b.key, cur);
      if (b.visible && !counted.has(b.key)) {
        counted.add(b.key);
        visibleText += b.key.length;
      }
    }
  }
  const stranded = [...seen.values()].filter((s) => !s.everVisible);
  return {
    visibleText,
    inViewTotal: seen.size,
    hiddenCount: stranded.length,
    hidden: stranded.slice(0, 8).map(({ tag, text, opacity, clip }) => ({ tag, text, opacity, clip })),
    title: meta.title,
    h1: meta.h1,
    links: meta.links,
    scrollHeight: meta.height,
  };
};

const measureNoJs = async (browser, route) => {
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    javaScriptEnabled: false,
  });
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(800);
  const audit = await auditContent(page);
  await ctx.close();
  return audit;
};

const measureReducedContent = async (browser, route) => {
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);
  const audit = await auditContent(page);
  await ctx.close();
  return audit;
};

/* ── scroll ──────────────────────────────────────────────────────────────── */

/* One CDP gesture, not a loop of wheel round-trips: the whole scroll runs
   inside the browser, so the measurement is the page's frame pacing and not
   the harness's IPC. */
const measureScroll = async (browser, route, refreshHz) => {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  if (CPU > 1) {
    const cdp0 = await ctx.newCDPSession(page);
    await cdp0.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  }
  const q = await waitForQuiet(MAX_LOAD, QUIET_PER_RUN);
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);

  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const distance = Math.min(Math.max(height - VIEWPORT.height, 600), 4200);

  await page.evaluate(() => {
    const S = (window.__scroll = { frames: [], stop: false });
    const tick = (t) => {
      S.frames.push(t);
      if (!S.stop) requestAnimationFrame(tick);
    };
    tick.__perfMine = true;
    requestAnimationFrame(tick);
    window.__perf.long.length = 0;
    window.__perf.shifts = 0;
  });

  const cdp = await ctx.newCDPSession(page);
  const loadBefore = os.loadavg()[0];
  let gesture = "cdp";
  try {
    await cdp.send("Input.synthesizeScrollGesture", {
      x: Math.round(VIEWPORT.width / 2),
      y: Math.round(VIEWPORT.height / 2),
      xDistance: 0,
      yDistance: -distance,
      speed: 1400,
      gestureSourceType: "mouse",
    });
  } catch {
    gesture = "wheel";
    await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height / 2);
    for (let i = 0; i < 22; i++) {
      await page.mouse.wheel(0, 260);
      await page.waitForTimeout(70);
    }
  }
  await page.waitForTimeout(400);
  const loadAfter = os.loadavg()[0];

  const out = await page.evaluate(() => {
    window.__scroll.stop = true;
    const f = window.__scroll.frames;
    const deltas = [];
    for (let i = 1; i < f.length; i++) deltas.push(f[i] - f[i - 1]);
    return {
      frames: f.length,
      deltas,
      long: window.__perf.long.slice(),
      shifts: window.__perf.shifts,
      scrolled: Math.round(window.scrollY),
    };
  });
  await ctx.close();

  const expected = 1000 / (refreshHz || 60);
  let dropped = 0;
  for (const d of out.deltas) dropped += Math.max(0, Math.round(d / expected) - 1);
  const sorted = [...out.deltas].sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : null;
  return {
    route,
    gesture,
    distance,
    frames: out.frames,
    dropped,
    p95,
    max: max(out.deltas),
    long: out.long.length,
    longMax: out.long.length ? max(out.long.map((l) => l.duration)) : 0,
    shifts: out.shifts,
    scrolled: out.scrolled,
    loadBefore,
    loadAfter,
    contended: !q.quiet,
    load: q.load,
  };
};

/* ── interaction ─────────────────────────────────────────────────────────── */

const measureInteraction = async (browser) => {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  if (CPU > 1) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  }
  const q = await waitForQuiet(MAX_LOAD, QUIET_PER_RUN);
  await page.goto(BASE + "/", { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(SETTLE);

  const railCount = await page.locator(".rail__link").count();
  const result = { railCount, hover: null, click: null, transition: null, nav: null };

  if (railCount > 1) {
    /* Hover: pointerover is an Event Timing entry but not an INP interaction,
       so this is reported as hover latency, not as INP. */
    await page.evaluate(() => {
      window.__perf.events.length = 0;
    });
    await page.hover(".rail__link >> nth=1");
    await page.waitForTimeout(250);
    const hoverEvents = await page.evaluate(() =>
      window.__perf.events
        .filter((e) => /pointerover|mouseover|pointerenter|mouseenter/.test(e.name))
        .map((e) => ({ name: e.name, duration: e.duration })),
    );
    result.hover = hoverEvents.length ? max(hoverEvents.map((e) => e.duration)) : null;
    result.hoverDetail = hoverEvents.length
      ? `${hoverEvents.length} entries, worst ${round(result.hover, 1)}ms`
      : "no event over 16ms";

    /* Click a rail link: real CDP input, so Event Timing reports it and INP is
       the spec's number. The transition is timed in-page from pointerdown, and
       the click's own latency is split into input delay (main thread busy) and
       handler time (our code) so a red row says which one it is. */
    await page.evaluate(() => {
      window.__perf.events.length = 0;
      window.__nav = { t0: 0, tPath: 0, tPaint: 0 };
      const link = document.querySelectorAll(".rail__link")[1];
      link.addEventListener(
        "pointerdown",
        () => {
          window.__nav.t0 = performance.now();
        },
        { once: true, capture: true },
      );
      const startPath = location.pathname;
      const check = () => {
        if (location.pathname !== startPath) {
          window.__nav.tPath = performance.now() - window.__nav.t0;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              window.__nav.tPaint = performance.now() - window.__nav.t0;
            }),
          );
        } else requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    });
    const loadBefore = os.loadavg()[0];
    await page.click(".rail__link >> nth=1");
    await page
      .waitForFunction(() => window.__nav && window.__nav.tPaint > 0, null, { timeout: 8000 })
      .catch(() => {});
    const loadAfter = os.loadavg()[0];
    const nav = await page.evaluate(() => ({
      ...window.__nav,
      path: location.pathname,
      events: window.__perf.events.slice(),
    }));
    result.nav = nav;
    result.transition = nav.tPaint || null;
    const inp = inpFrom(nav.events);
    result.click = inp.inp;
    const worstEvent = inp.events.sort((a, b) => b.duration - a.duration)[0];
    result.clickDetail = worstEvent
      ? `${worstEvent.name} ${round(worstEvent.duration, 0)}ms = input delay ${round(worstEvent.processingStart - worstEvent.start, 0)}ms + handler ${round(worstEvent.processingEnd - worstEvent.processingStart, 0)}ms`
      : "no interaction over 16ms";
    result.loadBefore = loadBefore;
    result.loadAfter = loadAfter;
  }

  await ctx.close();
  result.contended = !q.quiet;
  result.load = q.load;
  return result;
};

/* ── main ────────────────────────────────────────────────────────────────── */

let BASE = env("BASE", "");
let server = null;
let serverPort = null;

const stopServer = async () => {
  if (!server) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    try {
      server.kill("SIGTERM");
    } catch {}
  }
  await new Promise((r) => setTimeout(r, 1200));
  if (serverPort) {
    try {
      const { execSync } = await import("node:child_process");
      execSync(`fuser -k ${serverPort}/tcp 2>/dev/null`, { stdio: "ignore" });
    } catch {}
  }
  server = null;
};

const main = async () => {
  const started = Date.now();
  if (!BASE) {
    serverPort = await freePort();
    BASE = `http://127.0.0.1:${serverPort}`;
    console.log(`      starting npm start on ${BASE}`);
    server = spawn("npm", ["start", "--", "-p", String(serverPort)], {
      cwd: process.cwd(),
      detached: true,
      stdio: "ignore",
    });
    if (!(await waitForHttp(BASE + "/"))) {
      await stopServer();
      throw new Error("the built app did not answer on " + BASE);
    }
  }

  const { browser, renderer, software, backend } = await openBrowser();
  const refreshHz = await measureRefresh(browser);
  const control = await measureControl(browser);
  const cpuCalibration = await measureCpuCalibration(browser);

  const device = {
    label: LABEL || BASE,
    base: BASE,
    renderer,
    software,
    backend,
    refreshHz,
    viewport: VIEWPORT,
    cpuThrottle: CPU,
    runs: RUNS,
    platform: `${os.type()} ${os.release()} ${os.arch()}`,
    cpu: os.cpus()[0]?.model?.trim(),
    cores: os.cpus().length,
    memoryGb: round(os.totalmem() / 1024 ** 3, 1),
    loadAtStart: round(os.loadavg()[0], 2),
    node: process.version,
    at: new Date().toISOString(),
  };

  console.log("");
  console.log(`      target   ${BASE}`);
  console.log(`      renderer ${renderer}`);
  console.log(`      backend  ${backend}${software ? "  (SOFTWARE — not a real-GPU row)" : "  (real GPU)"}`);
  console.log(`      display  ${refreshHz} Hz   viewport ${VIEWPORT.width}x${VIEWPORT.height}   cpu x${CPU}`);
  console.log(`      runs     ${RUNS} per route; the row is the median, best/worst shown`);
  console.log(`      load     ${device.loadAtStart} on ${device.cores} cores (gate ${MAX_LOAD})`);
  console.log(
    `      control  blank page: ${control.longTasks} long task${control.longTasks === 1 ? "" : "s"}` +
      `${control.longMax ? ` (worst ${round(control.longMax, 0)}ms)` : ""}, ${control.idleFrames} idle rAF/2s at ${control.fps}fps`,
  );
  console.log(
    `      cpu      20M-iteration loop: best ${cpuCalibration.min}ms, median ${cpuCalibration.median}ms` +
      ` — this box is running ${cpuCalibration.factor}x slower than its own best`,
  );
  console.log("");

  if (device.loadAtStart > MAX_LOAD) {
    console.log(`      waiting for the box to fall under load ${MAX_LOAD} (up to ${Math.round(QUIET_TIMEOUT / 1000)}s)`);
    const q = await waitForQuiet(MAX_LOAD, QUIET_TIMEOUT);
    device.quietWait = { quiet: q.quiet, load: q.load, waitedMs: q.waited };
    console.log(
      `      ${q.quiet ? "quiet" : "still loaded"} at load ${q.load} after ${Math.round(q.waited / 1000)}s` +
        (q.quiet ? "" : " — reds will be marked CONTENDED, not FAIL"),
    );
    console.log("");
  }

  /* load + idle, per route */
  const perRoute = [];
  for (const route of ROUTES) {
    const loads = [];
    const idles = [];
    for (let r = 0; r < RUNS; r++) {
      const m = await measureRoute(browser, route);
      loads.push(m);
      idles.push(m.idle);
    }
    const reduced = await measureReduced(browser, route);

    const longCounts = loads.map((l) => l.long.length);
    const longMaxes = loads.map((l) => (l.long.length ? max(l.long.map((x) => x.duration)) : 0));
    const tbt = loads.map((l) => l.long.reduce((s, x) => s + Math.max(0, x.duration - 50), 0));
    const ttis = loads.map((l) => ttiFrom(l.fcp, l.long, l.resources)).filter((t) => t !== null);
    const clss = loads.map((l) => l.shifts);
    /* Which script the blocking time actually went to, summed across runs. */
    const loafTop = (() => {
      const scripts = loads.flatMap((l) => (l.loaf || []).flatMap((f) => f.scripts || []));
      const byKey = new Map();
      for (const s of scripts) {
        const file = (s.src || "inline").split("/").pop() || "inline";
        const key = s.fn ? `${file} · ${s.fn}` : file;
        byKey.set(key, (byKey.get(key) || 0) + (s.dur || 0));
      }
      return [...byKey.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k, v]) => `${k} ${Math.round(v)}ms`);
    })();

    const attributions = [
      ...new Set(
        loads
          .flatMap((l) => l.long)
          .flatMap((x) => x.attribution || [])
          .map((a) => `${a.type || "?"}${a.src ? `:${a.src.split("/").pop()}` : ""}`),
      ),
    ].filter(Boolean);

    const row = {
      route,
      longTasks: median(longCounts),
      longTasksWorst: max(longCounts),
      longMax: max(longMaxes),
      tbt: median(tbt),
      fcp: median(loads.map((l) => l.fcp)),
      lcp: median(loads.map((l) => l.lcp)),
      dcl: median(loads.map((l) => l.dcl)),
      load: median(loads.map((l) => l.load)),
      tti: ttis.length ? median(ttis) : null,
      cls: median(clss),
      clsWorst: max(clss),
      requests: median(loads.map((l) => l.requests)),
      idleFrames: median(idles.map((i) => i.frames)),
      idleFramesWorst: max(idles.map((i) => i.frames)),
      idleFps: median(idles.map((i) => i.fps)),
      idleAnims: max(idles.map((i) => i.anims.length)),
      idleAnimNames: [...new Set(idles.flatMap((i) => i.anims))],
      idleScrollAnims: max(idles.map((i) => (i.scrollAnims || []).length)),
      idleScrollAnimNames: [...new Set(idles.flatMap((i) => i.scrollAnims || []))],
      ambient: idles.some((i) => i.ambient),
      fold: idles.some((i) => i.fold),
      field: idles.some((i) => i.field),
      reducedFrames: max([reduced.frames]),
      reducedAnims: reduced.anims.length,
      reducedAnimNames: reduced.anims,
      attributions,
      loafTop,
      loafFrames: loads.reduce((n, l) => n + (l.loaf || []).length, 0),
      loadAvg: round(median(loads.map((l) => l.loadBefore)), 2),
      contended: loads.filter((l) => l.contended).length > loads.length / 2,
    };
    perRoute.push(row);

    record(
      route,
      "long tasks >50ms on load",
      BAR.longTasksOnLoad,
      row.longTasks,
      "",
      verdictOf(row.longTasks === BAR.longTasksOnLoad, row.contended),
      [
        row.longMax ? `worst task ${round(row.longMax, 0)}ms` : "",
        row.longTasksWorst !== row.longTasks ? `worst run ${row.longTasksWorst}` : "",
        row.loafTop.length ? `in ${row.loafTop.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
    record(route, "TBT", null, round(row.tbt, 0), "ms", "—");
    record(route, "FCP", null, round(row.fcp, 0), "ms", "—");
    record(route, "LCP", null, round(row.lcp, 0), "ms", "—");
    record(route, "TTI (2s quiet window)", null, round(row.tti, 0), "ms", "—");
    record(route, "CLS", BAR.cls, round(row.cls, 4), "", verdictOf(row.cls <= BAR.cls, row.contended), spread(clss));
    record(route, "requests", null, row.requests, "", "—");

    const ambientOk = !row.ambient || row.idleFps >= BAR.ambientFpsRatio * refreshHz;
    record(
      route,
      "idle rAF (motion allowed)",
      row.ambient ? "ambient" : BAR.idleRaf,
      row.idleFrames,
      " frames/2s",
      row.ambient ? (ambientOk ? "AUTH" : verdictOf(false, row.contended)) : verdictOf(row.idleFrames === 0, row.contended),
      row.ambient
        ? `${row.idleFps}fps${row.fold ? " fold" : ""}${row.field ? " field" : ""} — authorised ambient, measured under contention (load ${device.loadAtStart})`
        : "",
    );
    record(
      route,
      "idle time-based CSS animations",
      BAR.idleCssAnims,
      row.idleAnims,
      "",
      verdictOf(row.idleAnims === 0, row.contended),
      row.idleAnimNames.join(", "),
    );
    record(
      route,
      "scroll-driven animations at rest",
      null,
      row.idleScrollAnims,
      "",
      "—",
      row.idleScrollAnimNames.length
        ? `excluded from the gate: ${row.idleScrollAnimNames.slice(0, 3).join(", ")}`
        : "none",
    );
    record(
      route,
      "idle rAF (reduced motion)",
      BAR.idleRaf,
      row.reducedFrames,
      " frames/2s",
      verdictOf(row.reducedFrames === 0, row.contended),
    );
    record(
      route,
      "idle time-based CSS animations (reduced motion)",
      BAR.idleCssAnims,
      row.reducedAnims,
      "",
      verdictOf(row.reducedAnims === 0, row.contended),
      row.reducedAnimNames.join(", "),
    );
  }

  /* the box's own speed, so a red can be read against it */
  record(
    "device",
    "CPU calibration (best of 20)",
    null,
    cpuCalibration.min,
    "ms",
    "—",
    `median ${cpuCalibration.median}ms, worst ${cpuCalibration.max}ms`,
  );
  record(
    "device",
    "contention factor",
    null,
    cpuCalibration.factor,
    "x",
    "—",
    "median / best — divide a red by this before believing it",
  );

  /* ambient attribution — is the fold the continuous-rAF offender? */
  const ambient = await measureAmbientAttribution(browser, "/");
  const attributable = ambient.withAmbient.frames - ambient.withoutAmbient.frames;
  record(
    "/",
    "idle rAF attributable to the ambient",
    null,
    attributable,
    " frames/2s",
    "—",
    `${ambient.withAmbient.frames} with · ${ambient.withoutAmbient.frames} without (${ambient.removed} layer${ambient.removed === 1 ? "" : "s"} removed)`,
  );
  record(
    "/",
    "idle rAF with the ambient removed",
    BAR.idleRaf,
    ambient.withoutAmbient.frames,
    " frames/2s",
    verdictOf(ambient.withoutAmbient.frames === 0, ambient.contended),
    ambient.withoutAmbient.frames === 0
      ? "the ambient is the only continuous rAF source"
      : "something else keeps a rAF loop alive",
  );
  record(
    "/",
    "ambient cadence",
    `>=${round(BAR.ambientFpsRatio * refreshHz, 0)}fps`,
    ambient.withAmbient.fps,
    "fps",
    verdictOf(ambient.withAmbient.fps >= BAR.ambientFpsRatio * refreshHz, ambient.contended),
    `${ambient.withAmbient.frames} frames/2s`,
  );

  /* content with motion off, and with no script at all */
  const noJs = await measureNoJs(browser, "/");
  record(
    "/",
    "no-JS visible text",
    null,
    noJs.visibleText,
    " chars",
    "—",
    `h1 "${noJs.h1 || "—"}" · ${noJs.links} links`,
  );
  record(
    "/",
    "no-JS text never visible in view",
    BAR.idleCssAnims,
    noJs.hiddenCount,
    "",
    verdictOf(noJs.hiddenCount === 0, false),
    noJs.hidden.map((h) => `${h.tag} "${h.text}"`).join(" · "),
  );
  const rmContent = await measureReducedContent(browser, "/");
  record(
    "/",
    "reduced-motion visible text",
    null,
    rmContent.visibleText,
    " chars",
    "—",
    `h1 "${rmContent.h1 || "—"}" · ${rmContent.links} links`,
  );
  record(
    "/",
    "reduced-motion text never visible in view",
    BAR.idleCssAnims,
    rmContent.hiddenCount,
    "",
    verdictOf(rmContent.hiddenCount === 0, false),
    rmContent.hidden.map((h) => `${h.tag} "${h.text}"`).join(" · "),
  );

  /* scroll */
  const scrollRoutes = ["/", "/about"].filter((r) => ROUTES.includes(r) || r === "/");
  const scrolls = [];
  for (const route of [...new Set(scrollRoutes)]) {
    const samples = [];
    for (let r = 0; r < RUNS; r++) samples.push(await measureScroll(browser, route, refreshHz));
    const contended = samples.filter((s) => s.contended).length > samples.length / 2;
    const dropped = median(samples.map((s) => s.dropped));
    const droppedBest = min(samples.map((s) => s.dropped));
    const droppedWorst = max(samples.map((s) => s.dropped));
    scrolls.push({ route, samples });
    record(
      route,
      "scroll dropped frames",
      BAR.scrollDropped,
      dropped,
      "",
      verdictOf(dropped === BAR.scrollDropped, contended),
      [
        `${round(median(samples.map((s) => s.frames)), 0)} frames over ${round(median(samples.map((s) => s.scrolled)), 0)}px`,
        `p95 ${round(median(samples.map((s) => s.p95)), 1)}ms`,
        `max ${round(max(samples.map((s) => s.max)), 1)}ms`,
        droppedBest !== droppedWorst ? `best ${droppedBest} / worst ${droppedWorst}` : "",
        samples[0].gesture,
      ]
        .filter(Boolean)
        .join(", "),
    );
    const longTasks = median(samples.map((s) => s.long));
    record(
      route,
      "long tasks during scroll",
      null,
      longTasks,
      "",
      "—",
      longTasks ? `worst ${round(max(samples.map((s) => s.longMax)), 0)}ms` : "",
    );
    const scrollCls = median(samples.map((s) => s.shifts));
    record(
      route,
      "CLS during scroll",
      BAR.cls,
      round(scrollCls, 4),
      "",
      verdictOf(scrollCls <= BAR.cls, contended),
    );
  }

  /* interaction */
  const interSamples = [];
  for (let r = 0; r < RUNS; r++) interSamples.push(await measureInteraction(browser));
  const inter = interSamples[0];
  const interContended = interSamples.filter((s) => s.contended).length > interSamples.length / 2;
  const pick = (key) => interSamples.map((s) => s[key]).filter((v) => v !== null && v !== undefined);
  const clicks = pick("click");
  const hovers = pick("hover");
  const transitions = pick("transition");
  /* The detail line must describe the same sample the value came from, or a
     row reads "128ms PASS — pointerdown 832ms" and nobody trusts it. */
  const nearest = (key, target) => {
    const withKey = interSamples.filter((s) => s[key] !== null && s[key] !== undefined);
    if (!withKey.length) return interSamples[0];
    return withKey.reduce((a, b) => (Math.abs(b[key] - target) < Math.abs(a[key] - target) ? b : a));
  };
  const clickSample = clicks.length ? nearest("click", median(clicks)) : interSamples[0];
  const hoverSample = hovers.length ? nearest("hover", median(hovers)) : interSamples[0];
  const transitionSample = transitions.length ? nearest("transition", median(transitions)) : interSamples[0];
  const interactionSummary = {
    railCount: inter.railCount,
    inp: clicks.length ? round(median(clicks), 0) : null,
    hover: hovers.length ? round(median(hovers), 0) : null,
    transition: transitions.length ? round(median(transitions), 0) : null,
    samples: interSamples.map((s) => ({ inp: s.click, hover: s.hover, transition: s.transition })),
    nav: inter.nav ? { path: inter.nav.path, tPath: round(inter.nav.tPath, 0), tPaint: round(inter.nav.tPaint, 0) } : null,
  };
  if (inter.railCount > 1) {
    record(
      "/",
      "INP (rail click → route)",
      BAR.inp,
      clicks.length ? round(median(clicks), 0) : null,
      "ms",
      clicks.length ? verdictOf(median(clicks) < BAR.inp, interContended) : "—",
      [clickSample.clickDetail, spread(clicks)].filter(Boolean).join(" · "),
    );
    record(
      "/",
      "hover latency (rail link)",
      BAR.inp,
      hovers.length ? round(median(hovers), 0) : null,
      "ms",
      verdictOf(!hovers.length || median(hovers) < BAR.inp, interContended),
      [hovers.length ? "" : "no event over 16ms", hoverSample.hoverDetail, spread(hovers)]
        .filter(Boolean)
        .join(" · "),
    );
    record(
      "/",
      "route transition (pointerdown → painted)",
      BAR.inp,
      transitions.length ? round(median(transitions), 0) : null,
      "ms",
      transitions.length ? verdictOf(median(transitions) < BAR.inp, interContended) : "—",
      [
        transitionSample.nav
          ? `${transitionSample.nav.path} · path at ${round(transitionSample.nav.tPath, 0)}ms`
          : "",
        spread(transitions),
      ]
        .filter(Boolean)
        .join(" · "),
    );
  } else {
    record("/", "INP (rail click → route)", BAR.inp, null, "ms", "—", "no rail at this width");
  }

  await browser.close();
  await stopServer();

  /* ── table ─────────────────────────────────────────────────────────────── */
  const fails = rows.filter((r) => r.verdict === "FAIL");
  const passes = rows.filter((r) => r.verdict === "PASS");
  const auth = rows.filter((r) => r.verdict === "AUTH");
  const contended = rows.filter((r) => r.verdict === "CONTENDED");
  const reported = rows.length - passes.length - auth.length - fails.length - contended.length;

  const w1 = Math.min(42, Math.max(...rows.map((r) => r.metric.length)) + 2);
  const w2 = 12;
  const w3 = 16;
  const line = "─".repeat(w1 + w2 + w3 + 10);

  console.log("");
  console.log("═".repeat(w1 + w2 + w3 + 10));
  console.log(`BRUTAL RIG — ${device.label}`);
  console.log(
    `${device.renderer}${software ? "  [SOFTWARE]" : "  [real GPU]"} · ${refreshHz}Hz · ${VIEWPORT.width}x${VIEWPORT.height} · cpu x${CPU} · load ${device.loadAtStart}/${device.cores}`,
  );
  console.log("═".repeat(w1 + w2 + w3 + 10));
  console.log("metric".padEnd(w1) + "bar".padEnd(w2) + "measured".padEnd(w3) + "verdict");
  console.log(line);
  let section = "";
  for (const r of rows) {
    if (r.section !== section) {
      section = r.section;
      console.log(section);
    }
    const bar =
      r.bar === null || r.bar === undefined
        ? "—"
        : typeof r.bar === "number"
          ? `${r.bar}${r.unit || ""}`
          : String(r.bar);
    const val = r.value === null || r.value === undefined ? "—" : `${r.value}${r.unit || ""}`;
    console.log(("  " + r.metric).padEnd(w1) + String(bar).padEnd(w2) + String(val).padEnd(w3) + r.verdict);
  }
  console.log(line);
  console.log(
    `${passes.length} pass · ${auth.length} authorised · ${fails.length} fail · ${contended.length} contended · ${reported} reported`,
  );
  if (contended.length) {
    console.log("");
    console.log("CONTENDED (measured above the load gate — rerun, do not fix):");
    for (const c of contended)
      console.log(`  ${c.section} · ${c.metric} = ${c.value}${c.unit || ""} (bar ${c.bar})`);
  }
  if (fails.length) {
    console.log("");
    console.log("FAILING:");
    for (const f of fails)
      console.log(
        `  ${f.section} · ${f.metric} = ${f.value}${f.unit || ""} (bar ${f.bar})${f.detail ? ` — ${f.detail}` : ""}`,
      );
  }
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);
  console.log("");
  console.log(`ran in ${elapsed}s`);

  const payload = {
    device,
    control,
    cpuCalibration,
    bar: BAR,
    rows,
    perRoute,
    ambient,
    noJs,
    reducedContent: rmContent,
    scrolls,
    interaction: interactionSummary,
    elapsedSeconds: Number(elapsed),
    verdict: fails.length ? "FAIL" : contended.length ? "CONTENDED" : "PASS",
  };
  mkdirSync(dirname(JSON_OUT), { recursive: true });
  writeFileSync(JSON_OUT, JSON.stringify(payload, null, 2));
  console.log(`json ${JSON_OUT}`);

  process.exit(fails.length ? 1 : 0);
};

main().catch(async (e) => {
  console.error(e);
  await stopServer();
  process.exit(2);
});
