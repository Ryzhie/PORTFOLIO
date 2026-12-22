#!/usr/bin/env node
/**
 * Cursor sweep.
 *
 * The pointer has to say the same thing on this site as it does anywhere else,
 * and the site replaces it: the shell's reticle owns the reading ground, so
 * "this is a control" is something the reticle has to say (lock its brackets
 * on the element) or something the stylesheet has to say (`cursor: pointer`,
 * which is what a visitor sees before the reticle arms — the home hero — and
 * whenever JavaScript is not there).
 *
 * For every control on every route, at both a desktop and a phone width, this
 * walks to a point the pointer can actually reach on the element with
 * `elementFromPoint` and asks what that point answers:
 *
 *   · a link, button, summary, switch, tab, chip or `label[for]`
 *       → reticle lock on desktop, `cursor: pointer` everywhere
 *   · a text field            → `text`
 *   · a disabled control      → `not-allowed`
 *   · a drag surface          → `grab` at rest, `grabbing` held down
 *   · a one-axis slider       → `ew-resize`
 *
 * The lock selector is read out of `src/components/shell/cursor-targets.ts`,
 * so the number below is the selector the site ships, not a copy of it.
 *
 * Run it against a production build:
 *
 *   npm run build && npm start -- -p 3141
 *   BASE=http://127.0.0.1:3141 npm run check:cursor
 *
 * `next dev` does not hydrate on the build machine, so this judges a real
 * `next start` and nothing else.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE || "http://127.0.0.1:3141";
const ROUTES = (
  process.env.ROUTES ||
  "/,/projects,/projects/strata,/explorations,/library,/links,/writing,/writing/what-the-timer-measures,/hobbies,/profile,/about,/gate"
).split(",");

const targetSource = (() => {
  try {
    return readFileSync(join(root, "src/components/shell/cursor-targets.ts"), "utf8");
  } catch {
    return null;
  }
})();
const LOCK_SELECTOR = (() => {
  const block = targetSource?.match(/CURSOR_TARGETS\s*=\s*\[([\s\S]*?)\]\.join/);
  if (!block) return "[data-cursor-target]";
  return [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).join(", ");
})();

const CONTROLS =
  "a[href]:not(.sr-only), button, [role='button'], [role='switch'], [role='tab'], [role='slider'], summary, select, label[for], input:not([type=hidden])";
const DRAGS = "[data-cursor], input[type='range']";
const FIELD = "INPUT, TEXTAREA, SELECT, [contenteditable]";

const probe = ({ lockSelector, controls, drags, field }) => {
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

  const reach = (rect) => {
    for (const [fx, fy] of offsets) {
      const x = Math.round(rect.left + rect.width * fx);
      const y = Math.round(rect.top + rect.height * fy);
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const node = document.elementFromPoint(x, y);
      if (!node) continue;
      return { node, x, y };
    }
    return null;
  };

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
    rows.push({
      el,
      point,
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
      lock: reticle && !!el.closest(lockSelector),
      cursor: null,
    });
  }

  // The shell writes `cursor: none !important` over the document once its
  // bracket is on screen. Disable that one sheet to read the stylesheet's own
  // vocabulary underneath it — the cursor a visitor gets in every frame the
  // reticle is not there.
  const injected = [...document.head.querySelectorAll("style")].find((s) =>
    s.textContent.includes("cursor: none !important")
  );
  if (injected) injected.disabled = true;
  for (const row of rows) {
    const node = document.elementFromPoint(row.point.x, row.point.y);
    row.cursor = node ? getComputedStyle(node).cursor : "none";
  }
  if (injected) injected.disabled = false;

  return {
    reticle,
    rows: rows.map(({ tag, label, kind, lock, cursor }) => ({ tag, label, kind, lock, cursor })),
  };
};

const answered = (row) => {
  if (row.kind === "drag") return row.cursor === "grab" || row.cursor === "ew-resize";
  if (row.kind === "field") return row.lock || row.cursor === "text";
  if (row.kind === "disabled") return row.cursor === "not-allowed";
  return row.lock || row.cursor === "pointer";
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

  for (const route of ROUTES) {
    try {
      await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
    } catch (error) {
      failures += 1;
      console.log(`FAIL ${route} ${label}: did not load (${String(error).slice(0, 60)})`);
      continue;
    }
    await page.waitForTimeout(350);
    const { rows } = await page.evaluate(probe, {
      lockSelector: LOCK_SELECTOR,
      controls: CONTROLS,
      drags: DRAGS,
      field: FIELD,
    });
    controls += rows.length;
    ok += rows.filter(answered).length;
    for (const row of rows) {
      if (answered(row)) continue;
      failures += 1;
      console.log(`FAIL ${route} ${label}: ${row.tag} "${row.label}" (${row.kind}) — cursor ${row.cursor}, reticle ${row.lock ? "locks" : "does not lock"}`);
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

  results.push({ label, controls, ok });
  await page.close();
}

await browser.close();
for (const r of results) console.log(`${r.label}: ${r.ok}/${r.controls} controls answer`);
console.log(`${ROUTES.length} routes × 2 widths, ${failures} failure${failures === 1 ? "" : "s"}`);
process.exit(failures ? 1 : 0);
