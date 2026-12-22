import { chromium } from "playwright";
import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://127.0.0.1:3111";
const ROUTES = [
  ["/", "/"], ["/about", "/about"], ["/explorations", "/explorations"],
  ["/writing", "/writing"], ["/writing/what-the-timer-measures", "/writing/what-the-timer-measures"],
  ["/library", "/library"], ["/hobbies", "/hobbies"], ["/projects", "/projects"],
  ["/projects/krypt-on", "/projects/krypt-on"], ["/profile", "/profile"], ["/links", "/links"],
];

const browser = await chromium.launch();
const rows = [];
for (const [label, url] of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  let js = 0, total = 0;
  const big = [];
  page.on("response", async (res) => {
    try {
      const req = res.request();
      const h = await req.allHeaders();
      if (h["next-router-prefetch"] === "1") return;
      const sz = await req.sizes();
      const len = sz.responseBodySize || 0;
      const t = req.resourceType();
      if (t === "script") js += len;
      total += len;
      if (len > 40000) big.push([t, len, new URL(res.url()).pathname]);
    } catch {}
  });
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  big.sort((a, b) => b[1] - a[1]);
  rows.push({ route: label, js: Math.round(js / 1024), total: Math.round(total / 1024), big: big.slice(0, 3) });
  await ctx.close();
}
await browser.close();

console.log("ROUTE\tINITIAL_JS_KB\tTOTAL_KB\tTOP_ASSETS");
for (const r of rows) {
  console.log(`${r.route}\t${r.js}\t${r.total}\t${r.big.map(([t, l, p]) => `${t}:${Math.round(l / 1024)}KB ${p}`).join(" | ")}`);
}

const chunkDir = path.join(process.cwd(), ".next/static/chunks");
const files = readdirSync(chunkDir).filter((f) => f.endsWith(".js"));
const sized = files.map((f) => {
  const buf = readFileSync(path.join(chunkDir, f));
  return { f, gz: gzipSync(buf).length };
}).sort((a, b) => b.gz - a.gz).slice(0, 12);
console.log("\nTOP CHUNKS BY GZ SIZE");
for (const s of sized) console.log(`${(s.gz / 1024).toFixed(1)} KB  ${s.f}`);
