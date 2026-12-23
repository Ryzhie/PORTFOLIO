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
 * The width list is Rishi's device classes (docs/DEVICE-TEST-MATRIX): the
 * small phones 320/360/375, the standard and tall phones 390/393/414/430,
 * the landscape outlier 640×360, and the tablets 768×1024, 820×1180,
 * 1180×820 — the last sitting just under the 1200px rail breakpoint, so the
 * drawer→spine transition is exercised every run.
 *
 * It fails, with a line per failure, on:
 *   · any horizontal scroll, measured to the pixel (WCAG 1.4.10 reflow)
 *   · a text field under 16px on a coarse pointer (the iOS focus zoom)
 *   · a control under 24x24 (the a11y floor) — `.tap` slop counts
 *   · a root that cannot paint the rubber band (no background on `html`)
 *   · a missing `viewport-fit=cover`, which zeroes every safe-area inset
 *   · a top seam that is not the seam: no published geometry class, a hit
 *     target that is not 176x56 centred on it, or a chrome bar reappearing
 *     across the top of the page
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
  [393, 852],
  [414, 896],
  [430, 932],
  [640, 360],
  [768, 1024],
  [820, 1180],
  [1180, 820],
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
    /* A closed overlay is not a target: the seam keeps its sheet mounted and
       inert while shut, so its links are measured only when it can be read. */
    if (el.closest("[inert], [aria-hidden='true']")) continue;
    if (typeof el.checkVisibility === "function" && !el.checkVisibility({ opacityProperty: true })) continue;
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

  /* The top seam is the navigation on a phone: it must be classified, and it
     must be reachable without hunting. */
  const seam = document.querySelector(".seam");
  if (!seam) failures.push("no .seam: the phone has no navigation");
  if (seam) {
    const cls = seam.getAttribute("data-seam");
    if (!["island", "notch", "android", "browser", "desktop"].includes(cls)) {
      failures.push(`seam publishes no geometry class (data-seam=${cls})`);
    }
    const hit = seam.querySelector(".seam__hit");
    if (!hit) failures.push("the seam has no hit target");
    else {
      const box = hit.getBoundingClientRect();
      if (Math.round(box.width) !== 176 || Math.round(box.height) !== 56) {
        failures.push(`seam hit target ${box.width.toFixed(0)}x${box.height.toFixed(0)}, expected 176x56`);
      }
      if (Math.abs(box.left + box.width / 2 - vw / 2) > 1) {
        failures.push(`seam hit target is not centred (${(box.left + box.width / 2).toFixed(1)} vs ${vw / 2})`);
      }
    }
    /* No top bar came back. A bar is a *band* of chrome — at least 24px tall,
       no taller than 96 — pinned across the top and carrying paint or content.
       The seam itself is not a bar, and the crown scrim is allowed because it
       carries nothing and takes no pointer. */
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") continue;
      if (el.classList.contains("seam__hit")) continue;
      const r = el.getBoundingClientRect();
      if (r.top > 8 || r.width <= vw / 2 || r.height < 24 || r.height > 96) continue;
      if (el.dataset.seamScrim === "true" && cs.pointerEvents === "none") continue;
      failures.push(`a fixed strip ${r.height.toFixed(0)}px tall sits across the top (.${String(el.className).slice(0, 32)})`);
    }
  }

  if (getComputedStyle(de).backgroundColor === "rgba(0, 0, 0, 0)") failures.push("html has no background: the rubber band shows through");
  const meta = document.querySelector("meta[name=viewport]")?.getAttribute("content") ?? "";
  if (!meta.includes("viewport-fit=cover")) failures.push("viewport meta has no viewport-fit=cover: safe-area insets resolve to 0");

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

await browser.close();
console.log(`${checked - failed >= 0 ? "" : ""}${checked} cells, ${failed} failure${failed === 1 ? "" : "s"}`);
process.exit(failed ? 1 : 0);
