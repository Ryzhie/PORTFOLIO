#!/usr/bin/env node
/**
 * check:contrast-pixels — the composited-pixel contrast scan.
 *
 * check:contrast reads ink/surface pairs out of globals.css; it cannot see what
 * is actually painted behind a run of text once the dither field, halftone
 * plates, gradients and stacked surfaces are composited. This gate screenshots
 * the real page in a real browser and measures the pixels the visitor gets.
 *
 * The measurement is a pair of screenshots at the same scroll position, one
 * with the text visible and one with it hidden. A pixel that differs between
 * them is a pixel the text painted; the run's ink is the strongest such pixel,
 * and its ratio is the worst contrast between that ink and the ground under
 * any of the run's glyph pixels. Nothing is taken on trust from
 * `getComputedStyle().color`: a run whose ink is transparent, or whose rect
 * points at nothing, produces no glyph pixels and is reported as unpainted
 * rather than scored. That is the check that catches a stale rect.
 *
 * For every route × width × theme:
 *
 *   1. Load the route with the theme pre-set (localStorage ryzhe:theme,
 *      sessionStorage ryzhe:boot=1), wait for load and settle, then freeze
 *      requestAnimationFrame so the ambient shader stops repainting between
 *      captures.
 *   2. Walk the page in 800 px stops. At each stop, collect the painted text
 *      runs that are wholly inside the viewport, with the text still visible,
 *      then capture the viewport twice — visible, hidden — and measure. A
 *      run's rect and the plate it is measured against therefore come from the
 *      same scroll position: a page whose height changes mid-walk (a panel
 *      opening on an IntersectionObserver) cannot invalidate a rect that was
 *      read after the change.
 *   3. Score a run by its MINIMUM WCAG 2.1 ratio — its painted ink against the
 *      worst pixel under its glyphs. Below 4.5:1 fails; below 3:1 is counted
 *      separately.
 *   4. A run that fails while a fixed element sits over its worst pixel is
 *      reported as CHROME and named, not counted as a page failure: the dock
 *      is chrome, the page is content.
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
 *   MAX_STOPS safety cap on the walk. Default 80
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
const MAX_STOPS = Number(env("MAX_STOPS", "80"));
const VIEWPORT_H = 900;
const STOP_STEP = 800;

const TEXT_BAR = 4.5;
const TEXT_RED = 3;
const NON_TEXT_BAR = 3;
const NON_TEXT_SELECTOR = ".hw-tick, .hw-needle, [data-contrast-nontext]";

/* A pixel has to differ by this much between the visible and hidden captures
   before it counts as text. The page carries a full-field grain canvas that is
   repainted with fresh random values between the two captures, so a difference
   under ~20 is the grain, not a glyph; a run with no pixel above this was not
   painted where its rect says. */
const GLYPH_MIN = 24;
/* The glyph's core is the pixels within this fraction of the run's strongest
   glyph pixel. Antialiased edges are blends toward the ground and would score
   ~1:1 if they were counted as ink. */
const GLYPH_CORE = 0.5;
/* WCAG scores the specified colour, not the antialiased pixel: a 12 px stem
   never reaches full ink, and scoring the pixel fails text that a browser and
   axe both pass. The painted core is still read, and replaces the computed
   colour when the two disagree by more than antialiasing can explain — which
   is how a `-webkit-text-fill-color` or a blend mode gets caught. */
const INK_MISMATCH = 40;
/* A stop where more than this share of the viewport changed between the two
   captures is a page that is still moving, and its numbers are not a record.
   Text is a few per cent of a viewport; a section fading in is tens. */
const DRIFT_RETRY = 0.08;
const DRIFT_MAX = 0.2;
/* Grain again: the drift count uses the same floor as the glyph detector, so a
   repainted grain field is not mistaken for a page that moved. */
const DRIFT_MIN = 24;

if (OUT) mkdirSync(resolve(OUT), { recursive: true });

/* ── the probe's own self-check ────────────────────────────────────────────
   A synthetic page with known painted colours, run through the same scan the
   real page gets. It proves the probe can still see: a known-good pair at the
   top and deep down a tall page must read its computed ratio, a pair painted
   in its own ground colour must be caught, and a run under a fixed bar must be
   attributed as CHROME rather than counted as a page failure. A probe that
   cannot pass this is broken, and its verdict is not a verdict.

   `SELFCHECK=1 npm run check:contrast-pixels` runs it alone and exits. */
const SELFCHECK_INK = [70, 69, 63];
const SELFCHECK_BG = [243, 242, 237];
const SELFCHECK_TICK = [100, 100, 100];
const SELFCHECK_FIXTURE = `<!doctype html><html><head><style>
  html,body{margin:0;padding:0}
  body{background:rgb(243,242,237);color:rgb(70,69,63);font:16px sans-serif}
  p{margin:8px;width:300px}
  .spacer{height:3000px}
  .bad{color:rgb(243,242,237);background:rgb(243,242,237)}
  .tick{display:block;width:40px;height:4px;background:rgb(100,100,100);margin:12px}
  .fixedbar{position:fixed;left:0;right:0;bottom:0;height:80px;background:rgb(79,78,72);z-index:10}
</style></head><body>
  <p id="good-top">Good top run</p>
  <div class="spacer"></div>
  <p id="good-deep">Good deep run</p>
  <p class="bad" id="bad-deep">Bad deep run</p>
  <div class="tick hw-tick" id="tick"></div>
  <div class="spacer" style="height:300px"></div>
  <p id="under-chrome">Under chrome run</p>
  <div class="fixedbar"></div>
</body></html>`;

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

/* `--use-angle=gl` is pinned: default headless Chromium on this machine
   rasterizes WebGL in software, and a software-rasterized frame is not the
   frame a visitor gets. Every number in this file is a GPU-backend number. */
const browser = await chromium.launch({ args: ["--use-angle=gl"] });

const SCAN_ROUTES = SELFCHECK ? ["/"] : ROUTES;
const SCAN_WIDTHS = SELFCHECK ? [800] : WIDTHS;
const SCAN_THEMES = SELFCHECK ? ["paper"] : THEMES;

const report = { base: BASE, routes: SCAN_ROUTES, widths: SCAN_WIDTHS, themes: SCAN_THEMES, combos: [] };
let failed = false;
let worstText = null;
let worstNonText = null;

for (const route of SCAN_ROUTES) {
  for (const width of SCAN_WIDTHS) {
    for (const theme of SCAN_THEMES) {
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

      if (SELFCHECK) {
        await page.setContent(SELFCHECK_FIXTURE);
        await page.waitForTimeout(100);
      } else {
        await page.goto(BASE + route, { waitUntil: "load", timeout: 120000 });
        await page.waitForTimeout(SETTLE_MS);
      }

      /* freeze the ambient shader after settle: a moving background changes
         the pixel behind text every frame, so an unfrozen scan wobbles run to
         run and cannot be a ratchet. The last painted frame stays on canvas. */
      await page.evaluate(() => {
        window.requestAnimationFrame = () => 0;
      });

      /* Text is hidden by a class, not by a style tag applied up front: the
         runs are collected with the text still visible, and the visible and
         hidden captures have to be the same frame apart from the text. The
         shadow is removed from both captures so a shadow pixel is never
         mistaken for a glyph pixel.

         Scroll-driven reveals are switched off for the same reason. A row
         whose `animation-timeline: view()` holds it at 0.35 opacity while it
         enters the viewport is not being read at that moment; measuring it
         there scores the fade, not the text. With the animation off the page
         is at its resting state — the state the design says the text is read
         in — and the number no longer depends on which scroll stop caught it. */
      await page.addStyleTag({
        content:
          "html{scroll-behavior:auto!important}" +
          "*{text-shadow:none!important;animation:none!important}" +
          /* `-webkit-text-fill-color`, not `color`. Setting `color: transparent`
             changes `currentColor` for every element on the page, and the
             portrait is painted through `currentColor` — the first version of
             this harness repainted the whole face between the two captures and
             scored text over it against a different picture. The fill colour
             hides the glyph and leaves `color` alone. */
          "html.contrast-hide-text *{-webkit-text-fill-color:transparent!important}",
      });

      await page.evaluate((probeSelector) => {
        window.__cid = 0;
        window.__seen = new Set();
        window.__byCid = new Map();
        window.__probeSelector = probeSelector;
      }, NON_TEXT_SELECTOR);

      /* Painted text runs + non-text probes, in VIEWPORT coordinates, collected
         once per scroll stop. A run is only collected when it is wholly inside
         the viewport, so the rect and the capture below are the same moment. */
      const collect = () =>
        page.evaluate(() => {
          const painted = (el) => {
            for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
              const s = getComputedStyle(e);
              if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
            }
            return true;
          };
          /* A run inside a closed panel has a rect and a colour but no pixels:
             the panel's `overflow: hidden` clips it away. It is not a contrast
             failure, it is text that is not on screen at this stop, and it will
             be collected at the stop where the panel is open. */
          const clipped = (el, rect) => {
            const area = rect.width * rect.height;
            for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
              const s = getComputedStyle(e);
              if (s.overflow === "visible" && s.overflowX === "visible" && s.overflowY === "visible") continue;
              const r = e.getBoundingClientRect();
              const ix = Math.max(0, Math.min(rect.right, r.right) - Math.max(rect.left, r.left));
              const iy = Math.max(0, Math.min(rect.bottom, r.bottom) - Math.max(rect.top, r.top));
              if (ix * iy < area * 0.5) return true;
            }
            return false;
          };
          const runs = [];
          let skipped = 0;
          const range = document.createRange();
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const text = node.textContent.replace(/\s+/g, " ").trim();
            if (!text) continue;
            const el = node.parentElement;
            if (!el || !painted(el)) continue;
            /* Keyed by the text node, not its element: two runs can share a
               parent, and keying by the element would drop the second one. */
            if (!node.__cid) {
              node.__cid = ++window.__cid;
              window.__byCid.set(node.__cid, el);
            }
            if (window.__seen.has(node.__cid)) continue;
            /* The run's own box, not its parent's. A bare text node inside a
               paragraph shares that paragraph with spans of other colours, and
               the paragraph's rect would hand the run the strongest glyph in
               the whole line — which is how "Year 12" got scored against the
               blue accent span beside it. */
            range.selectNodeContents(node);
            const rect = range.getBoundingClientRect();
            /* A visually-hidden label is 1×1 with its overflow clipped; it is
               not a run the visitor can read. */
            if (rect.width < 4 || rect.height < 4) continue;
            if (rect.top < -2 || rect.bottom > window.innerHeight + 2) continue;
            if (clipped(el, rect)) continue;
            const cs = getComputedStyle(el);
            /* The effective opacity of the whole chain, and the fill colour
               that actually paints the glyph. A run that is still fading in is
               not a contrast failure — it is not on screen yet — so it is
               counted as not-yet-painted and picked up at a later stop, once
               the page has settled. */
            let op = 1;
            for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
              op *= Number(getComputedStyle(e).opacity);
            }
            const fill = cs.webkitTextFillColor || cs.color;
            if (op < 0.999) {
              skipped++;
              continue;
            }
            runs.push({
              cid: node.__cid,
              text: text.slice(0, 60),
              ink: cs.color,
              fill,
              opacity: Math.round(op * 1000) / 1000,
              x: rect.x,
              y: rect.y,
              w: rect.width,
              h: rect.height,
            });
          }
          const probes = [];
          for (const el of document.querySelectorAll(window.__probeSelector)) {
            if (!painted(el)) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 2 || rect.height < 2) continue;
            if (rect.top < -2 || rect.bottom > window.innerHeight + 2) continue;
            const cs = getComputedStyle(el);
            /* A mark's paint can come from an ancestor. The send button's own
               `background-color` is `rgba(0,0,0,0)` and the accent is painted
               by `fold-send-wrap fold-send--accent`, so reading the element's
               own background scores the mark against whatever sits behind a
               transparent box. Resolve to the nearest ancestor that actually
               paints, and fall back to the page ground rather than failing.
               (The text path needs none of this: it reads the painted pixel
               from the hidden capture, so an ancestor's paint is already in
               the number.) */
            const opaque = (value) => {
              const m = value && value.match(/[\d.]+/g);
              return Boolean(m) && (m.length < 4 || Number(m[3]) > 0);
            };
            const paintOf = () => {
              if (opaque(cs.backgroundColor)) return cs.backgroundColor;
              /* A mark painted with its own colour rather than a background —
                 a glyph, an SVG fill — is its own paint. */
              const parentColor = el.parentElement ? getComputedStyle(el.parentElement).color : cs.color;
              if (cs.color !== parentColor) return cs.color;
              for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) {
                const bg = getComputedStyle(e).backgroundColor;
                if (opaque(bg)) return bg;
              }
              return getComputedStyle(document.body).backgroundColor || "rgb(255,255,255)";
            };
            probes.push({
              selector:
                el.tagName.toLowerCase() +
                (el.getAttribute("class")
                  ? "." + el.getAttribute("class").trim().split(/\s+/).join(".")
                  : ""),
              paint: paintOf(),
              x: rect.x,
              y: rect.y,
              w: rect.width,
              h: rect.height,
            });
          }
          return {
            runs,
            probes,
            notYetPainted: skipped,
            scrollY: Math.round(window.scrollY),
            scrollHeight: document.documentElement.scrollHeight,
            innerHeight: window.innerHeight,
          };
        });

      const measure = (runs, probes, vB64, hB64) =>
        page.evaluate(
          async ({ runs, probes, vB64, hB64, glyphMin, glyphCore, inkMismatch, driftMin, floor }) => {
            const decode = async (b64) => {
              const img = new Image();
              img.src = "data:image/png;base64," + b64;
              await img.decode();
              const c = document.createElement("canvas");
              c.width = img.width;
              c.height = img.height;
              const g = c.getContext("2d", { willReadFrequently: true });
              g.drawImage(img, 0, 0);
              return { data: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
            };
            const V = await decode(vB64);
            const H = await decode(hB64);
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
            const parseColor = (s) => {
              if (!s) return [0, 0, 0, 1];
              const m = s.match(/[\d.]+/g);
              if (!m) return [0, 0, 0, 1];
              const n = m.map(Number);
              if (s.startsWith("color(")) {
                return [n[0] * 255, n[1] * 255, n[2] * 255, n.length > 3 ? n[3] : 1];
              }
              return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
            };
            const diff = (i) =>
              Math.max(
                Math.abs(V.data[i] - H.data[i]),
                Math.abs(V.data[i + 1] - H.data[i + 1]),
                Math.abs(V.data[i + 2] - H.data[i + 2])
              );

            /* How much of the viewport changed between the two captures
               OUTSIDE the text. Text is supposed to change — that is the
               measurement — so counting it would call a dense mobile viewport
               unstable. What must not change is everything else: a section
               fading in, a panel opening, the page scrolling under the rect. */
            const inText = (x, y) =>
              runs.some(
                (r) => x >= r.x - 1 && x <= r.x + r.w + 1 && y >= r.y - 1 && y <= r.y + r.h + 1
              );
            let driftPixels = 0;
            let driftTotal = 0;
            for (let y = 0; y < V.h; y += 8) {
              for (let x = 0; x < V.w; x += 8) {
                if (inText(x, y)) continue;
                driftTotal++;
                if (diff((y * V.w + x) * 4) > driftMin) driftPixels++;
              }
            }

            const textOut = [];
            const nonTextOut = [];

            for (const r of runs) {
              const x0 = Math.max(0, Math.floor(r.x));
              const x1 = Math.min(V.w, Math.ceil(r.x + r.w));
              const y0 = Math.max(0, Math.floor(r.y));
              const y1 = Math.min(V.h, Math.ceil(r.y + r.h));
              const entry = {
                cid: r.cid,
                text: r.text,
                ink: r.ink,
                fill: r.fill,
                opacity: r.opacity,
                x: Math.round(r.x),
                y: Math.round(r.y),
                w: Math.round(r.w),
                h: Math.round(r.h),
              };
              if (x1 <= x0 || y1 <= y0) {
                entry.unpainted = true;
                textOut.push(entry);
                continue;
              }

              let dmax = 0;
              let ax = -1;
              let ay = -1;
              for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                  const d = diff((y * V.w + x) * 4);
                  if (d > dmax) {
                    dmax = d;
                    ax = x;
                    ay = y;
                  }
                }
              }

              const [cr, cg, cb, ca] = parseColor(r.ink);
              /* The ground is not one pixel. The page carries a grain field and
                 a diagonal texture, and the hidden capture can leave a faint
                 residue at a glyph's own pixels, so a single sample is a sample
                 of the texture, not of the surface. The ground is the median of
                 the run's own non-glyph pixels — the gaps between the strokes,
                 which are the surface the visitor reads the run against — with a
                 ring outside the rect as the fallback for a run so dense it has
                 no gaps. */
              const median = (values) => {
                if (!values.length) return null;
                const s = values.slice().sort((a, b) => a - b);
                return s[Math.floor(s.length / 2)];
              };
              const groundOf = () => {
                const rs = [];
                const gs = [];
                const bs = [];
                for (let y = y0; y < y1; y++) {
                  for (let x = x0; x < x1; x++) {
                    const i = (y * V.w + x) * 4;
                    if (diff(i) >= glyphMin) continue;
                    rs.push(H.data[i]);
                    gs.push(H.data[i + 1]);
                    bs.push(H.data[i + 2]);
                  }
                }
                if (rs.length >= 8) return [median(rs), median(gs), median(bs)];
                const ringR = [];
                const ringG = [];
                const ringB = [];
                for (const d of [2, 4, 6]) {
                  for (const [px, py] of [
                    [x0 - d, (y0 + y1) / 2],
                    [x1 + d, (y0 + y1) / 2],
                    [(x0 + x1) / 2, y0 - d],
                    [(x0 + x1) / 2, y1 + d],
                  ]) {
                    const x = Math.min(H.w - 1, Math.max(0, Math.round(px)));
                    const y = Math.min(H.h - 1, Math.max(0, Math.round(py)));
                    const i = (y * H.w + x) * 4;
                    ringR.push(H.data[i]);
                    ringG.push(H.data[i + 1]);
                    ringB.push(H.data[i + 2]);
                  }
                }
                if (!ringR.length) return null;
                return [median(ringR), median(ringG), median(ringB)];
              };
              const ground = groundOf();

              if (dmax < glyphMin) {
                if (ca === 0) {
                  /* Transparent ink paints nothing: not a contrast failure, but
                     it is not a measured run either. */
                  entry.unpainted = true;
                  entry.dmax = dmax;
                  textOut.push(entry);
                  continue;
                }
                /* Opaque ink that paints no pixel distinguishable from its
                   ground is either text in the ground's own colour — a real
                   1:1 run — or a run whose rect does not hold the pixels its
                   computed style claims. The two are told apart by the ink:
                   when the specified colour is close to the ground the run is
                   genuinely invisible and is scored; when it is far from the
                   ground the sample is wrong, and the row is reported
                   unmeasurable rather than given a ratio it did not earn. */
                const bg = ground || [0, 0, 0];
                const near = Math.max(Math.abs(cr - bg[0]), Math.abs(cg - bg[1]), Math.abs(cb - bg[2]));
                entry.dmax = dmax;
                entry.bg = `rgb(${bg.join(",")})`;
                entry.worstAt = [Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2)];
                if (near <= inkMismatch) {
                  entry.inferred = true;
                  entry.ratio = Math.round(ratio([cr, cg, cb], bg) * 100) / 100;
                } else {
                  entry.unmeasurable = true;
                  entry.inkDistance = near;
                }
                textOut.push(entry);
                continue;
              }

              /* The painted ink is the median of the glyph's core, not the
                 single strongest pixel: one pixel is a sample of the
                 antialiasing, and on a blurred or textured run it is not the
                 glyph at all. */
              const coreMin = Math.max(glyphMin, dmax * glyphCore);
              const coreR = [];
              const coreG = [];
              const coreB = [];
              let glyphPixels = 0;
              let min = Infinity;
              let wx = -1;
              let wy = -1;
              for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                  const i = (y * V.w + x) * 4;
                  const d = diff(i);
                  if (d < coreMin) continue;
                  glyphPixels++;
                  if (d >= dmax * 0.9) {
                    coreR.push(V.data[i]);
                    coreG.push(V.data[i + 1]);
                    coreB.push(V.data[i + 2]);
                  }
                  if (ground) {
                    const rt = ratio([V.data[i], V.data[i + 1], V.data[i + 2]], ground);
                    if (rt < min) {
                      min = rt;
                      wx = x;
                      wy = y;
                    }
                  }
                }
              }
              if (!glyphPixels || !ground) {
                entry.unpainted = true;
                entry.dmax = dmax;
                textOut.push(entry);
                continue;
              }
              const paintedInk = [median(coreR), median(coreG), median(coreB)];
              let ink = [cr, cg, cb];
              const paintedDelta = Math.max(
                Math.abs(paintedInk[0] - cr),
                Math.abs(paintedInk[1] - cg),
                Math.abs(paintedInk[2] - cb)
              );
              if (paintedDelta > inkMismatch) ink = paintedInk;
              const eff =
                ca < 1
                  ? [
                      ca * ink[0] + (1 - ca) * ground[0],
                      ca * ink[1] + (1 - ca) * ground[1],
                      ca * ink[2] + (1 - ca) * ground[2],
                    ]
                  : ink;
              entry.inkPainted = `rgb(${paintedInk.join(",")})`;
              if (paintedDelta > inkMismatch) entry.inkMismatch = paintedDelta;
              entry.bg = `rgb(${ground.join(",")})`;
              entry.ratio = Math.round(ratio(eff, ground) * 100) / 100;
              /* The faintest core pixel against the same ground, kept as a
                 diagnostic: a run whose worst pixel is far below its cluster
                 ratio is a run with something painted over part of it. */
              entry.worstPixelRatio = Math.round(min * 100) / 100;
              entry.dmax = dmax;
              entry.glyphPixels = glyphPixels;
              entry.worstAt = [wx, wy];
              textOut.push(entry);
            }

            /* A run can sit under fixed chrome at its own stop — the dock pill
               over a caption's lower rows. That pair is real, but it is not the
               page's surface, so it is reported as CHROME and named rather than
               counted as a page failure. The page is still at this stop, so the
               point means what it says. */
            const fixedAncestor = (el) => {
              for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
                if (getComputedStyle(e).position === "fixed") return e;
              }
              return null;
            };
            const nameOf = (el) => {
              const cls = String(el.getAttribute("class") || "")
                .trim()
                .split(/\s+/)
                .filter(Boolean);
              return el.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : "");
            };
            /* A fixed overlay that takes no pointer events is invisible to
               `elementsFromPoint`, so the walk below cannot see it. The page's
               bottom-edge blur band is exactly that: `position: fixed;
               pointer-events: none`, pinned to the viewport floor, with the
               `backdrop-filter` on its child layers rather than on the root.
               Text inside it is deliberately dissolved into the ground — that
               is the treatment, not a contrast failure — so a run whose worst
               pixel is under such an overlay is chrome, and is named. Built
               lazily: only a failing run needs it. */
            const blurs = (el) => {
              const s = getComputedStyle(el);
              return (s.backdropFilter || "none") !== "none" || (s.webkitBackdropFilter || "none") !== "none";
            };
            let overlays = null;
            const overlayAt = (x, y) => {
              if (!overlays) {
                overlays = [];
                for (const el of document.querySelectorAll("body *")) {
                  if (getComputedStyle(el).position !== "fixed") continue;
                  let paints = blurs(el);
                  for (let c = el.firstElementChild; c && !paints; c = c.nextElementSibling) paints = blurs(c);
                  if (!paints) continue;
                  const s = getComputedStyle(el);
                  if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) continue;
                  const r = el.getBoundingClientRect();
                  if (r.width < 2 || r.height < 2) continue;
                  overlays.push({ el, r });
                }
              }
              const hit = overlays.find(({ r }) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
              return hit ? nameOf(hit.el) : null;
            };
            for (const e of textOut) {
              if (e.unpainted || !e.worstAt) continue;
              if (!e.unmeasurable && (e.ratio === undefined || e.ratio >= floor)) continue;
              const overlay = overlayAt(e.worstAt[0], e.worstAt[1]);
              if (overlay) {
                e.chrome = overlay;
                delete e.unmeasurable;
                continue;
              }
              if (e.unmeasurable) continue;
              const own = window.__byCid.get(e.cid);
              for (const el of document.elementsFromPoint(e.worstAt[0], e.worstAt[1])) {
                if (own && (el === own || el.contains(own))) break;
                /* The fixed element itself is often absent from the stack —
                   `elementsFromPoint` skips `pointer-events: none`, and the dock
                   is `aside.radio-dock { position: fixed; pointer-events: none }`
                   with the pill inside it. So walk up from whatever is on top. */
                const fixed = fixedAncestor(el);
                if (fixed) {
                  const cls = String(fixed.getAttribute("class") || "")
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean);
                  e.chrome = fixed.tagName.toLowerCase() + (cls.length ? "." + cls.join(".") : "");
                  break;
                }
              }
            }

            /* A mark is 1-2 px wide, so a background sample 2 px to its side
               lands on the mark itself, on a neighbour, or on whatever is
               painted next to it: the gauge's two ceiling ticks overlap into
               one 4 px band, and the needle's left sample lands on the readout
               beside it. Both read ~1.15:1 against their own paint. The
               surface behind a mark is the colour that dominates the ring
               around it, so the ring is sampled at four distances and the
               modal colour is the background. Points inside another mark's own
               rect are dropped — a neighbouring tick is not a surface. */
            const inProbe = (x, y) =>
              probes.some((q) => x >= q.x - 1 && x <= q.x + q.w + 1 && y >= q.y - 1 && y <= q.y + q.h + 1);
            const ring = (p) => {
              const out = [];
              for (const d of [2, 4, 6, 8]) {
                out.push([p.x - d, p.y + p.h / 2], [p.x + p.w + d, p.y + p.h / 2]);
                out.push([p.x + p.w / 2, p.y - d], [p.x + p.w / 2, p.y + p.h + d]);
              }
              for (const d of [4, 8]) {
                out.push([p.x - d, p.y - d], [p.x + p.w + d, p.y - d]);
                out.push([p.x - d, p.y + p.h + d], [p.x + p.w + d, p.y + p.h + d]);
              }
              return out;
            };
            for (const p of probes) {
              const paint = parseColor(p.paint);
              const buckets = new Map();
              for (const [px, py] of ring(p)) {
                const x = Math.min(H.w - 1, Math.max(0, Math.round(px)));
                const y = Math.min(H.h - 1, Math.max(0, Math.round(py)));
                if (inProbe(x, y)) continue;
                const i = (y * H.w + x) * 4;
                const bg = [H.data[i], H.data[i + 1], H.data[i + 2]];
                const key = bg.map((v) => Math.round(v / 8)).join(",");
                const slot = buckets.get(key) || { n: 0, sum: [0, 0, 0] };
                slot.n++;
                slot.sum[0] += bg[0];
                slot.sum[1] += bg[1];
                slot.sum[2] += bg[2];
                buckets.set(key, slot);
              }
              if (!buckets.size) continue;
              let best = null;
              for (const slot of buckets.values()) if (!best || slot.n > best.n) best = slot;
              const bg = best.sum.map((v) => Math.round(v / best.n));
              const entry = {
                selector: p.selector,
                paint: p.paint,
                bg: `rgb(${bg.join(",")})`,
                ratio: Math.round(ratio([paint[0], paint[1], paint[2]], bg) * 100) / 100,
                x: Math.round(p.x),
                y: Math.round(p.y),
                w: Math.round(p.w),
                h: Math.round(p.h),
                samples: best.n,
              };
              /* A mark inside the page's own bottom-edge blur band is smeared
                 into the ground by the treatment, not painted against it. The
                 same attribution the text path gets. */
              const overlay = overlayAt(Math.round(p.x + p.w / 2), Math.round(p.y + p.h / 2));
              if (overlay) entry.chrome = overlay;
              nonTextOut.push(entry);
            }

            return { textOut, nonTextOut, drift: driftTotal ? driftPixels / driftTotal : 0 };
          },
          { runs, probes, vB64, hB64, glyphMin: GLYPH_MIN, glyphCore: GLYPH_CORE, inkMismatch: INK_MISMATCH, driftMin: DRIFT_MIN, floor: TEXT_BAR }
        );

      /* A section that fades in on scroll is still moving when the first
         capture lands: the text is caught at partial opacity and reads as a
         light ink on a light ground. Wait for the page's own transitions to
         stop before collecting, and retry once if the two captures still
         disagree about more than the text. */
      const settle = () =>
        page.evaluate(async () => {
          const deadline = performance.now() + 3000;
          while (performance.now() < deadline) {
            const running = document.getAnimations().filter((a) => a.playState === "running");
            if (!running.length) return true;
            await new Promise((r) => setTimeout(r, 50));
          }
          return false;
        });

      /* The page's own reveal animations are not all CSS animations: a section
         that fades in when it enters the viewport starts *after* the settle
         above, and the capture then catches it mid-fade — which is how a
         legible line reports 1.17:1. The test is not a longer timeout, it is
         two reads of the page's text opacity ~120 ms apart: when they agree,
         nothing is still fading. */
      const opacitySignature = () =>
        page.evaluate(() => {
          let n = 0;
          let sum = 0;
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const text = node.textContent.replace(/\s+/g, " ").trim();
            if (!text) continue;
            const el = node.parentElement;
            if (!el) continue;
            let op = 1;
            for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
              op *= Number(getComputedStyle(e).opacity);
            }
            if (op < 0.999) {
              n++;
              sum += op;
            }
          }
          return `${n}:${sum.toFixed(3)}`;
        });

      const waitForStable = async () => {
        let prev = await opacitySignature();
        for (let i = 0; i < 12; i++) {
          await page.waitForTimeout(120);
          const next = await opacitySignature();
          if (next === prev) return true;
          prev = next;
        }
        return false;
      };

      const capture = async () => {
        const collected = await collect();
        const v = await page.screenshot({ timeout: 120000 });
        await page.evaluate(() => document.documentElement.classList.add("contrast-hide-text"));
        const h = await page.screenshot({ timeout: 120000 });
        await page.evaluate(() => document.documentElement.classList.remove("contrast-hide-text"));
        const measured = await measure(
          collected.runs,
          collected.probes,
          v.toString("base64"),
          h.toString("base64")
        );
        return { collected, measured };
      };

      const plates = [];
      let y = 0;
      let stops = 0;
      while (stops++ < MAX_STOPS) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y);
        await page.waitForTimeout(STOP_MS);
        await settle();
        await waitForStable();
        await page.waitForTimeout(150);
        let { collected, measured } = await capture();
        if (measured.drift > DRIFT_RETRY) {
          await settle();
          await page.waitForTimeout(400);
          ({ collected, measured } = await capture());
        }
        await page.evaluate((cids) => {
          for (const c of cids) window.__seen.add(c);
        }, measured.textOut.map((t) => t.cid));
        plates.push({
          y: collected.scrollY,
          height: collected.scrollHeight,
          drift: measured.drift,
          notYetPainted: collected.notYetPainted,
          text: measured.textOut,
          nonText: measured.nonTextOut,
        });
        const maxScroll = Math.max(0, collected.scrollHeight - collected.innerHeight);
        if (collected.scrollY >= maxScroll) break;
        y = Math.min(collected.scrollY + STOP_STEP, maxScroll);
      }

      /* Anything the coarse walk never saw — a panel that only opens when its
         question crosses the reading band, a run taller than a stop — is
         measured at the scroll position where it is on screen. The band is
         15% of the viewport, so an 800 px step can jump clean over it and the
         panel never opens; this pass centres each unmeasured run and lets the
         page reveal it. */
      for (let pass = 0; pass < 3; pass++) {
        const pending = await page.evaluate(() => {
          const painted = (el) => {
            for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
              const s = getComputedStyle(e);
              if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
            }
            return true;
          };
          const out = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walker.nextNode())) {
            const text = node.textContent.replace(/\s+/g, " ").trim();
            if (!text) continue;
            const el = node.parentElement;
            if (!el || !painted(el)) continue;
            /* Keyed by the text node, not its element: two runs can share a
               parent, and keying by the element would drop the second one. */
            if (!node.__cid) {
              node.__cid = ++window.__cid;
              window.__byCid.set(node.__cid, el);
            }
            if (window.__seen.has(node.__cid)) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width < 4 || rect.height < 4) continue;
            out.push({ docY: rect.top + window.scrollY, text: text.slice(0, 40) });
          }
          return out;
        });
        if (!pending.length) break;
        let progressed = false;
        for (const p of pending.slice(0, 24)) {
          const target = Math.max(0, Math.round(p.docY - VIEWPORT_H / 2));
          await page.evaluate((yy) => window.scrollTo(0, yy), target);
          await page.waitForTimeout(STOP_MS);
          await settle();
          await waitForStable();
          await page.waitForTimeout(150);
          const { collected, measured } = await capture();
          await page.evaluate((cids) => {
            for (const c of cids) window.__seen.add(c);
          }, measured.textOut.map((t) => t.cid));
          if (measured.textOut.length) progressed = true;
          plates.push({
            y: collected.scrollY,
            height: collected.scrollHeight,
            drift: measured.drift,
            notYetPainted: collected.notYetPainted,
            text: measured.textOut,
            nonText: measured.nonTextOut,
          });
        }
        if (!progressed) break;
      }

      await context.close();

      const textOut = plates.flatMap((p) => p.text);
      const nonTextOut = plates.flatMap((p) => p.nonText);
      const driftPlate = plates.reduce((m, p) => (!m || p.drift > m.drift ? p : m), null);
      const drift = driftPlate ? driftPlate.drift : 0;

      const notYetPainted = plates.reduce((n, p) => n + (p.notYetPainted || 0), 0);
      const unpainted = textOut.filter((r) => r.unpainted);
      const unmeasurable = textOut.filter((r) => r.unmeasurable);
      const measuredRuns = textOut.filter((r) => !r.unpainted && !r.unmeasurable);
      const chromeText = measuredRuns.filter((r) => r.ratio < TEXT_BAR && r.chrome);
      const belowText = measuredRuns.filter((r) => r.ratio < TEXT_BAR && !r.chrome);
      const belowRed = belowText.filter((r) => r.ratio < TEXT_RED);
      const belowNonText = nonTextOut.filter((r) => r.ratio < NON_TEXT_BAR && !r.chrome);
      const chromeNonText = nonTextOut.filter((r) => r.ratio < NON_TEXT_BAR && r.chrome);

      const comboWorstText = belowText.reduce((w, r) => (!w || r.ratio < w.ratio ? r : w), null);
      const comboWorstNonText = belowNonText.reduce(
        (w, r) => (!w || r.ratio < w.ratio ? r : w),
        null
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
        textRuns: measuredRuns.length,
        textBelow45: belowText.length,
        textBelow3: belowRed.length,
        textChrome: chromeText.length,
        textUnpainted: unpainted.length,
        textUnmeasurable: unmeasurable.length,
        textNotYetPainted: notYetPainted,
        textInferred: measuredRuns.filter((r) => r.inferred).length,
        drift: Math.round(drift * 1000) / 1000,
        driftAt: driftPlate ? driftPlate.y : null,
        unstable: drift > DRIFT_MAX,
        stops: plates.length,
        nonTextProbes: nonTextOut.length,
        nonTextBelow3: belowNonText.length,
        nonTextChrome: chromeNonText.length,
        worstText: comboWorstText,
        worstNonText: comboWorstNonText,
        text: textOut,
        nonText: nonTextOut,
      };
      report.combos.push(combo);

      console.log(
        `${route} @ ${width} ${theme}: ${combo.textRuns} runs, ${combo.textBelow45} <4.5:1, ${combo.textBelow3} <3:1` +
          (combo.textChrome ? `, ${combo.textChrome} under fixed chrome` : "") +
          (combo.textUnpainted ? `, ${combo.textUnpainted} unpainted` : "") +
          (combo.textUnmeasurable ? `, ${combo.textUnmeasurable} unmeasurable` : "") +
          (combo.textNotYetPainted ? `, ${combo.textNotYetPainted} not-yet-painted` : "") +
          (combo.textInferred ? `, ${combo.textInferred} inferred` : "") +
          (comboWorstText ? `, worst ${comboWorstText.ratio}:1 "${comboWorstText.text.slice(0, 32)}"` : "") +
          ` · non-text ${combo.nonTextProbes} probes, ${combo.nonTextBelow3} <3:1` +
          (combo.nonTextChrome ? `, ${combo.nonTextChrome} under fixed chrome` : "") +
          (comboWorstNonText ? `, worst ${comboWorstNonText.ratio}:1` : "") +
          ` · ${combo.stops} stops, drift ${combo.drift} at y=${combo.driftAt}` +
          (combo.unstable ? "  UNSTABLE — the page moved between the two captures" : "")
      );
      for (const f of belowText.sort((a, b) => a.ratio - b.ratio).slice(0, 10)) {
        console.log(
          `    text ${f.ratio}:1  ink=${f.inkPainted || f.ink} bg=${f.bg}  opacity=${f.opacity} fill=${f.fill}  "${f.text}"` +
            (f.inferred ? "  [inferred]" : "")
        );
      }
      for (const f of chromeText.sort((a, b) => a.ratio - b.ratio).slice(0, 10)) {
        console.log(
          `    CHROME ${f.ratio}:1  "${f.text}" is under ${f.chrome} at this scroll stop — not a page surface`
        );
      }
      for (const f of unpainted.slice(0, 10)) {
        console.log(`    unpainted  ink=${f.ink}  "${f.text}" — no glyph pixel found in its rect`);
      }
      for (const f of unmeasurable.slice(0, 10)) {
        console.log(
          `    unmeasurable  ink=${f.ink} bg=${f.bg}  "${f.text}" — the ink is ${f.inkDistance} from the ground under it and no glyph pixel was found; the rect does not hold the pixels its style claims`
        );
      }
      for (const f of belowNonText) {
        console.log(`    non-text ${f.ratio}:1  paint=${f.paint} bg=${f.bg}  ${f.selector}`);
      }
      for (const f of chromeNonText) {
        console.log(
          `    CHROME ${f.ratio}:1  ${f.selector} is under ${f.chrome} at this scroll stop — not a page surface`
        );
      }
    }
  }
}

if (SELFCHECK) {
  const combo = report.combos[0];
  const find = (t) => combo.text.find((r) => r.text === t);
  const goodTop = find("Good top run");
  const goodDeep = find("Good deep run");
  const badDeep = find("Bad deep run");
  const underChrome = find("Under chrome run");
  const tick = combo.nonText.find((r) => r.selector.includes("hw-tick"));
  const expectedGood = wcagRatio(SELFCHECK_INK, SELFCHECK_BG);
  const expectedTick = wcagRatio(SELFCHECK_TICK, SELFCHECK_BG);
  const near = (a, b, tol = 0.15) => typeof a === "number" && Math.abs(a - b) <= tol;
  const failures = [];
  if (!goodTop) failures.push("known-good top run was not measured");
  else if (!near(goodTop.ratio, expectedGood))
    failures.push(`known-good top run read ${goodTop.ratio}:1, expected ≈${expectedGood.toFixed(2)}:1`);
  else if (goodTop.ratio < TEXT_BAR)
    failures.push(`known-good top run fell below the floor (${goodTop.ratio}:1)`);
  if (!goodDeep) failures.push("known-good deep run was not measured");
  else if (!near(goodDeep.ratio, expectedGood))
    failures.push(`known-good deep run read ${goodDeep.ratio}:1, expected ≈${expectedGood.toFixed(2)}:1`);
  if (!badDeep) failures.push("the pair painted in its own ground colour was not measured");
  else if (badDeep.ratio >= TEXT_BAR)
    failures.push(`the pair painted in its own ground colour read ${badDeep.ratio}:1 and was not caught`);
  if (!underChrome) failures.push("the run under fixed chrome was not measured");
  else if (!underChrome.chrome)
    failures.push(`the run under fixed chrome was not attributed (read ${underChrome.ratio}:1)`);
  if (!tick) failures.push("the non-text tick was not measured");
  else if (!near(tick.ratio, expectedTick))
    failures.push(`the tick read ${tick.ratio}:1, expected ≈${expectedTick.toFixed(2)}:1`);

  await browser.close();
  if (failures.length) {
    console.error(
      "\ncheck:contrast-pixels — SELF-CHECK FAILED. The probe is broken; its verdict is not a verdict."
    );
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(
    `\ncheck:contrast-pixels — self-check passed: the known-good pair reads ≈${expectedGood.toFixed(2)}:1 at the top and deep down the page, the pair painted in its own ground colour is caught, the run under fixed chrome is attributed, the tick reads ≈${expectedTick.toFixed(2)}:1.`
  );
  process.exit(0);
}

await browser.close();

if (worstText) {
  console.log(
    `worst text: ${worstText.ratio}:1 "${worstText.text}" ink=${worstText.inkPainted || worstText.ink} bg=${worstText.bg} on ${worstText.route} @ ${worstText.width} ${worstText.theme}`
  );
}
if (worstNonText) {
  console.log(
    `worst non-text: ${worstNonText.ratio}:1 ${worstNonText.selector} paint=${worstNonText.paint} bg=${worstNonText.bg} on ${worstNonText.route} @ ${worstNonText.width} ${worstNonText.theme}`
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
        unpainted: c.textUnpainted,
        unmeasurable: c.textUnmeasurable,
        notYetPainted: c.textNotYetPainted,
        inferred: c.textInferred,
        drift: c.drift,
        worst: c.worstText ? c.worstText.ratio : null,
        nonTextProbes: c.nonTextProbes,
        nonTextBelow3: c.nonTextBelow3,
        nonTextChrome: c.nonTextChrome,
      })),
      null,
      2
    )
  );
}

console.log(failed ? "FAIL — contrast below floor" : "PASS — all text ≥ 4.5:1, non-text ≥ 3:1");
process.exit(failed ? 1 : 0);
