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
 *   3. Hide all text with *{color:transparent!important;text-shadow:none!important},
 *      capture viewport screenshots at scroll stops (800 px), decode them on a
 *      canvas, and sample an 18-point grid (6×3) inside each run's rect.
 *   4. Score a run by its MINIMUM WCAG 2.1 ratio — ink vs. the worst pixel
 *      behind it. Below 4.5:1 fails; below 3:1 is counted separately.
 *   5. Reading-bearing non-text marks (.hw-tick, .hw-needle,
 *      [data-contrast-nontext]) are measured against the background 2 px
 *      outside their rect, gated at 3:1 (the ticks rule).
 *
 * The gate exits 1 if any text run is below 4.5:1 or any non-text probe below
 * 3:1. A number that was not measured is never reported as a pass.
 *
 * Usage
 *   npm run check:contrast-pixels
 *   BASE=http://127.0.0.1:3141 npm run check:contrast-pixels
 *   QUICK=1 npm run check:contrast-pixels        # / × 1440 × both themes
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
 *   STOP_MS   ms to wait after each scroll stop. Default 1200
 */

import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const env = (name, fallback) => process.env[name] ?? fallback;

const QUICK = env("QUICK", "") === "1";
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
const STOP_STEP = 800;

const TEXT_BAR = 4.5;
const TEXT_RED = 3;
const NON_TEXT_BAR = 3;
const NON_TEXT_SELECTOR = ".hw-tick, .hw-needle, [data-contrast-nontext]";

if (OUT) mkdirSync(resolve(OUT), { recursive: true });

const browser = await chromium.launch();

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

      /* painted text runs + non-text probes, in document coordinates */
      const collected = await page.evaluate((probeSelector) => {
        const painted = (el) => {
          for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
            const s = getComputedStyle(e);
            if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
          }
          return true;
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
          const cs = getComputedStyle(el);
          const idx = runs.length;
          /* Tagged so the sampling pass can find this element again and ask
             what is actually on top of the failing pixel. */
          el.setAttribute("data-contrast-run", String(idx));
          runs.push({
            idx,
            text: text.slice(0, 60),
            ink: cs.color,
            x: rect.x,
            y: rect.y + window.scrollY,
            w: rect.width,
            h: rect.height,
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
            selector: el.tagName.toLowerCase() + (el.getAttribute("class") ? "." + el.getAttribute("class").trim().split(/\s+/).join(".") : ""),
            paint: hasBg ? bg : cs.color,
            x: rect.x,
            y: rect.y + window.scrollY,
            w: rect.width,
            h: rect.height,
          });
        }
        return { runs, probes };
      }, NON_TEXT_SELECTOR);

      /* smooth scrolling would land the screenshot somewhere other than the
         offset the plate is indexed by, so scroll jumps are forced instant */
      await page.addStyleTag({
        content:
          "*{color:transparent!important;text-shadow:none!important} html{scroll-behavior:auto!important}",
      });

      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      const maxScroll = Math.max(0, pageHeight - VIEWPORT_H);
      const stops = [];
      for (let y = 0; y < maxScroll; y += STOP_STEP) stops.push(y);
      stops.push(maxScroll);

      const plates = [];
      for (const y of stops) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(STOP_MS);
        const actualY = await page.evaluate(() => Math.round(window.scrollY));
        const buf = await page.screenshot({ timeout: 120000 });
        plates.push({ y: actualY, b64: buf.toString("base64") });
      }

      const measured = await page.evaluate(
        async ({ runs, probes, plates, floor }) => {
          const lum = ([r, g, b]) => {
            const f = (v) => {
              v /= 255;
              return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
          };
          const ratio = (a, b) => {
            const l1 = lum(a),
              l2 = lum(b);
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          };
          const parse = (s) => {
            const m = s && s.match(/[\d.]+/g);
            return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
          };
          const imgs = [];
          for (const pl of plates) {
            const img = new Image();
            img.src = "data:image/png;base64," + pl.b64;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = img.width;
            c.height = img.height;
            const g = c.getContext("2d", { willReadFrequently: true });
            g.drawImage(img, 0, 0);
            imgs.push({ y: pl.y, g, w: c.width, h: c.height });
          }
          const pixel = (plate, x, y) => {
            const px = Math.min(plate.w - 1, Math.max(0, Math.round(x)));
            const py = Math.min(plate.h - 1, Math.max(0, Math.round(y)));
            const d = plate.g.getImageData(px, py, 1, 1).data;
            return [d[0], d[1], d[2]];
          };
          const findPlate = (docY) => imgs.find((i) => docY >= i.y && docY < i.y + i.h) || null;

          const textOut = [];
          const nonTextOut = [];

          for (const r of runs) {
            const plate = findPlate(r.y);
            if (!plate) continue;
            const sy = r.y - plate.y;
            const ink = parse(r.ink);
            let min = Infinity;
            let worstPx = null;
            let worstPt = null;
            for (let i = 1; i <= 6; i++) {
              for (let j = 1; j <= 3; j++) {
                const sx = r.x + (r.w * i) / 7;
                const syPx = Math.min(plate.h - 1, Math.max(0, sy + (r.h * j) / 4));
                const px = pixel(plate, sx, syPx);
                const rt = ratio(ink, px);
                if (rt < min) {
                  min = rt;
                  worstPx = px;
                  worstPt = { x: sx, y: syPx };
                }
              }
            }
            if (!worstPx) continue;
            /* A run near a plate boundary is measured at a screen position where
               fixed chrome can be over it — the dock pill covering a caption's
               lower rows. That pair is real, but it is not the page's surface, so
               it is reported as CHROME and named rather than counted as a page
               failure. The threshold does not move; only the attribution does. */
            let chrome = null;
            if (min < floor && worstPt) {
              /* The plates were captured at their own scroll stops, and the page
                 is now at the last one, so the viewport coordinates only mean
                 anything once the page is back at this run's plate. Scroll is
                 forced to `auto` above, so this is synchronous. */
              window.scrollTo(0, plate.y);
              const own = document.querySelector(`[data-contrast-run="${r.idx}"]`);
              const fixedAncestor = (el) => {
                for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
                  if (getComputedStyle(e).position === "fixed") return e;
                }
                return null;
              };
              for (const el of document.elementsFromPoint(worstPt.x, worstPt.y)) {
                if (own && (el === own || el.contains(own))) break;
                /* The fixed element itself is often absent from the stack —
                   `elementsFromPoint` skips `pointer-events: none`, and the dock
                   is `aside.radio-dock { position: fixed; pointer-events: none }`
                   with the pill inside it. So walk up from whatever is on top. */
                const fixed = fixedAncestor(el);
                if (fixed) {
                  const cls = String(fixed.getAttribute("class") || "").trim().split(/\s+/).filter(Boolean);
                  chrome = fixed.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : "");
                  break;
                }
              }
            }
            textOut.push({
              text: r.text,
              ink: r.ink,
              bg: `rgb(${worstPx.join(",")})`,
              ratio: Math.round(min * 100) / 100,
              chrome,
            });
          }

          for (const p of probes) {
            const plate = findPlate(p.y);
            if (!plate) continue;
            const sy = p.y - plate.y;
            const paint = parse(p.paint);
            const points = [
              [p.x - 2, sy + p.h / 2],
              [p.x + p.w + 2, sy + p.h / 2],
              [p.x + p.w / 2, sy - 2],
              [p.x + p.w / 2, sy + p.h + 2],
            ];
            let min = Infinity;
            let worstPx = null;
            for (const [px, py] of points) {
              const c = pixel(plate, px, py);
              const rt = ratio(paint, c);
              if (rt < min) {
                min = rt;
                worstPx = c;
              }
            }
            if (!worstPx) continue;
            nonTextOut.push({
              selector: p.selector,
              paint: p.paint,
              bg: `rgb(${worstPx.join(",")})`,
              ratio: Math.round(min * 100) / 100,
            });
          }

          return { textOut, nonTextOut };
        },
        { runs: collected.runs, probes: collected.probes, plates, floor: TEXT_BAR },
      );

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
          `    CHROME ${f.ratio}:1  "${f.text}" is under ${f.chrome} at this scroll stop — not a page surface`,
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
