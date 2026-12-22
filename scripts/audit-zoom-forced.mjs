import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:3111";
const ROUTES = ["/", "/about", "/explorations", "/writing", "/writing/what-the-timer-measures", "/library", "/hobbies", "/projects", "/projects/krypt-on", "/profile", "/links"];

const browser = await chromium.launch();
const report = { zoom: [], forced: [] };

// 200% zoom: a 1280-wide viewport at 200% is a 640 CSS-px viewport.
for (const path of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const de = document.documentElement;
    const over = de.scrollWidth - de.clientWidth;
    const vw = de.clientWidth;
    const clipped = [];
    for (const el of document.querySelectorAll("a,button,input,[role=button]")) {
      const box = el.getBoundingClientRect();
      if (box.width === 0) continue;
      if (box.right > vw + 1 || box.left < -1) {
        clipped.push((el.textContent || el.tagName).trim().slice(0, 30));
      }
    }
    return { over, vw, clipped: clipped.slice(0, 5) };
  });
  report.zoom.push({ path, ...r });
  await ctx.close();
}

// Forced colours: does a focus ring survive, and does the page still paint?
for (const path of ["/", "/about", "/writing"]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  const active = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
  // Focus the first link and read its outline.
  const focus = await page.evaluate(() => {
    const el = document.querySelector("a,button");
    if (!el) return null;
    el.focus();
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName,
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      color: cs.color,
      background: cs.backgroundColor,
      forcedColorAdjust: cs.forcedColorAdjust,
    };
  });
  report.forced.push({ path, active, focus });
  await ctx.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));
