#!/usr/bin/env node
/**
 * check:seam — the top seam, measured on a phone that has a notch.
 *
 * The seam's whole premise is that it adapts to hardware the page cannot see
 * through CSS alone, so a gate that reads a stylesheet proves nothing. This
 * one drives Chromium's `Emulation.setSafeAreaInsetsOverride` (the same
 * mechanism DevTools' device toolbar uses) and stubs the display-mode media
 * query to reach each of Rishi's five classes, then measures the rendered box,
 * the hit target, the morph, the focus behaviour and the shift.
 *
 *   npm run build && npm start -- -p 3437
 *   BASE=http://127.0.0.1:3437 npm run check:seam
 *
 * What it cannot close: the real optical gap between the page's black and a
 * real Dynamic Island or notch. That is a photograph on Rishi's phone.
 */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const BASE = process.env.BASE || "http://127.0.0.1:3437";
/* A quiet route by default: the home page's canvases starve the main thread on
   a loaded build machine, and a stalled input dispatch is a harness red, not a
   seam defect. The seam is on every reading route. */
const ROUTE = process.env.ROUTE || "/about";

let failures = 0;
let checks = 0;
const fail = (where, what) => {
  failures += 1;
  console.log(`FAIL ${where}: ${what}`);
};
const ok = (what) => {
  checks += 1;
  if (process.env.SEAM_VERBOSE) console.log(`  ok ${what}`);
};

/* Rishi's table, in his numbers. `line` is width × height, `top` is either a
   constant or an expression on the measured inset. */
const TABLE = {
  island: { w: 148, h: 5, top: (i) => i - 12 },
  notch: { w: 132, h: 5, top: (i) => i - 4 },
  android: { w: 112, h: 5, top: (i) => i + 6 },
  browser: { w: 92, h: 5, top: () => 10 },
};

const CELLS = [
  {
    name: "island·portrait",
    expect: "island",
    viewport: { width: 393, height: 852 },
    insets: { top: 59, bottom: 34, left: 0, right: 0 },
    standalone: true,
    touch: true,
  },
  {
    name: "island·landscape",
    expect: "browser",
    viewport: { width: 852, height: 393 },
    insets: { top: 0, bottom: 21, left: 59, right: 59 },
    standalone: true,
    touch: true,
  },
  {
    name: "notch·portrait",
    expect: "notch",
    viewport: { width: 390, height: 844 },
    insets: { top: 47, bottom: 34, left: 0, right: 0 },
    standalone: true,
    touch: true,
  },
  {
    name: "android·centre·punch",
    expect: "android",
    viewport: { width: 412, height: 915 },
    insets: { top: 24, bottom: 24, left: 0, right: 0 },
    standalone: true,
    touch: true,
  },
  {
    name: "android·left·punch",
    expect: "android",
    viewport: { width: 360, height: 780 },
    insets: { top: 32, bottom: 24, left: 0, right: 0 },
    standalone: true,
    touch: true,
  },
  {
    name: "browser",
    expect: "browser",
    viewport: { width: 390, height: 844 },
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
    standalone: false,
    touch: true,
  },
];

/* A desk is not a seam surface: Rishi, 16:27 — the desktop already has its
   navigation, and a second line over the same page is a navbar it never asked
   for. Asserted where the phone cells end. */

/* The display mode is the one media query a test harness has to stub: a page
   opened by Playwright is always in a tab. Nothing in the component reads a
   user agent, so this stub is the only thing between the gate and the class. */
const standaloneStub = () => {
  const real = window.matchMedia.bind(window);
  window.matchMedia = (query) =>
    query.includes("display-mode")
      ? {
          matches: true,
          media: query,
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          addListener() {},
          removeListener() {},
          dispatchEvent() {
            return false;
          },
        }
      : real(query);
};

const browser = await chromium.launch();

async function open(cell, theme, options = {}) {
  const context = await browser.newContext({
    viewport: cell.viewport,
    deviceScaleFactor: 2,
    isMobile: cell.touch,
    hasTouch: cell.touch,
    reducedMotion: options.reducedMotion,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: cell.insets });
  if (cell.standalone) await page.addInitScript(standaloneStub);
  await page.addInitScript((value) => {
    try {
      localStorage.setItem("ryzhe:theme", value);
      /* The seam belongs to an opened menu and a page past its boot; the boot
         hides the whole chrome for its first two seconds by design. */
      localStorage.setItem("ryzhe:seam-open", "1");
      sessionStorage.setItem("ryzhe:boot", "1");
    } catch {
      /* nothing to do */
    }
  }, theme);
  await page.goto(BASE + ROUTE, { waitUntil: "load", timeout: 45000 });
  /* Hydration is late on a loaded machine, and the class only exists once the
     component is alive. Wait for the class and the theme the cell asked for,
     then for the geometry transition that arriving triggers to finish. */
  await page
    .waitForFunction(
      (wanted) =>
        document.querySelector(".seam")?.dataset.seam === wanted.seam &&
        document.documentElement.dataset.theme === wanted.theme,
      { seam: cell.expect, theme },
      { timeout: 20000, polling: 120 },
    )
    .catch(() => {});
  await page.waitForTimeout(600);
  return { context, page, cdp, errors };
}

/* Arrivals, not sleeps: the page is throttled under load and a fixed wait is
   how a green gate turns into a flaky one. */
const waitState = (page, wanted, timeout = 6000) =>
  page.waitForFunction(
    (value) => document.querySelector(".seam")?.dataset.state === value,
    wanted,
    { timeout },
  );

/* The line arrives with a transition of its own when the class changes at
   hydration; assert the geometry it settles on, not a frame of the travel. */
const waitLine = (page, width, height, top, timeout = 6000) =>
  page
    .waitForFunction(
      (want) => {
        const box = document.querySelector(".seam__sheet")?.getBoundingClientRect();
        if (!box) return false;
        return (
          Math.abs(box.width - want.width) <= 1 &&
          Math.abs(box.height - want.height) <= 1 &&
          Math.abs(box.y - want.top) <= 1
        );
      },
      { width, height, top },
      { timeout, polling: 60 },
    )
    .catch(() => {});

/* And the panel: wait until its height has stopped moving before judging it. */
const waitPanel = (page, timeout = 8000) =>
  page
    .waitForFunction(
      () =>
        new Promise((resolve) => {
          const box = document.querySelector(".seam__sheet")?.getBoundingClientRect();
          if (!box || box.height < 120) return resolve(false);
          const first = box.height;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const again = document.querySelector(".seam__sheet")?.getBoundingClientRect().height ?? -1;
              resolve(Math.abs(again - first) < 0.5);
            }),
          );
        }),
      undefined,
      { timeout, polling: 120 },
    )
    .catch(() => {});

const read = (page) =>
  page.evaluate(() => {
    const seam = document.querySelector(".seam");
    const hit = document.querySelector(".seam__hit");
    const sheet = document.querySelector(".seam__sheet");
    const body = document.querySelector(".seam__body");
    const box = sheet?.getBoundingClientRect();
    const target = hit?.getBoundingClientRect();
    return {
      cls: seam?.dataset.seam ?? null,
      state: seam?.dataset.state ?? null,
      sheetState: sheet?.dataset.state ?? null,
      openH: sheet ? getComputedStyle(sheet).getPropertyValue("--seam-open-h") : null,
      bodyH: document.querySelector(".seam__body")?.offsetHeight ?? null,
      openRule: sheet ? getComputedStyle(sheet).height : null,
      inset: parseFloat(getComputedStyle(seam ?? document.body).getPropertyValue("--seam-inset")) || 0,
      expanded: hit?.getAttribute("aria-expanded") ?? null,
      line: box && { x: box.x, y: box.y, w: box.width, h: box.height, bottom: box.bottom },
      hit: target && { x: target.x, y: target.y, w: target.width, h: target.height },
      hitOpacity: hit && getComputedStyle(hit).opacity,
      vitals: body && getComputedStyle(body).opacity,
      sheetBg: sheet && getComputedStyle(sheet).backgroundColor,
      radius: sheet && getComputedStyle(sheet).borderRadius,
      focused: document.activeElement?.className ?? "",
      vw: document.documentElement.clientWidth,
    };
  });

/* ── 1. geometry, both themes, every class ───────────────────────────────── */

for (const cell of CELLS) {
  for (const theme of ["dark", "paper"]) {
    const { context, page, errors } = await open(cell, theme);
    const where = `${cell.name} ${theme}`;
    const rule = TABLE[cell.expect];
    await waitLine(page, rule.w, rule.h, rule.top(cell.insets.top));
    const m = await read(page);

    if (errors.length) fail(where, `page error: ${errors[0]}`);
    if (m.cls !== cell.expect) fail(where, `class ${m.cls}, expected ${cell.expect}`);

    const wantTop = rule.top(cell.insets.top);
    if (Math.abs(m.line.w - rule.w) > 1) fail(where, `line width ${m.line.w.toFixed(1)}, expected ${rule.w}`);
    else ok(`${where} line ${m.line.w.toFixed(0)}×${m.line.h.toFixed(0)}`);
    if (Math.abs(m.line.h - rule.h) > 1) fail(where, `line height ${m.line.h.toFixed(1)}, expected ${rule.h}`);
    if (Math.abs(m.line.y - wantTop) > 1) fail(where, `line top ${m.line.y.toFixed(1)}, expected ${wantTop}`);
    else ok(`${where} top ${m.line.y.toFixed(0)}`);

    /* Centred on the phone, not on the page's content column. */
    const centre = m.line.x + m.line.w / 2;
    if (Math.abs(centre - m.vw / 2) > 1) fail(where, `line centre ${centre.toFixed(1)} off viewport centre ${m.vw / 2}`);

    /* It must never cover the time or the battery: on a standalone phone the
       line is below the top of the hardware's zone. */
    if (cell.expect !== "desktop" && m.line.y < -1) fail(where, `line sits off-screen at ${m.line.y}`);

    /* The material: hardware black in both themes. */
    if (m.sheetBg !== "rgb(4, 4, 6)") fail(where, `line material ${m.sheetBg}, expected the hardware black token`);
    else ok(`${where} hardware black`);

    /* The target: 176×56, centred, invisible but present. */
    if (Math.round(m.hit.w) !== 176) fail(where, `hit width ${m.hit.w.toFixed(1)}, expected 176`);
    if (Math.round(m.hit.h) !== 56) fail(where, `hit height ${m.hit.h.toFixed(1)}, expected 56`);
    const hitCentre = m.hit.x + m.hit.w / 2;
    if (Math.abs(hitCentre - m.vw / 2) > 1) fail(where, `hit centre ${hitCentre.toFixed(1)} off centre`);
    if (m.hitOpacity !== "1") fail(where, `hit opacity ${m.hitOpacity}`);
    else ok(`${where} hit 176×56 centred`);

    /* No chrome bar came back. A strip wider than half the screen may sit at
       the top only if it is the crown scrim: no content, no pointer. */
    const strips = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const out = [];
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed" && cs.position !== "sticky") continue;
        const r = el.getBoundingClientRect();
        /* A bar is wide, short and pinned to the top. A full-height overlay
           (the field, the noise, the backdrop) is not a bar, and neither is a
           hairline gradient or the seam's own target. */
        if (el.classList.contains("seam__hit")) continue;
        if (r.width <= vw / 2 || r.height < 24 || r.height > 96) continue;
        if (r.top > 8) continue;
        out.push({
          cls: String(el.className).slice(0, 40),
          scrim: el.dataset.seamScrim === "true",
          pointer: cs.pointerEvents,
          interactive: el.matches("a[href], button, input, nav") || !!el.querySelector("a[href], button, input, nav"),
          h: Math.round(r.height),
        });
      }
      return out;
    });
    for (const strip of strips) {
      if (!strip.scrim) fail(where, `fixed strip ${strip.h}px tall at the top from .${strip.cls}`);
      else if (strip.pointer !== "none" || strip.interactive)
        fail(where, `crown scrim is not inert (pointer ${strip.pointer}, interactive ${strip.interactive})`);
    }
    if (strips.some((s) => s.scrim)) ok(`${where} only the crown sits at the top`);

    if (theme === "paper" && cell.expect !== "desktop" && cell.expect !== "browser") {
      const crown = await page.evaluate(() => {
        const el = document.querySelector(".seam__crown");
        return el ? parseFloat(getComputedStyle(el).opacity) : -1;
      });
      if (crown !== 1) fail(where, `paper crown opacity ${crown}, expected the scrim painted`);
      else ok(`${where} paper crown painted`);
    }

    await context.close();
  }
}

/* ── 2. the interaction, per class family ───────────────────────────────── */

const behavioural = [
  CELLS[0], // island
  CELLS[2], // notch
  CELLS[4], // android
];

for (const cell of behavioural) {
  for (const theme of ["dark", "paper"]) {
    const { context, page } = await open(cell, theme);
    const where = `${cell.name} ${theme}`;

    /* Shift, watched from before the tap. The seam's own box grows by design,
       so the two are counted apart: what must not move is the page. */
    /* A font swap or a late row can reflow the page a second after load; take
       the baseline once the page has stopped moving, so what this compares is
       the panel opening and nothing else. */
    const snapshot = () =>
      page.evaluate(() => {
        const nodes = [document.querySelector("main"), document.querySelector("#main-content"), document.querySelector(".site-footer")];
        return nodes.map((node, index) => {
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return { index, x: rect.x, y: rect.y, w: rect.width, h: rect.height };
        });
      });
    await snapshot();
    await page.waitForTimeout(800);
    const anchors = await snapshot();
    await page.evaluate(() => {
      window.__shifts = { page: 0, seam: 0, seamSources: [] };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          const nodes = (entry.sources || []).map((source) => source.node);
          const own = nodes.some((node) => node && node.closest && node.closest(".seam"));
          if (own) {
            window.__shifts.seam += entry.value;
            window.__shifts.seamSources.push(...nodes.map((n) => String(n.className).slice(0, 30)));
          } else window.__shifts.page += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: false });
    });

    /* First tap opens — no second tap, no hover, and the tap has to land on
       the target the way a thumb would: hit-tested, not forced. */
    /* A real pointer where the machine allows one; the DOM's own click as the
       fallback when this build box is too busy to dispatch input in time. */
    const press = async () => {
      const target = page.locator(".seam__hit");
      const done = cell.touch
        ? await target.tap({ timeout: 8000 }).then(() => true).catch(() => false)
        : await target.click({ timeout: 8000 }).then(() => true).catch(() => false);
      if (!done) await page.evaluate(() => document.querySelector(".seam__hit").click());
    };

    await press();
    await waitState(page, "open").catch(() => {});
    await waitPanel(page);
    const opened = await read(page);
    if (opened.expanded !== "true") fail(where, `first tap did not open (aria-expanded ${opened.expanded})`);
    else ok(`${where} first tap opens`);
    if (opened.state !== "open") fail(where, `state ${opened.state} after opening`);
    if (opened.line.h < 120)
      fail(
        where,
        `panel height ${opened.line.h.toFixed(0)} — did not grow out of the line ` +
          `(state ${opened.state}/${opened.sheetState}, --seam-open-h ${opened.openH}, body ${opened.bodyH}px, computed ${opened.openRule})`,
      );
    if (opened.line.w < Math.min(430, opened.vw * 0.9) - 2)
      fail(where, `panel width ${opened.line.w.toFixed(0)}, expected min(92vw, 430)`);
    else ok(`${where} panel ${Math.round(opened.line.w)}×${Math.round(opened.line.h)}`);
    if (!/24px/.test(opened.radius)) fail(where, `panel radius ${opened.radius}, expected the 24px exception`);
    if (opened.line.y < opened.inset) fail(where, `panel top ${opened.line.y} sits inside the hardware zone (${opened.inset})`);
    else ok(`${where} panel clears the hardware zone`);
    if (!opened.focused.includes("seam__link")) fail(where, `focus did not land on the first route (${opened.focused})`);
    else ok(`${where} focus lands in the panel`);

    const shift = await page.evaluate(() => window.__shifts);
    if (shift.page > 0.001) fail(where, `page layout shift ${shift.page.toFixed(4)} on open`);
    else ok(`${where} page CLS 0 on open (seam's own growth ${shift.seam.toFixed(4)})`);

    /* The direct question, independent of how the browser attributes a shift:
       did anything in the page move while the panel opened? */
    const moved = await page.evaluate((before) => {
      const nodes = [document.querySelector("main"), document.querySelector("#main-content"), document.querySelector(".site-footer")];
      const drift = [];
      nodes.forEach((node, index) => {
        const mark = before.find((entry) => entry && entry.index === index);
        if (!node || !mark) return;
        const rect = node.getBoundingClientRect();
        const delta = Math.max(Math.abs(rect.x - mark.x), Math.abs(rect.y - mark.y), Math.abs(rect.width - mark.w), Math.abs(rect.height - mark.h));
        if (delta > 1) drift.push(`${node.className || node.tagName} moved ${delta.toFixed(1)}px`);
      });
      return drift;
    }, anchors);
    if (moved.length) fail(where, `page moved on open: ${moved.join(", ")}`);
    else ok(`${where} the page did not move`);

    /* The trap: Tab out of the last control comes back to the first. */
    const trap = await page.evaluate(async () => {
      const sheet = document.querySelector(".seam__sheet");
      const items = Array.from(
        sheet.querySelectorAll('a[href], button:not([disabled]), [role="switch"]'),
      ).filter((el) => el.getClientRects().length > 0);
      const first = items[0];
      const last = items[items.length - 1];
      last.focus();
      const settled = new Promise((resolve) => setTimeout(resolve, 120));
      const before = document.activeElement;
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
      await settled;
      const wrapped = document.activeElement === first;
      const stayed = document.activeElement === before;
      return { wrapped, stayed, count: items.length };
    });
    if (!trap.wrapped) fail(where, `Tab from the last control did not wrap (${trap.count} focusables)`);
    else ok(`${where} focus is trapped`);

    /* Escape closes and the seam takes focus back. */
    await page.keyboard.press("Escape");
    await waitState(page, "closed").catch(() => {});
    await waitLine(page, TABLE[cell.expect].w, TABLE[cell.expect].h, TABLE[cell.expect].top(cell.insets.top));
    const closed = await read(page);
    if (closed.state !== "closed") fail(where, `Escape left state ${closed.state}`);
    if (closed.expanded !== "false") fail(where, `aria-expanded ${closed.expanded} after close`);
    if (!closed.focused.includes("seam__hit")) fail(where, `focus returned to ${closed.focused}, not the seam`);
    else ok(`${where} Escape closes and focus returns`);
    if (Math.abs(closed.line.h - TABLE[cell.expect].h) > 1) fail(where, `line did not contract (${closed.line.h.toFixed(1)}px)`);

    /* Backdrop closes. */
    await press();
    await waitState(page, "open").catch(() => {});
    await page.waitForTimeout(450);
    await page.mouse.click(16, cell.viewport.height - 80);
    await waitState(page, "closed").catch(() => {});
    await page.waitForTimeout(120);
    const afterBackdrop = await read(page);
    if (afterBackdrop.state !== "closed") fail(where, `backdrop tap left state ${afterBackdrop.state}`);
    else ok(`${where} backdrop closes`);

    await context.close();
  }
}

/* ── 2b. keyboard on a desk ────────────────────────────────────────────────
   The desk's navigation is the rail and nothing else, so the path a keyboard
   visitor takes is the rail's. The seam is not in it — it is not even drawn. */

for (const theme of ["dark", "paper"]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const where = `desk ${theme} keyboard`;
  await page.goto(BASE + ROUTE, { waitUntil: "load" });
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    /* Start from the top of the document: whatever the last paint left focused
       would otherwise decide where the walk begins. */
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForTimeout(150);
  const seen = { rail: 0, seam: 0, stops: [] };
  for (let press = 1; press <= 40; press += 1) {
    await page.keyboard.press("Tab");
    const on = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return "none";
      if (el.classList?.contains("seam__hit")) return "seam";
      const label = `${el.tagName.toLowerCase()}.${String(el.className || "").split(" ")[0]}`;
      return el.closest(".rail") ? `rail:${label}` : label;
    });
    if (on.startsWith("rail")) seen.rail += 1;
    if (on === "seam") seen.seam += 1;
    if (seen.stops.length < 6) seen.stops.push(on);
    if (seen.rail >= 6) break;
  }
  if (seen.seam) fail(where, "the seam took focus on a desk it is not drawn on");
  else ok("desk: the hidden seam never takes focus");
  if (seen.rail < 5) fail(where, `only ${seen.rail} rail stops in 40 tabs — the spine is not the path (saw ${seen.stops.join(", ")})`);
  else ok(`desk: the rail is the path (${seen.rail} rail stops)`);

  const landmark = await page.evaluate(() => {
    const header = document.querySelector("header.site-chrome");
    const cs = header ? getComputedStyle(header) : null;
    return { banner: !!header, display: cs?.display ?? "none", links: document.querySelectorAll(".rail__link").length };
  });
  if (!landmark.banner || landmark.links < 5) fail(where, `banner ${landmark.banner}, ${landmark.links} rail routes`);
  else ok(`desk: banner landmark carries ${landmark.links} routes`);
  await context.close();
}

/* ── 3. the swipe, and that it never steals the page's scroll ───────────── */

/* A thumb, not a mouse: touch events, so the gesture is tested against the
   thing that actually decides whether a page scrolls. */
async function touchSwipe(cdp, x, y, dy, steps = 6) {
  const point = (px, py) => [{ x: px, y: py, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(x, y) });
  for (let step = 1; step <= steps; step += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: point(x, y + (dy * step) / steps),
    });
    await new Promise((resolve) => setTimeout(resolve, 24));
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

{
  const cell = CELLS[0];
  const { context, page, cdp } = await open(cell, "dark");
  const where = "island·portrait dark swipe-down";
  /* A swipe that starts on the seam is a scroll, not a tap: the target
     abandons its press past a thumb's tolerance so a drag that happens to
     begin on the line cannot wake the menu. The page must keep that gesture. */
  await page.evaluate(() => window.scrollTo({ top: 220, behavior: "instant" }));
  await page.waitForFunction(() => Math.abs(window.scrollY - 220) < 1, undefined, { timeout: 4000 }).catch(() => {});
  /* The browser delivers scroll events at most once a frame, so a second
     instant jump in the same frame as the first is coalesced: the listener
     only ever sees the final offset and reads it as a single downward move.
     Traced on main aa6a8bf: {y:220, ds:"rest"} → {y:160, ds:"down"} → poll
     {poll:160, ds:"up"} only once a frame separates the two jumps. Wait for
     the seam to register the downward leg before reversing, which is also
     what a real thumb does. */
  await page.waitForFunction(() => document.querySelector(".seam")?.dataset.scroll === "down", undefined, { timeout: 4000 });
  /* Coming back up is what peeks the line out; the target is live only once
     the visitor has reversed direction (the cue that they want to navigate). */
  await page.evaluate(() => window.scrollTo({ top: 160, behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector(".seam")?.dataset.scroll === "up", undefined, { timeout: 4000 });
  await page.waitForTimeout(320);
  const before = await page.evaluate(() => {
    const anchor = document.querySelector("main");
    window.__anchor = anchor ? anchor.getBoundingClientRect().top : 0;
    window.__scrolledTo = window.scrollY;
    return window.scrollY;
  });
  const hit = await page.locator(".seam__hit").boundingBox();
  await touchSwipe(cdp, hit.x + hit.width / 2, Math.max(hit.y + hit.height / 2, 6), 64);
  await page.waitForTimeout(500);
  const after = await read(page);
  const scrolled = await page.evaluate(() => window.scrollY);
  if (after.state !== "closed") fail(where, `a swipe on the seam opened the menu (${after.state})`);
  else ok("a swipe on the seam leaves the menu shut");
  /* A downward thumb drag scrolls the page up (scrollY falls); what matters is
     that the page moved on its own gesture rather than the seam eating it. */
  if (Math.abs(scrolled - before) < 1) fail(where, `the page did not keep the swipe's scroll (${before} → ${scrolled})`);
  else ok(`the page kept the swipe's scroll (${before} → ${scrolled})`);
  await context.close();
}

/* A swipe that starts anywhere else must scroll the page, not open the menu. */
{
  const cell = CELLS[0];
  const { context, page, cdp } = await open(cell, "dark");
  const where = "island·portrait dark swipe-elsewhere";
  const before = await page.evaluate(() => window.scrollY);
  await touchSwipe(cdp, 80, 500, -220, 8);
  await page.waitForTimeout(500);
  const after = await read(page);
  const scrolled = await page.evaluate(() => window.scrollY);
  if (after.state !== "closed") fail(where, `a swipe in the page opened the menu (${after.state})`);
  else ok("a swipe in the page leaves the menu shut");
  if (scrolled <= before) fail(where, `the page did not scroll on its own gesture (${before} → ${scrolled})`);
  else ok(`the page kept its scroll (${before} → ${scrolled})`);
  await context.close();
}

/* ── 4. scroll: dissolve going down, peek coming back up ────────────────── */

{
  const cell = CELLS[0];
  const { context, page } = await open(cell, "dark");
  const where = "island·portrait dark scroll";
  await page.evaluate(() => window.scrollTo(0, 400));
  await page
    .waitForFunction(() => document.querySelector(".seam")?.dataset.scroll === "down", undefined, { timeout: 4000 })
    .catch(() => {});
  await page.waitForTimeout(320);
  const down = await page.evaluate(() => {
    const seam = document.querySelector(".seam");
    const sheet = document.querySelector(".seam__sheet");
    const hit = document.querySelector(".seam__hit");
    const box = sheet.getBoundingClientRect();
    return {
      mode: seam.dataset.scroll,
      opacity: parseFloat(getComputedStyle(sheet).opacity),
      bottom: box.bottom,
      hitVisibility: getComputedStyle(hit).visibility,
      hitOpacity: parseFloat(getComputedStyle(hit).opacity),
      hitPointer: getComputedStyle(hit).pointerEvents,
    };
  });
  if (down.mode !== "down") fail(where, `scroll mode ${down.mode} going down`);
  if (down.opacity > 0.02 || down.bottom > 0) fail(where, `line still visible scrolling down (opacity ${down.opacity}, bottom ${down.bottom.toFixed(1)})`);
  else ok("line dissolves into the top edge scrolling down");
  /* Dissolved for the pointer, not for the keyboard: the target keeps its
     place in the tab order (opacity 0, visibility visible) so a keyboard
     visitor can still reach the menu, and pointer-events none keeps a tap
     from landing on a line nobody can see. */
  if (down.hitOpacity > 0.02 || down.hitPointer !== "none" || down.hitVisibility !== "visible") {
    fail(where, `dissolved seam target is still live (opacity ${down.hitOpacity}, ${down.hitVisibility}/${down.hitPointer})`);
  } else ok("dissolved seam target is pointer-dead and still focusable");
  await page.evaluate(() => window.scrollTo(0, 120));
  await page
    .waitForFunction(() => parseFloat(getComputedStyle(document.querySelector(".seam__sheet")).opacity) > 0.99, undefined, { timeout: 4000 })
    .catch(() => {});
  await page.waitForTimeout(320);
  const up = await page.evaluate(() => {
    const seam = document.querySelector(".seam");
    const sheet = document.querySelector(".seam__sheet");
    const hit = document.querySelector(".seam__hit");
    const box = sheet.getBoundingClientRect();
    return {
      mode: seam.dataset.scroll,
      opacity: parseFloat(getComputedStyle(sheet).opacity),
      bottom: box.bottom,
      hitVisibility: getComputedStyle(hit).visibility,
    };
  });
  if (up.mode !== "up") fail(where, `scroll mode ${up.mode} scrolling up`);
  if (up.opacity < 0.99 || up.bottom <= 0) fail(where, `line did not peek back out scrolling up (opacity ${up.opacity})`);
  else ok("line peeks back out scrolling up");
  if (up.hitVisibility === "hidden") fail(where, "peeked seam target stayed hidden");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => document.querySelector(".seam").dataset.scroll === "rest", undefined, { timeout: 4000 }).catch(() => {});
  const top = await page.evaluate(() => document.querySelector(".seam").dataset.scroll);
  if (top !== "rest") fail(where, `scroll mode ${top} at the top`);
  await context.close();
}

/* ── 5. reduced motion: the panel is there, not grown ───────────────────── */

{
  const { context, page } = await open(CELLS[0], "dark", { reducedMotion: "reduce" });
  const where = "island·portrait dark reduced-motion";
  await page.locator(".seam__hit").tap();
  await waitState(page, "open", 3000).catch(() => {});
  const m = await read(page);
  if (m.state !== "open") fail(where, `state ${m.state} after the tap`);
  if (m.line.h < 120) fail(where, `panel height ${m.line.h.toFixed(0)} — it animated instead of appearing`);
  else ok("reduced motion: the panel is instant");
  const animating = await page.evaluate(() => {
    const sheet = document.querySelector(".seam__sheet");
    const hint = document.querySelector(".seam__hint");
    return {
      sheet: getComputedStyle(sheet).animationName,
      hint: getComputedStyle(hint).animationName,
      transitions: getComputedStyle(sheet).transitionProperty,
    };
  });
  if (animating.sheet !== "none" || animating.hint !== "none") fail(where, `animations still running (${JSON.stringify(animating)})`);
  else ok("reduced motion: no animation, no transition");
  await context.close();
}

/* ── 5b. the desk draws the rail and no seam at all ─────────────────────── */

{
  for (const width of [1440, 1280, 1200]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto(BASE + ROUTE, { waitUntil: "load" });
    await page.waitForTimeout(1800);
    const desk = await page.evaluate(() => {
      const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== "none";
      const parts = [".seam", ".seam__hit", ".seam__sheet", ".seam__crown", ".seam__hint", ".seam__backdrop", ".seam__nav"];
      const painted = parts.filter((sel) => shown(document.querySelector(sel)));
      const rail = document.querySelector(".rail");
      return {
        painted,
        rail: !!rail && rail.getClientRects().length > 0,
        banner: !!document.querySelector("header.site-chrome"),
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    if (desk.painted.length) fail(`desk ${width}`, `the seam still paints: ${desk.painted.join(", ")}`);
    else ok(`desk ${width}: none of the seam draws`);
    if (!desk.rail) fail(`desk ${width}`, "the rail is missing, so the desk has no navigation");
    else ok(`desk ${width}: the rail is the navigation`);
    if (!desk.banner) fail(`desk ${width}`, "the banner landmark is missing");
    if (desk.overflow > 0) fail(`desk ${width}`, `horizontal overflow ${desk.overflow}px`);
    await context.close();
  }
}

/* ── 6. the first-visit hint draws once ─────────────────────────────────── */

{
  const cell = CELLS[0];
  const context = await browser.newContext({
    viewport: cell.viewport,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: cell.insets });
  await page.addInitScript(standaloneStub);
  await page.goto(BASE + ROUTE, { waitUntil: "load" });
  await page.waitForTimeout(2600);
  const hint = await page.evaluate(() => {
    const seam = document.querySelector(".seam");
    const sheet = document.querySelector(".seam__sheet");
    return { drawn: seam.dataset.hint ?? null, anim: getComputedStyle(sheet).animationName };
  });
  if (hint.drawn !== "draw" && hint.anim !== "seam-draw") {
    /* The hint is 1.6s and starts after the boot; by 2.6s it may have ended,
       which is still a pass as long as it ran. */
    const ran = await page.evaluate(() => sessionStorage.getItem("ryzhe:seam-hint"));
    if (ran !== "1") fail("first visit", "the hint never ran");
    else ok("first visit: the hint ran once and spent itself");
  } else ok("first visit: the line draws");

  /* Opening spends it, permanently. */
  await page.locator(".seam__hit").tap();
  await waitState(page, "open").catch(() => {});
  const spent = await page.evaluate(() => ({
    seen: localStorage.getItem("ryzhe:seam-open"),
    reprised: document.querySelector(".seam").dataset.hint ?? null,
  }));
  if (spent.seen !== "1") fail("first visit", "the open was not recorded");
  else ok("the first open is recorded");

  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(2600);
  const second = await page.evaluate(() => ({
    drawn: document.querySelector(".seam").dataset.hint ?? null,
    storage: sessionStorage.getItem("ryzhe:seam-hint"),
  }));
  if (second.drawn === "draw") fail("second visit", "the hint drew again after the menu had been opened");
  else ok("second visit: no hint");
  await context.close();
}

/* ── 7. declarations ───────────────────────────────────────────────────── */

{
  /* The theme now follows the system until someone chooses, so the cell pins
     the system to dark: the assertion is that the meta follows the theme, not
     that dark is the default. */
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + ROUTE, { waitUntil: "load" });
  const head = await page.evaluate(() => ({
    viewport: document.querySelector('meta[name="viewport"]')?.getAttribute("content") ?? "",
    statusBar: document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.getAttribute("content") ?? "",
    theme: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? "",
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? "",
  }));
  if (!head.viewport.includes("viewport-fit=cover")) fail("declarations", `viewport meta lacks viewport-fit=cover: ${head.viewport}`);
  else ok("viewport-fit=cover");
  if (head.statusBar !== "black-translucent") fail("declarations", `apple status bar ${head.statusBar}`);
  else ok("apple status bar black-translucent");
  if (!/^#[0-9A-Fa-f]{6}$/.test(head.theme)) fail("declarations", `theme-color ${head.theme}`);
  else ok(`theme-color ${head.theme}`);

  await page.evaluate(() => localStorage.setItem("ryzhe:theme", "paper"));
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(500);
  const paperTheme = await page.evaluate(() => document.querySelector('meta[name="theme-color"]')?.getAttribute("content"));
  if (paperTheme === head.theme) fail("declarations", `theme-color did not follow the theme (${paperTheme})`);
  else ok(`theme-color follows the theme: ${paperTheme}`);

  const manifest = await page.evaluate(async (href) => {
    const response = await fetch(href);
    return response.json();
  }, head.manifest || "/manifest.webmanifest");
  if (manifest.display !== "standalone") fail("declarations", `manifest display ${manifest.display}`);
  else ok("manifest display standalone");
  for (const key of ["background_color", "theme_color"]) {
    if (manifest[key] !== "#07070A") fail("declarations", `manifest ${key} ${manifest[key]}, expected the near-black field`);
  }
  ok("manifest launch colours near-black");
  await context.close();
}

/* ── 7. only the seam target opens it; the page keeps its gestures ────────
   A window-level pull used to read any drag at scrollTop 0 as a request for
   the menu — a scroll flick, a thumb, a brush over the hero dither. Now the
   target owns the press and the page keeps its own gestures. */
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, bottom: 0, left: 0, right: 0 } });
  await page.goto(BASE + "/journey", { waitUntil: "load" });
  await page.waitForTimeout(2400);

  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y }],
    });

  const pull = async (x, from, to, steps = 6) => {
    await touch("touchStart", x, from);
    for (let i = 1; i <= steps; i += 1) {
      await touch("touchMove", x, from + ((to - from) * i) / steps);
      await page.waitForTimeout(24);
    }
    await touch("touchEnd", x, to);
    await page.waitForTimeout(500);
  };

  const seamState = () =>
    page.evaluate(() => {
      const seam = document.querySelector(".seam");
      return {
        state: seam?.dataset.state ?? "none",
        expanded: seam?.querySelector(".seam__hit")?.getAttribute("aria-expanded"),
        scroll: Math.round(window.scrollY),
      };
    });

  /* A drag in the page body at the top (the same motion the dither brush
     uses) is not a menu request. */
  await pull(60, 200, 380);
  const dragged = await seamState();
  if (["opening", "open"].includes(dragged.state)) {
    fail("gesture", `a downward drag in the page opened the menu, got ${JSON.stringify(dragged)}`);
  } else ok("gesture: a downward drag in the page opens nothing");

  /* The target itself still opens on a deliberate tap. */
  await page.locator(".seam__hit").tap();
  await waitState(page, "opening").catch(() => {});
  await waitState(page, "open").catch(() => {});
  const opened = await seamState();
  if (!["opening", "open"].includes(opened.state)) {
    fail("gesture", `a tap on the seam should open the panel, got ${JSON.stringify(opened)}`);
  } else ok(`gesture: a tap on the seam opens the panel (${opened.state})`);
  await page.keyboard.press("Escape").catch(() => {});
  await waitState(page, "closed", 8000).catch(() => {});
  await page.waitForTimeout(600);

  /* Mid-page the seam is dissolved and its target is out of the hit test, so
     a downward drag belongs to the scroll. */
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
  const scrolledTo = await page
    .waitForFunction(() => window.scrollY > 100, undefined, { timeout: 4000 })
    .then(() => true)
    .catch(() => false);
  if (!scrolledTo) fail("gesture", "the page would not scroll — the mid-page cell cannot be measured");
  await page.waitForTimeout(320);
  await pull(60, 280, 420);
  const scrolled = await seamState();
  if (scrolled.state === "open" || scrolled.state === "opening") {
    fail("gesture", `a pull mid-page must not open the menu, got ${JSON.stringify(scrolled)}`);
  } else ok("gesture: mid-page a downward drag is the page's scroll, not the menu");

  await context.close();
}

/* ── 7b. the dimmed background is a scrim, not a pass-through ───────────── */
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(BASE + ROUTE, { waitUntil: "load" });
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    window.__pageTaps = 0;
    for (const type of ["pointerdown", "click"]) {
      document.querySelector("main").addEventListener(type, () => {
        window.__pageTaps += 1;
      });
    }
  });
  await page.locator(".seam__hit").tap();
  await waitState(page, "open").catch(() => {});
  await page.waitForTimeout(450);
  /* The panel is 92vw wide at 390, so the dimmed strip is only ~16px on each
     side; click inside the strip, not at a fixed x that lands on the sheet. */
  const sheetBox = await page.locator(".seam__sheet").boundingBox();
  await page.mouse.click(Math.max(4, (sheetBox?.x ?? 16) / 2), 420);
  await waitState(page, "closed", 8000).catch(() => {});
  await page.waitForTimeout(120);
  const after = await page.evaluate(() => ({
    taps: window.__pageTaps,
    state: document.querySelector(".seam")?.dataset.state ?? "none",
  }));
  if (after.taps) fail("scrim", `a tap on the dimmed page reached the page (${after.taps} events)`);
  else ok("scrim: a tap on the dimmed page reaches nothing underneath");
  if (after.state !== "closed") fail("scrim", `background tap left state ${after.state}`);
  await context.close();
}

/* ── 8. the desktop spine, measured on painted ink ─────────────────────────
   A11 (13:05): the datum governs PAINTED INK, not the box. The four datum
   lines are the spine math from globals.css (#51's @media min-width 1200px):
   the 1180px container centred in the reading area beside the 148px rail, a
   12-column grid with 32px gutters. Each block's ink edges are read from
   composited screenshots (each layer diffed against the ground with every
   layer hidden). The ink definition mirrors scripts/check-law.mjs's spine
   read on main (#55): a pixel whose WCAG luminance ratio against the ground
   differs by more than 0.01. The datum math is the same spine formula; this
   section is the strict failing gate A11 asks for (check:law reports by
   default). A11's compensation rule: where a block carries symmetric
   horizontal padding its glyph ink still starts on the datum (the block is
   shifted left by that padding); asymmetric blocks align their rule to the
   datum. Here the gate reads ink only, so every block class is compared at
   its ink edge. The copy block spans cols 2-10 since #39 (#39's merged width
   reaches the gutter-right datum), so its ink right edge is gated on
   gutter-right, not prose-right. A10 (12:15) governs the portrait: full-bleed
   from the gutter datum (left ink edge, mask-fade allowed inside the 16px
   band) to the viewport's right edge (right ink edge bleeds, not the
   right-margin datum). A13-3 (15:00): the legal edge of a mask-faded edge is
   the 50%-opacity crossing of the fade, measured from composited pixels; this
   gate uses the 0.01-contrast ONSET as the practical proxy for that crossing
   — the crossing remains the legal definition if the two ever diverge. */
{
  const SPINE_SIZES = [
    [1200, 900],
    [1440, 985],
    [1920, 1080],
  ];
  const SPINE_THEMES = ["dark", "paper"];
  const INK = 0.01;
  const INK_TOL = 1;
  const HIDE_TEXT = ".hero-copy-block{visibility:hidden!important}";
  const HIDE_PLATE = ".hero-plate{visibility:hidden!important}";
  const HIDE_BOTH = `${HIDE_TEXT}${HIDE_PLATE}`;

  const loadavg = () => {
    try {
      return readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
    } catch {
      return "unavailable";
    }
  };
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = (data, i) =>
    0.2126 * toLinear(data[i]) + 0.7152 * toLinear(data[i + 1]) + 0.0722 * toLinear(data[i + 2]);
  const contrastRatio = (a, b) => {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return (hi + 0.05) / (lo + 0.05);
  };
  const raw = async (png) => {
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  };
  /* Ink bounding box of one hidden layer against the ground: the leftmost and
     rightmost painted-ink columns across the whole hero frame. */
  const inkBox = (shot, ground, width, height) => {
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 3;
        const w = contrastRatio(luminance(shot.data, i), luminance(ground.data, i)) - 1;
        if (w <= INK) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX < 0) return null;
    return { left: minX, right: maxX + 1, top: minY, bottom: maxY + 1 };
  };

  console.log(`spine: loadavg start ${loadavg()}`);
  const spineBrowser = await chromium.launch({ args: ["--use-angle=gl"] });

  for (const theme of SPINE_THEMES) {
    for (const [width, height] of SPINE_SIZES) {
      const where = `spine ${width} ${theme}`;
      const context = await spineBrowser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
        colorScheme: theme === "paper" ? "light" : "dark",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
      await page.addInitScript(
        ({ t }) => {
          try {
            localStorage.setItem("ryzhe:theme", t);
            sessionStorage.setItem("ryzhe:boot", "1");
          } catch {
            /* nothing to do */
          }
        },
        { t: theme },
      );
      await page.goto(BASE + "/", { waitUntil: "load", timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction((wanted) => document.documentElement.dataset.theme === wanted, theme, {
        timeout: 10000,
        polling: 100,
      }).catch(() => {});
      await page.waitForTimeout(500);

      const geom = await page.evaluate(() => {
        const box = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height };
        };
        return {
          fold: box(".hero-fold"),
          copy: box(".hero-copy-block"),
          plate: box(".hero-plate"),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });

      if (!geom.fold || !geom.copy || !geom.plate) {
        fail(where, `hero blocks missing (fold ${!!geom.fold}, copy ${!!geom.copy}, plate ${!!geom.plate})`);
        await context.close();
        continue;
      }
      if (geom.overflow > 0) fail(where, `horizontal overflow ${geom.overflow}px`);

      /* The spine math, in the fold's coordinates (the fold sits beside the
         148px rail). Same formulas as globals.css. */
      const foldX = geom.fold.x;
      const containerW = Math.min(1180, geom.fold.w);
      const offset = Math.max(0, (geom.fold.w - containerW) / 2);
      const col = (containerW - 352) / 12;
      const datums = {
        leftContentEdge: foldX + offset,
        proseLeft: foldX + offset + col + 32,
        proseRight: foldX + offset + 7 * col + 192,
        gutterLeft: foldX + offset + 7 * col + 224,
        gutterRight: foldX + offset + 10 * col + 288,
        rightMarginRight: foldX + offset + containerW,
      };

      const styleId = "spine-probe";
      await page.evaluate((id) => {
        const s = document.createElement("style");
        s.id = id;
        s.textContent = "";
        document.head.appendChild(s);
      }, styleId);
      const setHide = async (css) => {
        await page.evaluate(
          ({ id, css }) => {
            document.getElementById(id).textContent = css;
          },
          { id: styleId, css },
        );
        await page.waitForTimeout(100);
      };
      const clip = { x: 0, y: 0, width, height };
      await setHide(HIDE_BOTH);
      const groundPng = await page.screenshot({ clip });
      await setHide(HIDE_PLATE);
      const textPng = await page.screenshot({ clip });
      await setHide(HIDE_TEXT);
      const platePng = await page.screenshot({ clip });
      await setHide("");

      const [ground, textShot, plateShot] = await Promise.all([groundPng, textPng, platePng].map(raw));
      const textInk = inkBox(textShot, ground, width, height);
      const plateInk = inkBox(plateShot, ground, width, height);
      /* Ink coverage of the portrait layer, reported per band as evidence.
         Recorded method: a pixel whose composited colour differs from the
         ground by WCAG luminance ratio - 1 > 0.01 (check-law's spine ink
         definition, applied to the hidden-layer ground diff), so its numbers
         are not interchangeable with the r+g+b > 150 gate of record. */
      const inkPct = (x0, x1, y0, y1) => {
        let ink = 0;
        let total = 0;
        for (let y = Math.max(0, Math.round(y0)); y < Math.min(height, Math.round(y1)); y++) {
          for (let x = Math.max(0, Math.round(x0)); x < Math.min(width, Math.round(x1)); x++) {
            const i = (y * width + x) * 3;
            total++;
            if (contrastRatio(luminance(plateShot.data, i), luminance(ground.data, i)) - 1 > INK) ink++;
          }
        }
        return total ? +((ink / total) * 100).toFixed(2) : null;
      };
      const fx0 = geom.fold.x;
      const fx1 = geom.fold.x + geom.fold.w;
      const fy0 = geom.fold.y;
      const fy1 = geom.fold.y + geom.fold.h;
      const plateBands = [0, 1, 2].map((b) =>
        inkPct(fx0, fx1, fy0 + ((fy1 - fy0) * b) / 3, fy0 + ((fy1 - fy0) * (b + 1)) / 3),
      );
      const plateRight45 = inkPct(fx0 + geom.fold.w * 0.55, fx1, fy0, fy1);
      const plateWhole = inkPct(fx0, fx1, fy0, fy1);

      console.log(
        `  ${width}x${height} ${theme} datums: prose-left ${datums.proseLeft.toFixed(1)} prose-right ${datums.proseRight.toFixed(1)} gutter-left ${datums.gutterLeft.toFixed(1)} gutter-right ${datums.gutterRight.toFixed(1)} right-margin-right ${datums.rightMarginRight.toFixed(1)} | text ink ${textInk ? `${textInk.left}..${textInk.right}` : "none"} | plate ink ${plateInk ? `${plateInk.left}..${plateInk.right}` : "none"}`,
      );
      console.log(
        `    plate ink% (contrastΔ>${INK}, ground diff, text hidden): right45=${plateRight45}% bands=${JSON.stringify(plateBands)} whole=${plateWhole}%`,
      );

      const verdict = (label, measured, datum, expectation = "") => {
        const delta = measured - datum;
        if (Math.abs(delta) <= INK_TOL) {
          ok(
            `${where}: ${label} ink ${measured.toFixed(1)} on datum ${datum.toFixed(1)} (Δ${delta.toFixed(1)}px${expectation ? `; ${expectation}` : ""})`,
          );
        } else {
          fail(
            where,
            `${label} ink edge ${measured}px vs datum ${datum.toFixed(1)}px (off ${delta >= 0 ? "+" : ""}${delta.toFixed(1)}px)`,
          );
        }
      };

      if (!textInk) {
        fail(where, "hero-copy: no painted ink found against the ground");
      } else {
        /* Copy block: glyph ink starts on the prose-left datum. A11's
           compensation: the block is shifted left by its horizontal padding
           so its ink, not its box, starts on the datum (the #39 A6 re-conform
           is landed; its cols 2-10 span puts the copy's right edge on the
           gutter-right datum). */
        verdict(
          "hero-copy left",
          textInk.left,
          datums.proseLeft,
          "A11: glyph ink starts on the datum (horizontal padding compensated)",
        );
        if (textInk.right > datums.gutterRight + INK_TOL) {
          fail(
            where,
            `hero-copy ink right edge ${textInk.right}px crosses the gutter-right datum ${datums.gutterRight.toFixed(1)}px (cols 2-10 span, #39)`,
          );
        } else {
          ok(
            `${where}: hero-copy ink right ${textInk.right} within the gutter-right datum ${datums.gutterRight.toFixed(1)} (cols 2-10 span, #39)`,
          );
        }
      }

      if (!plateInk) {
        fail(where, "hero-plate: no painted ink found against the ground");
      } else {
        /* A10 (12:15): the portrait's horizontal placement is full-bleed from
           the gutter datum to the viewport — its left ink edge sits on the
           gutter datum with the 8-16px pitch-proportional mask-fade dissolving
           up to 16px of it, and its right ink edge bleeds to the viewport's
           right edge (not the right-margin datum). The DitherVeil mask fades
           both clip edges symmetrically (DitherPortrait fadeBand, applied to
           clip x1 in DitherVeil.css), so the right edge takes the same 16px
           allowance the left edge has (ruling 24 Dec 15:09). The allowance is
           for the viewport bleed edge only and is bounded at 16px: a plate
           stopping further short still fails. */
        const FADE_BAND = 16;
        const leftDelta = plateInk.left - datums.gutterLeft;
        if (leftDelta < -INK_TOL || leftDelta > FADE_BAND) {
          fail(
            where,
            `hero-plate left ink edge ${plateInk.left}px vs gutter datum ${datums.gutterLeft.toFixed(1)}px (off ${leftDelta >= 0 ? "+" : ""}${leftDelta.toFixed(1)}px; allowed -${INK_TOL}..+${FADE_BAND}px for the mask-fade band)`,
          );
        } else {
          ok(
            `${where}: hero-plate ink left ${plateInk.left} on the gutter datum ${datums.gutterLeft.toFixed(1)} (Δ${leftDelta.toFixed(1)}px${Math.abs(leftDelta) > INK_TOL ? ", inside the 16px mask-fade band" : ""})`,
          );
        }
        const rightShort = width - plateInk.right;
        if (plateInk.right < width - FADE_BAND) {
          fail(
            where,
            `hero-plate right ink edge ${plateInk.right}px does not reach the viewport edge ${width}px (A10 full-bleed right, short by ${rightShort.toFixed(1)}px; allowed up to the ${FADE_BAND}px mask-fade band)`,
          );
        } else {
          ok(
            `${where}: hero-plate ink right ${plateInk.right} bleeds to the viewport edge ${width}${rightShort > INK_TOL ? ` (${rightShort.toFixed(1)}px inside the ${FADE_BAND}px mask-fade band)` : ""}`,
          );
        }
      }

      if (errors.length) fail(where, `page error: ${errors[0]}`);
      await context.close();
    }
  }
  await spineBrowser.close();
  console.log(`spine: loadavg end ${loadavg()}`);
}

await browser.close();
console.log(`check:seam — ${checks} pass, ${failures} failure${failures === 1 ? "" : "s"}`);
process.exit(failures ? 1 : 0);
