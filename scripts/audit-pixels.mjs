import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/* audit-pixels.mjs — viewport-segmented screenshots of every route, both
   themes, both viewports, for the before/after pixel diff.

   fullPage capture stalls on the desk route (sticky sections far beyond the
   16k texture limit), so each page is shot as consecutive viewport segments:
   scroll 0, 1xvh, 2xvh ... A fixed overlay (dock, rail, header) sits at the
   same viewport rect in every segment of both states, so segments diff
   without stitching.

   Determinism measures: boot skipped (sessionStorage), reduced motion
   emulated (reveals fail open, canvas animations render their one still
   frame), networkidle + settle, and every <canvas> hidden before capture —
   a shader's noise differs frame to frame even in the same state, so canvas
   pixels are excluded on both sides. */

const BASE = process.env.BASE || "http://127.0.0.1:3314";
const OUT =
  process.env.OUT || path.join(process.cwd(), "..", "emil-weight-report", "pixels");
const TAG = process.env.TAG || "run";
const MAX_SEGMENTS = Number(process.env.MAX_SEGMENTS || 10);

const ROUTES = [
  "/",
  "/about",
  "/explorations",
  "/gallery",
  "/gallery/writing/what-the-timer-measures",
  "/journey",
  "/projects",
  "/projects/krypt-on",
  "/projects/this-archive",
  "/socials",
  "/gate",
];

const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 },
  mobile: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};

mkdirSync(path.join(OUT, TAG), { recursive: true });

const browser = await chromium.launch({
  /* WebGL2 off for the pixel pass: every canvas component then takes its
     documented static fallback (shader speed 0, plain scans, the CSS
     gradient behind MeshField), deterministically in both runs. It also
     keeps the desk from building its three.js scene when a segment scrolls
     near — that build once stalled a screenshot for 30s. Canvas pixels are
     excluded from the diff either way; the canvases' own fonts are none. */
  args: ["--disable-webgl2"],
});
const manifest = [];

for (const route of ROUTES) {
  for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
    for (const theme of ["dark", "paper"]) {
      const ctx = await browser.newContext({ ...vp, reducedMotion: "reduce" });
      await ctx.addInitScript(([t]) => {
        localStorage.setItem("ryzhe:theme", t);
        sessionStorage.setItem("ryzhe:boot", "1");
      }, [theme]);
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        /* Every canvas hidden from the first frame, not at capture time: a
           late-mounted fixed canvas (the grain) once slipped past a
           capture-time hide and washed one run's shots. */
        const style = document.createElement("style");
        style.textContent = "canvas { visibility: hidden !important; }";
        document.addEventListener("DOMContentLoaded", () => document.head.appendChild(style));
        /* The dock clock reads the wall clock; freeze it so both runs render
           the same digits at the same positions. */
        const FIXED = 1766448000000;
        const Fixed = class extends Date {
          constructor(...args) {
            args.length ? super(...args) : super(FIXED);
          }
          static now() {
            return FIXED;
          }
        };
        Object.setPrototypeOf(Fixed, Date);
        window.Date = Fixed;
        /* The live reading counter ticks with the room; answer its first
           heartbeat with a fixed snapshot so both runs print the same
           number. */
        const origFetch = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === "string" ? input : input && input.url;
          if (typeof url === "string" && url.includes("/api/presence")) {
            return Promise.resolve(new Response(JSON.stringify({ count: 7, countries: ["GB"] }), {
              status: 200,
              headers: { "content-type": "application/json" },
            }));
          }
          return origFetch(input, init);
        };
      });
      await page.goto(BASE + route, { waitUntil: "networkidle" });
      await page.waitForTimeout(1400);
      const fontStatus = await page.evaluate(() => document.fonts.status);

      const segs = await page.evaluate(
        (max) => {
          const vh = window.innerHeight;
          const total = Math.ceil((document.documentElement.scrollHeight - window.innerHeight) / vh) + 1;
          return Math.min(total, max);
        },
        MAX_SEGMENTS,
      );

      for (let s = 0; s < segs; s++) {
        await page.evaluate((y) => window.scrollTo(0, y), s * 10); // nudge to reset
        await page.evaluate((y) => window.scrollTo(0, y * window.innerHeight), s);
        await page.waitForTimeout(500);
        /* lazy images must be decoded or failed before the shutter: a scan
           that had not arrived once printed an empty plate in one run only */
        await page
          .waitForFunction(
            () =>
              [...document.images]
                .filter((img) => {
                  const r = img.getBoundingClientRect();
                  return r.bottom > 0 && r.top < innerHeight;
                })
                .every((img) => img.complete),
            { timeout: 6000 },
          )
          .catch(() => {});
        await page.evaluate(() => {
          document.querySelectorAll("canvas").forEach((c) => (c.style.visibility = "hidden"));
        });
        await page.waitForTimeout(120);
        const file = `${route.replace(/\//g, "_") || "root"}@${vpName}@${theme}@s${s}.png`;
        try {
          await page.screenshot({ path: path.join(OUT, TAG, file), timeout: 45000 });
          manifest.push({ route, viewport: vpName, theme, segment: s, file, fontStatus });
        } catch (e) {
          manifest.push({ route, viewport: vpName, theme, segment: s, file, error: String(e).slice(0, 120) });
        }
      }
      await ctx.close();
    }
  }
  console.log("shot", route);
}
await browser.close();
writeFileSync(path.join(OUT, TAG, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("wrote", manifest.length, "segments to", path.join(OUT, TAG));
