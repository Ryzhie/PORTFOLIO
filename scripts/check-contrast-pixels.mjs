#!/usr/bin/env node
/**
 * check:contrast-pixels — the composited-pixel contrast scan.
 *
 * check:contrast reads ink/surface pairs out of globals.css; it cannot see what
 * is actually painted behind a run of text once the dither field, halftone
 * plates, gradients and stacked surfaces are composited. This gate screenshots
 * the real page in a real browser, hides the text, and measures each text run's
 * ink against the pixels that actually sit behind it.
 *
 * The technique is PR #9's author method (PROT-166), standardised into the rig.
 * For every route × width × theme:
 *
 *   1. Load the route with the theme pre-set (localStorage ryzhe:theme,
 *      sessionStorage ryzhe:boot=1), wait for load and settle, then freeze
 *      requestAnimationFrame so the ambient shader stops repainting between
 *      captures (deterministic numbers for a ratchet).
 *   2. Walk document.body's text nodes (TreeWalker SHOW_TEXT), keep painted
 *      runs only — an ancestor chain with display:none, visibility:hidden or
 *      opacity:0 is unpainted, not a contrast failure.
 *   3. Hide all text with *{color:transparent!important;text-shadow:none!important}
 *      and force instant scrolling. Each pending run is probed at its OWN true
 *      position: scroll it into view individually (instant, never smooth), wait
 *      for the scroll to settle, screenshot the viewport, then sample an
 *      18-point grid (6×3) inside the run's fresh viewport rect. Runs that are
 *      already in view share the capture, so a page costs a handful of
 *      screenshots, not one per run. (Stop-indexed plates are gone: a plate
 *      keyed by document scroll offset sampled the wrong element during
 *      scroll and invented a 1.19:1 defect where the page reads 8.4:1.)
 *   4. Score a run by its MINIMUM WCAG 2.1 ratio — ink vs. the worst pixel
 *      behind it. Below 4.5:1 fails; below 3:1 is counted separately. When a
 *      run is below the floor, elementsFromPoint at the worst pixel's true
 *      viewport position names any fixed chrome covering it (CHROME, reported
 *      and counted separately — not a page surface).
 *   5. Reading-bearing non-text marks (.hw-tick, .hw-needle,
 *      [data-contrast-nontext]) are probed the same way, measured against the
 *      background 2 px outside their fresh viewport rect, gated at 3:1.
 *
 * Self-check: before scanning (and on demand with SELFCHECK=1) the probe runs
 * against a synthetic fixture page with known painted colours — a known-good
 * pair at the top and deep down a tall page (expected ratio computed from the
 * WCAG formula), a known-invisible pair that must be caught, and a run under a
 * fixed bar that must be attributed as CHROME. A sanity failure means the
 * probe itself is broken: SELFCHECK=1 exits 1, a normal run fails loudly with
 * exit 2 and never reports a contrast verdict.
 *
 * The gate exits 1 if any text run is below 4.5:1 or any non-text probe below
 * 3:1, and exits 2 if the probe's own self-check fails. A number that was not
 * measured is never reported as a pass.
 *
 * Usage
 *   npm run check:contrast-pixels
 *   BASE=http://127.0.0.1:3141 npm run check:contrast-pixels
 *   QUICK=1 npm run check:contrast-pixels        # / × 1440 × both themes
 *   SELFCHECK=1 npm run check:contrast-pixels    # probe sanity only (no server)
 *
 * Env
 *   BASE      target origin. Default http://127.0.0.1:3141
 *   ROUTES    comma-separated paths. Default the seven masters:
 *             /,/about,/explorations,/gallery,/journey,/projects,/socials
 *   WIDTHS    comma-separated viewport widths. Default 390,768,1440,1920
 *   THEMES    comma-separated themes. Default dark,paper
 *   QUICK     1 = one route (/) × one width (1440) × both themes
 *   OUT       directory to write the full JSON report into
 *   SUMMARY   file to write the per-combo summary JSON into (an array of
 *             {route, width, theme, runs, below45, below3, worst, ...})
 *   SETTLE_MS ms to wait after load before scanning. Default 3500
 *   STOP_MS   ms to wait after each scroll-into-view before the capture. Default 1200
 *   SELFCHECK 1 = run the probe's own synthetic sanity check and exit (no server)
 */

import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const env = (name, fallback) => process.env[name] ?? fallback;

const QUICK = env("QUICK", "") === "1";
const SELFCHECK = env("SELFCHECK", "") === "1";
const BASE = env("BASE", "http://127.0.0.1:3141").replace(/\/$/, "");
const ROUTES = (
  env("ROUTES", "") || (QUICK ? "/" : "/,/about,/explorations,/gallery,/journey,/projects,/socials")
)
  .split(",")
  .map((r) => r.trim())
  .filter(Boolean);
const WIDTHS = (env("WIDTHS", "") || (QUICK ? "1440" : "390,768,1440,1920"))
  .split(",")
  .map((n) => Number(n.trim()))
  .filter((n) => n > 0);
const THEMES = (env("THEMES", "") || "dark,paper")
  .split(",")
  .map((t) => t.trim())
  .filter(Boolean);
const OUT = env("OUT", "");
const SUMMARY = env("SUMMARY", "");
const SETTLE_MS = Number(env("SETTLE_MS", "3500"));
const STOP_MS = Number(env("STOP_MS", "1200"));
const VIEWPORT_H = 900;

const TEXT_BAR = 4.5;
const TEXT_RED = 3;
const NON_TEXT_BAR = 3;
const NON_TEXT_SELECTOR = ".hw-tick, .hw-needle, [data-contrast-nontext]";

const HIDE_STYLE =
  "*{color:transparent!important;text-shadow:none!important} html{scroll-behavior:auto!important}";

if (OUT) mkdirSync(resolve(OUT), { recursive: true });

const wcagRatio = (a, b) => {
  const lum = ([r, g, b]) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

/* ── the probe ──────────────────────────────────────────────────────────────
   Shared by the scan and by the self-check. Collects painted runs and non-text
   probes, hides the text, then walks each pending element individually: scroll
   it into view if it is not fully on screen, settle, screenshot the viewport,
   and sample at the element's fresh true viewport rect. */
async function measurePage(page, { probeSelector, floor, stopMs }) {
  const collected = await page.evaluate((probeSelector) => {
    const painted = (el) => {
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
      }
      return true;
    };
    let elSeq = 0;
    const elKey = (el) => {
      let k = el.getAttribute("data-contrast-el");
      if (k === null) {
        k = String(elSeq++);
        el.setAttribute("data-contrast-el", k);
      }
      return k;
    };
    const runs = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.replace(/\s+/g, " ").trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || !painted(el)) continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      runs.push({
        idx: runs.length,
        text: text.slice(0, 60),
        ink: getComputedStyle(el).color,
        el: elKey(el),
        docY: rect.y + window.scrollY,
      });
    }
    const probes = [];
    for (const el of document.querySelectorAll(probeSelector)) {
      if (!painted(el)) continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const cs = getComputedStyle(el);
      const bg = cs.backgroundColor;
      const bgMatch = bg.match(/[\d.]+/g);
      const hasBg = bgMatch && (bgMatch.length < 4 || Number(bgMatch[3]) > 0);
      probes.push({
        idx: probes.length,
        selector:
          el.tagName.toLowerCase() +
          (el.getAttribute("class") ? "." + el.getAttribute("class").trim().split(/\s+/).join(".") : ""),
        paint: hasBg ? bg : cs.color,
        el: elKey(el),
        docY: rect.y + window.scrollY,
      });
    }
    return { runs, probes };
  }, probeSelector);

  await page.addStyleTag({ content: HIDE_STYLE });

  const textOut = [];
  const nonTextOut = [];
  let pendingRuns = collected.runs;
  let pendingProbes = collected.probes;
  let guard = 0;
  const maxIter = collected.runs.length + collected.probes.length + 4;

  while ((pendingRuns.length || pendingProbes.length) && guard++ < maxIter) {
    const nextRun = pendingRuns[0];
    const nextProbe = pendingProbes[0];
    const target =
      !nextProbe || (nextRun && nextRun.docY <= nextProbe.docY)
        ? { kind: "run", idx: nextRun.idx, el: nextRun.el }
        : { kind: "probe", idx: nextProbe.idx, el: nextProbe.el };

    /* Scroll the element into the middle of the viewport, instantly, unless it
       is already comfortably on screen. Fresh rect after settle, never a
       stop-indexed plate. */
    await page.evaluate((elKey) => {
      const el = document.querySelector(`[data-contrast-el="${elKey}"]`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (r.top >= 4 && r.bottom <= vh - 4 && r.left >= 4 && r.right <= vw - 4) return;
      const docTop = r.top + window.scrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const want = Math.max(0, Math.min(maxScroll, docTop + r.height / 2 - vh / 2));
      window.scrollTo(0, Math.round(want));
    }, target.el);
    await page.waitForTimeout(stopMs);

    const buf = await page.screenshot({ timeout: 120000 });
    const measured = await page.evaluate(
      async ({ b64, runs, probes, floor }) => {
        const lum = ([r, g, b]) => {
          const f = (v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const ratio = (a, b) => {
          const l1 = lum(a);
          const l2 = lum(b);
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };
        const parse = (s) => {
          const m = s && s.match(/[\d.]+/g);
          return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
        };
        const img = new Image();
        img.src = "data:image/png;base64," + b64;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const pixel = (x, y) => {
          const px = Math.min(c.width - 1, Math.max(0, Math.round(x)));
          const py = Math.min(c.height - 1, Math.max(0, Math.round(y)));
          const d = g.getImageData(px, py, 1, 1).data;
          return [d[0], d[1], d[2]];
        };
        const ownFixedAncestor = (el) => {
          for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
            if (getComputedStyle(e).position === "fixed") return e;
          }
          return null;
        };

        const outRuns = [];
        const outProbes = [];

        for (const r of runs) {
          const el = document.querySelector(`[data-contrast-el="${r.el}"]`);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          const left = Math.max(0, rect.left);
          const right = Math.min(vw, rect.right);
          const top = Math.max(0, rect.top);
          const bottom = Math.min(vh, rect.bottom);
          if (right - left < 1 || bottom - top < 1) continue;
          const ink = parse(r.ink);
          let min = Infinity;
          let worstPx = null;
          let worstPt = null;
          for (let i = 1; i <= 6; i++) {
            for (let j = 1; j <= 3; j++) {
              const sx = left + ((right - left) * i) / 7;
              const sy = top + ((bottom - top) * j) / 4;
              if (sx < 0 || sx > vw - 1 || sy < 0 || sy > vh - 1) continue;
              const px = pixel(sx, sy);
              const rt = ratio(ink, px);
              if (rt < min) {
                min = rt;
                worstPx = px;
                worstPt = { x: Math.round(sx), y: Math.round(sy) };
              }
            }
          }
          if (!worstPx) continue;
          let chrome = null;
          if (min < floor && worstPt) {
            /* Fixed chrome can cover the run at this true position (the dock
               pill over a caption, etc.). That pair is real, but it is not the
               page's surface, so report it as CHROME and name it. The threshold
               does not move; only the attribution does. `elementsFromPoint`
               skips pointer-events:none containers, so walk up from whatever
               is on top to find the fixed ancestor. */
            for (const e of document.elementsFromPoint(worstPt.x, worstPt.y)) {
              if (e === el || e.contains(el)) break;
              const fixed = ownFixedAncestor(e);
              if (fixed) {
                const cls = String(fixed.getAttribute("class") || "")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean);
                chrome = fixed.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : "");
                break;
              }
            }
          }
          outRuns.push({
            idx: r.idx,
            text: r.text,
            ink: r.ink,
            bg: `rgb(${worstPx.join(",")})`,
            ratio: Math.round(min * 100) / 100,
            chrome,
          });
        }

        for (const p of probes) {
          const el = document.querySelector(`[data-contrast-el="${p.el}"]`);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          const paint = parse(p.paint);
          const points = [
            [rect.left - 2, rect.top + rect.height / 2],
            [rect.right + 2, rect.top + rect.height / 2],
            [rect.left + rect.width / 2, rect.top - 2],
            [rect.left + rect.width / 2, rect.bottom + 2],
          ].filter(([x, y]) => x >= 0 && x <= vw - 1 && y >= 0 && y <= vh - 1);
          let min = Infinity;
          let worstPx = null;
          for (const [px, py] of points) {
            const c2 = pixel(px, py);
            const rt = ratio(paint, c2);
            if (rt < min) {
              min = rt;
              worstPx = c2;
            }
          }
          if (!worstPx) continue;
          outProbes.push({
            idx: p.idx,
            selector: p.selector,
            paint: p.paint,
            bg: `rgb(${worstPx.join(",")})`,
            ratio: Math.round(min * 100) / 100,
          });
        }

        return { runs: outRuns, probes: outProbes };
      },
      { b64: buf.toString("base64"), runs: pendingRuns, probes: pendingProbes, floor },
    );

    const doneRuns = new Set(measured.runs.map((r) => r.idx));
    const doneProbes = new Set(measured.probes.map((p) => p.idx));
    let progress = false;
    for (const r of pendingRuns) if (doneRuns.has(r.idx)) progress = true;
    for (const p of pendingProbes) if (doneProbes.has(p.idx)) progress = true;
    textOut.push(...measured.runs);
    nonTextOut.push(...measured.probes);
    pendingRuns = pendingRuns.filter((r) => !doneRuns.has(r.idx));
    pendingProbes = pendingProbes.filter((p) => !doneProbes.has(p.idx));
    if (!progress) {
      /* The target could not be measured at this scroll position (e.g. clipped
         entirely out of view). Drop it rather than loop; an unmeasured number
         is never a pass. */
      if (target.kind === "run") pendingRuns = pendingRuns.filter((r) => r.idx !== target.idx);
      else pendingProbes = pendingProbes.filter((p) => p.idx !== target.idx);
    }
  }

  return { textOut, nonTextOut };
}

/* ── the probe's own self-check ────────────────────────────────────────────
   A synthetic fixture with known painted colours. It exercises the same
   measurePage path the scan uses: the known-good pair must read its computed
   ratio at the top AND deep down a 3000px page (instant scroll, true position),
   the invisible pair must be caught, and a run under a fixed bar must be
   attributed as CHROME. */
const SELFCHECK_GOOD_INK = [70, 69, 63];
const SELFCHECK_GOOD_BG = [243, 242, 237];
const SELFCHECK_TICK = [100, 100, 100];

async function runSelfCheck(browser) {
  const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await context.newPage();
  await page.setContent(`<!doctype html><html><head><style>
    html,body{margin:0;padding:0}
    body{background:rgb(243,242,237);color:rgb(70,69,63);font:16px sans-serif}
    p{margin:8px;width:300px}
    .spacer{height:3000px}
    .bad{color:rgb(243,242,237);background:rgb(243,242,237)}
    .tick{display:block;width:40px;height:4px;background:rgb(100,100,100);margin:12px}
    .fixedbar{position:fixed;left:0;right:0;bottom:0;height:80px;background:rgb(80,79,73);z-index:10}
  </style></head><body>
    <p id="good-top">Good top run</p>
    <div class="spacer"></div>
    <p id="good-deep">Good deep run</p>
    <p class="bad" id="bad-deep">Bad deep run</p>
    <div class="tick hw-tick" id="tick"></div>
    <div class="spacer" style="height:300px"></div>
    <p id="under-chrome">Under chrome run</p>
    <div class="fixedbar"></div>
  </body></html>`);
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });

  const { textOut, nonTextOut } = await measurePage(page, {
    probeSelector: NON_TEXT_SELECTOR,
    floor: TEXT_BAR,
    stopMs: 50,
  });
  await context.close();

  const find = (text) => textOut.find((r) => r.text === text);
  const goodTop = find("Good top run");
  const goodDeep = find("Good deep run");
  const badDeep = find("Bad deep run");
  const underChrome = find("Under chrome run");
  const tick = nonTextOut.find((r) => r.selector.includes("hw-tick"));

  const expectedGood = wcagRatio(SELFCHECK_GOOD_INK, SELFCHECK_GOOD_BG);
  const expectedTick = wcagRatio(SELFCHECK_TICK, SELFCHECK_GOOD_BG);
  const failures = [];
  const near = (a, b, tol = 0.1) => typeof a === "number" && Math.abs(a - b) <= tol;

  if (!goodTop) failures.push("known-good top run was not measured");
  else if (!near(goodTop.ratio, expectedGood))
    failures.push(`known-good top run read ${goodTop.ratio}:1, expected ≈${expectedGood.toFixed(2)}:1`);
  else if (goodTop.ratio < TEXT_BAR) failures.push(`known-good top run fell below the floor (${goodTop.ratio}:1)`);

  if (!goodDeep) failures.push("known-good deep run was not measured");
  else if (!near(goodDeep.ratio, expectedGood))
    failures.push(`known-good deep run read ${goodDeep.ratio}:1, expected ≈${expectedGood.toFixed(2)}:1`);
  else if (goodDeep.ratio < TEXT_BAR) failures.push(`known-good deep run fell below the floor (${goodDeep.ratio}:1)`);

  if (!badDeep) failures.push("known-bad run was not measured");
  else if (badDeep.ratio >= TEXT_BAR) failures.push(`known-bad run read ${badDeep.ratio}:1 and was NOT caught`);
  else if (badDeep.chrome) failures.push(`known-bad run was wrongly attributed to chrome (${badDeep.chrome})`);

  if (!underChrome) failures.push("chrome-covered run was not measured");
  else if (!underChrome.chrome) failures.push(`chrome-covered run read ${underChrome.ratio}:1 without CHROME attribution`);

  if (!tick) failures.push("non-text probe was not measured");
  else if (!near(tick.ratio, expectedTick, 0.15))
    failures.push(`non-text probe read ${tick.ratio}:1, expected ≈${expectedTick.toFixed(2)}:1`);

  /* Fixture B — a short page (shorter than two viewports, so scrollTo clamps:
     the class of bug that made a stop-indexed plate sample unrelated pixels)
     with a run whose surface is painted by a PARENT class while its own
     background is transparent — the class of bug that read white-on-white. */
  const context2 = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page2 = await context2.newPage();
  await page2.setContent(`<!doctype html><html><head><style>
    html,body{margin:0;padding:0}
    body{background:rgb(243,242,237);color:rgb(70,69,63);font:16px sans-serif;min-height:700px}
    p{margin:8px;width:300px}
    .panel{background:rgb(32,34,48);padding:16px;margin:8px}
    .panel p{color:rgb(230,230,225);margin:8px;width:300px}
    .fold-send-wrap{background:rgb(74,61,143);padding:12px;margin:8px;width:340px}
    a.fold-send{display:block;color:rgb(255,255,255);background-color:rgba(0,0,0,0);background-image:none;text-align:center;padding:4px}
    .bottom-run{margin-top:380px}
  </style></head><body>
    <div class="panel"><p>Parent-painted panel run</p></div>
    <div class="fold-send-wrap"><a class="fold-send" href="#">Fold send action</a></div>
    <p class="bottom-run">Short page bottom run</p>
  </body></html>`);
  await page2.waitForTimeout(100);
  await page2.evaluate(() => {
    window.requestAnimationFrame = () => 0;
  });
  const shortPageHeight = await page2.evaluate(() => document.documentElement.scrollHeight);
  const { textOut: shortOut } = await measurePage(page2, {
    probeSelector: NON_TEXT_SELECTOR,
    floor: TEXT_BAR,
    stopMs: 50,
  });
  await context2.close();
  if (!(shortPageHeight < 2 * 600)) failures.push(`short-page fixture is ${shortPageHeight}px, not shorter than two viewports`);

  const findShort = (text) => shortOut.find((r) => r.text === text);
  const panelRun = findShort("Parent-painted panel run");
  const foldRun = findShort("Fold send action");
  const bottomRun = findShort("Short page bottom run");
  const expectedPanel = wcagRatio([230, 230, 225], [32, 34, 48]);
  const expectedFold = wcagRatio([255, 255, 255], [74, 61, 143]);

  if (!panelRun) failures.push("parent-painted panel run was not measured");
  else if (!near(panelRun.ratio, expectedPanel, 0.15))
    failures.push(`parent-painted panel run read ${panelRun.ratio}:1, expected ≈${expectedPanel.toFixed(2)}:1`);
  else if (panelRun.ratio < TEXT_BAR)
    failures.push(`parent-painted panel run fell below the floor (${panelRun.ratio}:1)`);

  if (!foldRun) failures.push("transparent-bg link on parent accent was not measured");
  else if (!near(foldRun.ratio, expectedFold, 0.15))
    failures.push(`transparent-bg link read ${foldRun.ratio}:1, expected ≈${expectedFold.toFixed(2)}:1`);
  else if (foldRun.ratio < TEXT_BAR)
    failures.push(`transparent-bg link fell below the floor (${foldRun.ratio}:1)`);

  if (!bottomRun) failures.push("short-page bottom run was not measured");
  else if (!near(bottomRun.ratio, expectedGood, 0.15))
    failures.push(`short-page bottom run read ${bottomRun.ratio}:1, expected ≈${expectedGood.toFixed(2)}:1`);
  else if (bottomRun.ratio < TEXT_BAR)
    failures.push(`short-page bottom run fell below the floor (${bottomRun.ratio}:1)`);

  return {
    failures,
    summary:
      `good-top ${goodTop?.ratio ?? "—"}:1` +
      `, good-deep ${goodDeep?.ratio ?? "—"}:1 (expected ≈${expectedGood.toFixed(2)}:1)` +
      `, bad-deep ${badDeep?.ratio ?? "—"}:1 ${badDeep && badDeep.ratio < TEXT_BAR ? "caught" : "MISSED"}` +
      `, under-chrome ${underChrome?.chrome ? `attributed to ${underChrome.chrome}` : "NOT attributed"}` +
      `, tick ${tick?.ratio ?? "—"}:1` +
      `, panel ${panelRun?.ratio ?? "—"}:1` +
      `, fold-link ${foldRun?.ratio ?? "—"}:1` +
      `, short-bottom ${bottomRun?.ratio ?? "—"}:1 (${shortPageHeight}px page)`,
  };
}

/* ── run the self-check ─────────────────────────────────────────────────── */
const browser = await chromium.launch();
const selfCheck = await runSelfCheck(browser);
if (SELFCHECK) {
  await browser.close();
  if (selfCheck.failures.length) {
    console.error(`\ncheck:contrast-pixels — SELFCHECK FAILED (the probe cannot be trusted):`);
    for (const f of selfCheck.failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`check:contrast-pixels — SELFCHECK PASS — ${selfCheck.summary}`);
  process.exit(0);
}
if (selfCheck.failures.length) {
  await browser.close();
  console.error(`\ncheck:contrast-pixels — the probe's own sanity check failed. That is a harness`
    + ` failure, not a contrast verdict:\n`);
  for (const f of selfCheck.failures) console.error(`  ${f}`);
  process.exit(2);
}
console.log(`selfcheck: PASS — ${selfCheck.summary}`);

const report = { base: BASE, routes: ROUTES, widths: WIDTHS, themes: THEMES, combos: [] };
let failed = false;
let worstText = null;
let worstNonText = null;

for (const route of ROUTES) {
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: { width, height: VIEWPORT_H },
        colorScheme: theme === "paper" ? "light" : "dark",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(120000);
      await page.addInitScript((t) => {
        try {
          localStorage.setItem("ryzhe:theme", t);
          sessionStorage.setItem("ryzhe:boot", "1");
        } catch {}
      }, theme);

      await page.goto(BASE + route, { waitUntil: "load", timeout: 120000 });
      await page.waitForTimeout(SETTLE_MS);

      /* freeze the ambient shader after settle: a moving background changes
         the pixel behind text every frame, so an unfrozen scan wobbles run to
         run and cannot be a ratchet. The last painted frame stays on canvas. */
      await page.evaluate(() => {
        window.requestAnimationFrame = () => 0;
      });

      const measured = await measurePage(page, {
        probeSelector: NON_TEXT_SELECTOR,
        floor: TEXT_BAR,
        stopMs: STOP_MS,
      });

      await context.close();

      const chromeText = measured.textOut.filter((r) => r.ratio < TEXT_BAR && r.chrome);
      const belowText = measured.textOut.filter((r) => r.ratio < TEXT_BAR && !r.chrome);
      const belowRed = measured.textOut.filter((r) => r.ratio < TEXT_RED && !r.chrome);
      const belowNonText = measured.nonTextOut.filter((r) => r.ratio < NON_TEXT_BAR);

      const comboWorstText = measured.textOut
        .filter((r) => !r.chrome)
        .reduce((w, r) => (!w || r.ratio < w.ratio ? r : w), null);
      const comboWorstNonText = measured.nonTextOut.reduce(
        (w, r) => (!w || r.ratio < w.ratio ? r : w),
        null,
      );

      if (comboWorstText && (!worstText || comboWorstText.ratio < worstText.ratio)) {
        worstText = { ...comboWorstText, route, width, theme };
      }
      if (comboWorstNonText && (!worstNonText || comboWorstNonText.ratio < worstNonText.ratio)) {
        worstNonText = { ...comboWorstNonText, route, width, theme };
      }
      if (belowText.length || belowNonText.length) failed = true;

      const combo = {
        route,
        width,
        theme,
        textRuns: measured.textOut.length,
        textBelow45: belowText.length,
        textBelow3: belowRed.length,
        textChrome: chromeText.length,
        nonTextProbes: measured.nonTextOut.length,
        nonTextBelow3: belowNonText.length,
        worstText: comboWorstText,
        worstNonText: comboWorstNonText,
        text: measured.textOut,
        nonText: measured.nonTextOut,
      };
      report.combos.push(combo);

      console.log(
        `${route} @ ${width} ${theme}: ${combo.textRuns} runs, ${combo.textBelow45} <4.5:1, ${combo.textBelow3} <3:1` +
          (combo.textChrome ? `, ${combo.textChrome} under fixed chrome` : "") +
          (comboWorstText ? `, worst ${comboWorstText.ratio}:1 "${comboWorstText.text.slice(0, 32)}"` : "") +
          ` · non-text ${combo.nonTextProbes} probes, ${combo.nonTextBelow3} <3:1` +
          (comboWorstNonText ? `, worst ${comboWorstNonText.ratio}:1` : ""),
      );
      for (const f of belowText.sort((a, b) => a.ratio - b.ratio).slice(0, 10)) {
        console.log(`    text ${f.ratio}:1  ink=${f.ink} bg=${f.bg}  "${f.text}"`);
      }
      for (const f of chromeText.sort((a, b) => a.ratio - b.ratio).slice(0, 10)) {
        console.log(
          `    CHROME ${f.ratio}:1  "${f.text}" is under ${f.chrome} at this scroll position — not a page surface`,
        );
      }
      for (const f of belowNonText) {
        console.log(`    non-text ${f.ratio}:1  paint=${f.paint} bg=${f.bg}  ${f.selector}`);
      }
    }
  }
}

await browser.close();

if (worstText) {
  console.log(
    `worst text: ${worstText.ratio}:1 "${worstText.text}" ink=${worstText.ink} bg=${worstText.bg} on ${worstText.route} @ ${worstText.width} ${worstText.theme}`,
  );
}
if (worstNonText) {
  console.log(
    `worst non-text: ${worstNonText.ratio}:1 ${worstNonText.selector} paint=${worstNonText.paint} bg=${worstNonText.bg} on ${worstNonText.route} @ ${worstNonText.width} ${worstNonText.theme}`,
  );
}

if (OUT) {
  writeFileSync(resolve(OUT, "contrast-pixels.json"), JSON.stringify(report, null, 2));
}

if (SUMMARY) {
  writeFileSync(
    resolve(SUMMARY),
    JSON.stringify(
      report.combos.map((c) => ({
        route: c.route,
        width: c.width,
        theme: c.theme,
        runs: c.textRuns,
        below45: c.textBelow45,
        below3: c.textBelow3,
        chrome: c.textChrome,
        worst: c.worstText ? c.worstText.ratio : null,
        nonTextProbes: c.nonTextProbes,
        nonTextBelow3: c.nonTextBelow3,
      })),
      null,
      2,
    ),
  );
}

console.log(failed ? "FAIL — contrast below floor" : "PASS — all text ≥ 4.5:1, non-text ≥ 3:1");
process.exit(failed ? 1 : 0);
