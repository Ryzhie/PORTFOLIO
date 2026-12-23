#!/usr/bin/env node
/**
 * Mobile regression sweep.
 *
 * A phone is the width the site is most likely to be read at and the width a
 * desktop browser cannot show you, so these are the failures that only ever
 * appear after they ship. Run it against a production build:
 *
 *   npm run build && npm start -- -p 3141
 *   BASE=http://127.0.0.1:3141 npm run check:mobile
 *
 * It fails, with a line per failure, on:
 *   · any horizontal scroll, measured to the pixel (WCAG 1.4.10 reflow)
 *   · a text field under 16px on a coarse pointer (the iOS focus zoom)
 *   · a control under 24x24 (the a11y floor) — `.tap` slop counts
 *   · a root that cannot paint the rubber band (no background on `html`)
 *   · a missing `viewport-fit=cover`, which zeroes every safe-area inset
 *   · a phone with no menu key in the corner, or a key under 44x44, not
 *     reachable at nine points across its painted box, without its name,
 *     `aria-expanded` or `aria-controls`, or without the `env()` safe-area
 *     insets in the rule that places it
 *   · a bar across the top of a phone (there is none: the key is the whole
 *     navigation) or a key still drawn at 1200px and above, where the spine
 *     rail is the navigation
 *
 * `next dev` does not hydrate on the build machine, so this judges a real
 * `next start` and nothing else.
 */
import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:3141";
const ROUTES = (
  process.env.ROUTES ||
  "/,/projects,/projects/krypt-on,/explorations,/gallery,/gallery/writing/what-the-timer-measures,/journey,/socials,/about,/gate"
).split(",");
const WIDTHS = [
  [320, 780],
  [360, 780],
  [375, 667],
  [390, 844],
  [414, 896],
  [430, 932],
  [640, 360],
];

const probe = () => {
  const de = document.documentElement;
  const vw = de.clientWidth;
  const failures = [];

  const overflow = de.scrollWidth - vw;
  if (overflow > 0) {
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.right <= vw + 1 && r.left >= -1) continue;
      let p = el.parentElement;
      let clipped = false;
      while (p) {
        if (/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX)) {
          clipped = true;
          break;
        }
        p = p.parentElement;
      }
      if (!clipped) offenders.push(el.tagName.toLowerCase() + "." + String(el.className).slice(0, 40));
    }
    failures.push(`horizontal overflow ${overflow}px${offenders.length ? " from " + offenders.slice(0, 3).join(", ") : ""}`);
  }

  for (const el of document.querySelectorAll("input, textarea, select")) {
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size > 0 && size < 16) failures.push(`${el.tagName.toLowerCase()}#${el.id || el.type} font-size ${size}px (<16 zooms iOS)`);
  }

  const tapSel = "a[href], button, [role='button'], [role='switch'], input, select, textarea, summary";
  for (const el of document.querySelectorAll(tapSel)) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // `.sr-only` links are 1px until focused, by design
    if (el.className.includes("sr-only")) continue;
    if (cs.display === "inline" && el.tagName === "A" && el.closest("p, li, figcaption")) continue;
    const after = getComputedStyle(el, "::after");
    let w = r.width;
    let h = r.height;
    if (after && after.content !== "none" && after.position === "absolute") {
      const ah = parseFloat(after.height);
      const al = parseFloat(after.left);
      const ar = parseFloat(after.right);
      if (!Number.isNaN(ah)) h = Math.max(h, ah);
      if (!Number.isNaN(al) && !Number.isNaN(ar)) w = w - al - ar;
    }
    if (w < 23.5 || h < 23.5) {
      const label = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24);
      failures.push(`target ${w.toFixed(0)}x${h.toFixed(0)} on ${el.tagName.toLowerCase()} "${label}"`);
    }
  }

  if (getComputedStyle(de).backgroundColor === "rgba(0, 0, 0, 0)") failures.push("html has no background: the rubber band shows through");
  const meta = document.querySelector("meta[name=viewport]")?.getAttribute("content") ?? "";
  if (!meta.includes("viewport-fit=cover")) failures.push("viewport meta has no viewport-fit=cover: safe-area insets resolve to 0");

  return failures;
};

/* ── the phone's whole navigation: one key in a corner ────────────────────
   A phone ships no top bar. What replaces it is measured here the way a thumb
   meets it: the painted box, the hit area at nine points across that box
   (whatever the key's own pseudo-elements paint is part of it), the wiring,
   the corner's `env()` insets, and the absence of any strip across the top.

   `env(safe-area-inset-*)` resolves to 0 in every emulated context, so the
   inset is asserted where it is declared: the served rule that places the key
   must carry it. Clearing a real notch is the matrix's device-only row. */
const menuProbe = () => {
  const failures = [];
  const key = document.querySelector("button.menu-key");
  if (!key) return ["no menu key: on a phone the key in the corner is the navigation"];

  const cs = getComputedStyle(key);
  const r = key.getBoundingClientRect();
  if (cs.display === "none" || cs.visibility === "hidden") failures.push("menu key is not painted");
  if (r.width < 44 || r.height < 44)
    failures.push(`menu key is ${r.width.toFixed(0)}x${r.height.toFixed(0)}, under the 44x44 thumb floor`);
  if (Math.abs(r.width - 52) > 1 || Math.abs(r.height - 52) > 1)
    failures.push(`menu key is ${r.width.toFixed(0)}x${r.height.toFixed(0)}, not the 52px key the spec names`);
  if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight)
    failures.push("menu key is off the viewport");
  if (r.top < 16 || innerWidth - r.right < 16)
    failures.push(`menu key sits ${r.top.toFixed(0)}px from the top and ${(innerWidth - r.right).toFixed(0)}px from the edge`);

  for (const fx of [0.06, 0.5, 0.94]) {
    for (const fy of [0.06, 0.5, 0.94]) {
      const node = document.elementFromPoint(
        Math.round(r.left + r.width * fx),
        Math.round(r.top + r.height * fy)
      );
      if (!node || !(node === key || key.contains(node))) {
        failures.push(`menu key is not the hit target at ${Math.round(fx * 100)}%/${Math.round(fy * 100)}% of its box`);
      }
    }
  }

  const name = key.getAttribute("aria-label");
  if (!name || !/menu/i.test(name)) failures.push(`menu key has no menu name (aria-label "${name}")`);
  if (key.getAttribute("aria-expanded") !== "false")
    failures.push(`menu key starts aria-expanded=${key.getAttribute("aria-expanded")}, not false`);
  const controls = key.getAttribute("aria-controls");
  if (!controls || !document.getElementById(controls))
    failures.push(`menu key aria-controls "${controls}" names no element`);

  const decls = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (rule.selectorText && /\.menu-key\b/.test(rule.selectorText)) decls.push(rule.cssText);
    }
  }
  const corner = decls.join("\n");
  if (!/safe-area-inset-top/.test(corner)) failures.push("menu key corner declares no env(safe-area-inset-top)");
  if (!/safe-area-inset-(right|left|inline)/.test(corner))
    failures.push("menu key corner declares no horizontal env() inset");

  // A bar across the top is a fixed or sticky strip: wider than half the
  // screen, short enough to be a strip, and at the top of it.
  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    if (s.position !== "fixed" && s.position !== "sticky") continue;
    if (s.visibility === "hidden" || s.display === "none") continue;
    const b = el.getBoundingClientRect();
    if (b.width < innerWidth * 0.6 || b.height < 24 || b.height > innerHeight * 0.4 || b.top > 100) continue;
    failures.push(
      `a bar across the top: ${el.tagName.toLowerCase()}.${String(el.className).slice(0, 24)} ${b.width.toFixed(0)}x${b.height.toFixed(0)}`
    );
  }

  return failures;
};

/* The other half of the same rule: at 1200px the rail is the navigation and
   there is no key to draw. */
const railProbe = () => {
  const failures = [];
  const key = document.querySelector("button.menu-key");
  if (key) {
    const cs = getComputedStyle(key);
    const r = key.getBoundingClientRect();
    if (cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0)
      failures.push("menu key is still drawn at >=1200px, where the rail is the navigation");
  }
  const rail = document.querySelector(".rail");
  if (!rail || getComputedStyle(rail).visibility === "hidden" || rail.getBoundingClientRect().width === 0)
    failures.push("neither the rail nor the key navigates this width");
  return failures;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
let checked = 0;
let menuCells = 0;
let failed = 0;

for (const width of WIDTHS) {
  await page.setViewportSize({ width: width[0], height: width[1] });
  for (const route of ROUTES) {
    for (const theme of ["dark", "paper"]) {
      await page.evaluate((t) => localStorage.setItem("ryzhe:theme", t), theme).catch(() => {});
      try {
        await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      } catch (error) {
        failed += 1;
        console.log(`FAIL ${route} ${width[0]} ${theme}: did not load (${String(error).slice(0, 60)})`);
        continue;
      }
      await page.waitForTimeout(500);
      checked += 1;
      const failures = await page.evaluate(probe);
      for (const f of failures) {
        failed += 1;
        console.log(`FAIL ${route} ${width[0]}x${width[1]} ${theme}: ${f}`);
      }
    }
  }
}

/* ── the key itself, width by width ──────────────────────────────────────
   The shell is the same object on every route, so the key is measured once
   per width and theme rather than once per route cell: the page has to be at
   rest (the boot staging holds the key at `visibility: hidden` for the first
   two seconds of a first visit) for its painted box to mean anything. */
for (const width of WIDTHS) {
  await page.setViewportSize({ width: width[0], height: width[1] });
  for (const theme of ["dark", "paper"]) {
    await page.evaluate((t) => localStorage.setItem("ryzhe:theme", t), theme).catch(() => {});
    try {
      await page.goto(BASE + "/", { waitUntil: "load", timeout: 45000 });
    } catch (error) {
      failed += 1;
      console.log(`FAIL / ${width[0]}x${width[1]} ${theme}: did not load (${String(error).slice(0, 60)})`);
      continue;
    }
    await page
      .waitForFunction(() => !document.documentElement.dataset.intro, { timeout: 4000 })
      .catch(() => {});
    menuCells += 1;
    for (const f of await page.evaluate(menuProbe)) {
      failed += 1;
      console.log(`FAIL menu key ${width[0]}x${width[1]} ${theme}: ${f}`);
    }
  }
}

/* 1200 is where the rail takes over; one pixel under it the key is still the
   navigation. Both sides of the seam, in one run. */
for (const width of [1199, 1200, 1280]) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(BASE + "/", { waitUntil: "load", timeout: 45000 });
  await page.waitForFunction(() => !document.documentElement.dataset.intro, { timeout: 4000 }).catch(() => {});
  menuCells += 1;
  const failures = width < 1200 ? await page.evaluate(menuProbe) : await page.evaluate(railProbe);
  for (const f of failures) {
    failed += 1;
    console.log(`FAIL menu key ${width}x900: ${f}`);
  }
}

await browser.close();
console.log(`${checked} cells, ${menuCells} menu cells, ${failed} failure${failed === 1 ? "" : "s"}`);
process.exit(failed ? 1 : 0);
