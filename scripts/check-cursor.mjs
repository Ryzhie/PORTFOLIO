#!/usr/bin/env node
/**
 * Cursor sweep — native pointer policy.
 *
 * The system pointer is the only pointer on the reading ground. There is no
 * custom reticle: nothing hides the system cursor document-wide, nothing
 * locks brackets onto controls, and "this is a control" is said by the
 * stylesheet's own cursor vocabulary (`globals.css`).
 *
 * For every control on every route, at both a desktop and a phone width, this
 * walks to a point the pointer can actually reach on the element with
 * `elementFromPoint` and asks what that point answers:
 *
 *   · a link, button, summary, switch, tab, chip or `label[for]`
 *       → `cursor: pointer`
 *   · a text field            → `text`
 *   · a disabled control      → `not-allowed`
 *   · a drag surface          → `grab` at rest, `grabbing` held down
 *   · a one-axis slider       → `ew-resize`
 *
 * It also asserts the native policy itself on every route: no `.target-cursor`
 * reticle mounts, no injected stylesheet writes `cursor: none`, and the root
 * element never reads back `cursor: none` under the pointer.
 *
 * The pointer inside the desk canvas may set a canvas-local cursor (pointer,
 * grab, grabbing, or none where the canvas paints its own pick feedback);
 * that is scoped to the canvas element and never replaces the system pointer
 * anywhere else on the page.
 *
 * Run it against a production build:
 *
 *   npm run build && npm start -- -p 3141
 *   BASE=http://127.0.0.1:3141 npm run check:cursor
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

const CONTROLS =
  "a[href]:not(.sr-only), button, [role='button'], [role='switch'], [role='tab'], [role='slider'], summary, select, label[for], input:not([type=hidden])";
const DRAGS = "[data-cursor], input[type='range']";
const FIELD = "INPUT, TEXTAREA, SELECT, [contenteditable]";

const probe = ({ controls, drags, field }) => {
  const rows = [];
  const offsets = [
    [0.5, 0.5],
    [0.25, 0.5],
    [0.75, 0.5],
    [0.5, 0.25],
    [0.5, 0.75],
    [0.25, 0.25],
    [0.75, 0.75],
  ];
  const reticle = !!document.querySelector(".target-cursor");
  const injectedNone = [...document.querySelectorAll("style")].some((s) =>
    s.textContent.includes("cursor: none")
  );
  const rootCursor = getComputedStyle(document.documentElement).cursor;
  const bodyCursor = getComputedStyle(document.body).cursor;

  const collect = (selector) => {
    const found = [];
    for (const el of document.querySelectorAll(selector)) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      let point = null;
      for (const [fx, fy] of offsets) {
        const x = Math.round(rect.left + rect.width * fx);
        const y = Math.round(rect.top + rect.height * fy);
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const node = document.elementFromPoint(x, y);
        if (!node || !(node === el || el.contains(node))) continue;
        point = { x, y };
        break;
      }
      // A control nothing can reach (the sticker's card, mostly clipped under
      // its own face) is a visual, not a control: it is counted out, not failed.
      if (!point) continue;
      found.push({ el, rect, point });
    }
    return found;
  };

  for (const { el, point } of collect(controls)) {
    const node = document.elementFromPoint(point.x, point.y);
    rows.push({
      tag: el.tagName.toLowerCase(),
      label: (el.getAttribute("aria-label") || el.textContent || "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 32),
      kind: el.matches(drags) || el.matches("[role='slider']")
        ? "drag"
        : el.matches(field)
          ? "field"
          : el.matches(":disabled, [aria-disabled='true']")
            ? "disabled"
            : "action",
      cursor: node ? getComputedStyle(node).cursor : "none",
    });
  }

  return { reticle, injectedNone, rootCursor, bodyCursor, rows };
};

const answered = (row) => {
  if (row.kind === "drag") return row.cursor === "grab" || row.cursor === "ew-resize";
  if (row.kind === "field") return row.cursor === "text";
  if (row.kind === "disabled") return row.cursor === "not-allowed";
  return row.cursor === "pointer";
};

/** Hold a real pointer down on a drag surface and read what it says under it. */
const holdCursor = async (page, point) => {
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.waitForTimeout(80);
  const cursor = await page.evaluate(({ x, y }) => {
    const node = document.elementFromPoint(x, y);
    return node ? getComputedStyle(node).cursor : "none";
  }, point);
  await page.mouse.up();
  return cursor;
};

const browser = await chromium.launch();
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const phone = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });

const results = [];
let failures = 0;

for (const [label, ctx] of [
  ["1440", desktop],
  ["360", phone],
]) {
  const page = await ctx.newPage();
  let controls = 0;
  let ok = 0;
  let reticles = 0;
  let hiddenRoots = 0;

  for (const route of ROUTES) {
    try {
      await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
    } catch (error) {
      failures += 1;
      console.log(`FAIL ${route} ${label}: did not load (${String(error).slice(0, 60)})`);
      continue;
    }
    await page.waitForTimeout(350);
    const { reticle, injectedNone, rootCursor, bodyCursor, rows } = await page.evaluate(probe, {
      controls: CONTROLS,
      drags: DRAGS,
      field: FIELD,
    });
    if (reticle) {
      reticles += 1;
      failures += 1;
      console.log(`FAIL ${route} ${label}: a .target-cursor reticle mounted`);
    }
    if (injectedNone || rootCursor === "none" || bodyCursor === "none") {
      hiddenRoots += 1;
      failures += 1;
      console.log(
        `FAIL ${route} ${label}: system pointer hidden at the document root (html ${rootCursor}, body ${bodyCursor}${injectedNone ? ", injected cursor:none sheet" : ""})`
      );
    }
    controls += rows.length;
    ok += rows.filter(answered).length;
    for (const row of rows) {
      if (answered(row)) continue;
      failures += 1;
      console.log(`FAIL ${route} ${label}: ${row.tag} "${row.label}" (${row.kind}) — cursor ${row.cursor}`);
    }
  }

  // Drag surfaces are only meaningful at a fine pointer; a phone has none.
  let drags = 0;
  if (label === "1440") {
    for (const route of ROUTES) {
      await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(300);
      const surfaces = await page.evaluate(({ drags: selector }) => {
        const out = [];
        for (const el of document.querySelectorAll(selector)) {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          if (r.width < 8 || r.height < 8) continue;
          const x = Math.round(r.left + r.width / 2);
          const y = Math.round(r.top + r.height / 2);
          if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
          const node = document.elementFromPoint(x, y);
          if (!node || !(node === el || el.contains(node))) continue;
          out.push({ x, y, rest: getComputedStyle(node).cursor, tag: el.tagName.toLowerCase() });
        }
        return out;
      }, { drags: DRAGS });
      for (const surface of surfaces) {
        drags += 1;
        const wantRest = surface.rest === "ew-resize" ? "ew-resize" : "grab";
        if (surface.rest !== wantRest) {
          failures += 1;
          console.log(`FAIL ${route} 1440: ${surface.tag} drag surface rests as ${surface.rest}, not ${wantRest}`);
        }
        if (wantRest === "grab") {
          const held = await holdCursor(page, surface);
          if (held !== "grabbing") {
            failures += 1;
            console.log(`FAIL ${route} 1440: ${surface.tag} drag surface holds as ${held}, not grabbing`);
          }
        }
        break; // one surface per route is enough; state changes under the rest
      }
    }
  }

  results.push({ label, controls, ok, reticles, hiddenRoots, drags });
  await page.close();
}

await browser.close();
for (const r of results) {
  console.log(
    `${r.label}: ${r.ok}/${r.controls} controls answer · ${r.reticles} reticles · ${r.hiddenRoots} hidden roots · ${r.drags} drag surfaces`
  );
}
console.log(`${ROUTES.length} routes × 2 widths, ${failures} failure${failures === 1 ? "" : "s"}`);
process.exit(failures ? 1 : 0);
