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
  "/,/projects,/projects/krypt-on,/explorations,/gallery,/gallery/writing/what-the-timer-measures,/journey,/socials,/about,/gate"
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

// ── pointer legibility on tonal surfaces ─────────────────────────────────────
//
// Every control answering "pointer" is worth nothing if the pointer itself
// cannot be seen. The two surfaces that defeated it are the three.js desk
// canvas (dark, mid-tone, animating under the pointer) and a certificate scan
// (pale paper in a dark page). On each we put the real pointer down, freeze the
// scene, capture the pixels with the reticle and without it, and measure the
// drawn cursor's contrast against whatever it sits on. Under 3:1 is the defect
// — a pointer that lands unseen is the same as no pointer at all.
const legible = async (context, surface, theme) => {
  const page = await context.newPage();
  await page.goto(BASE + surface.route, { waitUntil: "load", timeout: 45000 });
  await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  await page.evaluate(surface.prepare);
  await page.waitForTimeout(1400);
  const points = await page.evaluate(surface.points);
  let worst = Infinity;
  let measured = 0;
  for (const point of points) {
    await page.mouse.move(point.x, point.y);
    await page.waitForTimeout(600);
    await page
      .waitForFunction(
        ({ x, y }) => {
          const d = document.querySelector(".target-cursor .target-cursor__dot");
          if (!d) return false;
          const r = d.getBoundingClientRect();
          return Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y) < 8;
        },
        point,
        { timeout: 5000 }
      )
      .catch(() => {});
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      window.__raf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 0;
    });
    await page.evaluate(() => {
      const r = document.querySelector(".target-cursor");
      if (r) r.style.opacity = "1";
    });
    await page.waitForTimeout(80);
    const clip = { x: point.x - 30, y: point.y - 30, width: 60, height: 60 };
    const withBuf = (await page.screenshot({ clip })).toString("base64");
    await page.evaluate(() => {
      const r = document.querySelector(".target-cursor");
      if (r) r.style.display = "none";
    });
    await page.waitForTimeout(60);
    const withoutBuf = (await page.screenshot({ clip })).toString("base64");
    await page.evaluate(() => {
      const r = document.querySelector(".target-cursor");
      if (r) r.style.display = "";
      window.requestAnimationFrame = window.__raf;
    });
    const res = await page.evaluate(
      async ({ a, b, cx, cy }) => {
        const load = (src) =>
          new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = "data:image/png;base64," + src;
          });
        const [ia, ib] = await Promise.all([load(a), load(b)]);
        const draw = (img) => {
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        const pa = draw(ia);
        const pb = draw(ib);
        const lum = (r, g, b) => {
          const ch = (v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
        };
        const ratio = (x, y) =>
          (Math.max(lum(...x), lum(...y)) + 0.05) / (Math.min(lum(...x), lum(...y)) + 0.05);
        let best = 0;
        let changed = 0;
        for (let y = 0; y < ia.height; y++) {
          for (let x = 0; x < ia.width; x++) {
            if ((x - cx) ** 2 + (y - cy) ** 2 > 26 ** 2) continue;
            const i = (y * ia.width + x) * 4;
            const ca = [pa[i], pa[i + 1], pa[i + 2]];
            const cb = [pb[i], pb[i + 1], pb[i + 2]];
            if (Math.abs(ca[0] - cb[0]) + Math.abs(ca[1] - cb[1]) + Math.abs(ca[2] - cb[2]) <= 18)
              continue;
            changed += 1;
            best = Math.max(best, ratio(ca, cb));
          }
        }
        return { best, changed };
      },
      { a: withBuf, b: withoutBuf, cx: 30, cy: 30 }
    );
    if (res.changed === 0) {
      failures += 1;
      console.log(`FAIL ${surface.name} ${theme}: no pointer at (${point.x},${point.y}) — the cursor left no mark`);
      continue;
    }
    measured += 1;
    worst = Math.min(worst, res.best);
    if (res.best < 3) {
      failures += 1;
      console.log(
        `FAIL ${surface.name} ${theme}: pointer contrast ${res.best.toFixed(2)}:1 at (${point.x},${point.y}) — under 3:1`
      );
    }
  }
  await page.close();
  return { worst: measured ? worst : 0, measured };
};

const legibleContext = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});

const SURFACES = [
  {
    name: "/explorations desk canvas",
    route: "/explorations",
    prepare: () => {
      const desk = document.querySelector('[aria-labelledby="desk-heading"]');
      if (desk) window.scrollTo(0, desk.getBoundingClientRect().top + window.scrollY + 40);
    },
    points: () => {
      const canvas = document.querySelector('[aria-labelledby="desk-heading"] canvas');
      if (!canvas) return [];
      const box = canvas.getBoundingClientRect();
      const out = [];
      for (const fx of [0.25, 0.5, 0.72]) {
        for (const fy of [0.4, 0.62]) {
          out.push({ x: Math.round(box.x + box.width * fx), y: Math.round(box.y + box.height * fy) });
        }
      }
      return out.filter((p) => p.x > 40 && p.y > 40 && p.y < 860);
    },
  },
  {
    name: "/journey certificate scan",
    route: "/journey",
    prepare: () => {
      // the compressed band keeps the scans behind a native expander; open it
      // and put the plates themselves in the sample window — the heading is
      // not enough any more, the index sits between it and the scans. On
      // trees older than the compression this falls back to the heading.
      const d = document.querySelector("details.cert-expander");
      if (d && !d.open) d.open = true;
      const target = d ?? document.getElementById("certificates-heading");
      if (target) target.scrollIntoView({ block: "start" });
    },
    points: () => {
      const img = document.querySelector(".shelf-button img");
      if (!img) return [];
      const box = img.getBoundingClientRect();
      return [
        { x: Math.round(box.x + box.width * 0.4), y: Math.round(box.y + box.height * 0.35) },
        { x: Math.round(box.x + box.width * 0.6), y: Math.round(box.y + box.height * 0.62) },
      ].filter((p) => p.x > 40 && p.y > 40 && p.y < 860);
    },
  },
];

for (const surface of SURFACES) {
  for (const theme of ["dark", "paper"]) {
    const { worst, measured } = await legible(legibleContext, surface, theme);
    console.log(
      `${surface.name} ${theme}: pointer ${measured ? worst.toFixed(2) + ":1 worst" : "not measured"} (${measured} points)`
    );
  }
}
await legibleContext.close();

await browser.close();
for (const r of results) console.log(`${r.label}: ${r.ok}/${r.controls} controls answer`);
console.log(`${ROUTES.length} routes × 2 widths, ${failures} failure${failures === 1 ? "" : "s"}`);
process.exit(failures ? 1 : 0);
