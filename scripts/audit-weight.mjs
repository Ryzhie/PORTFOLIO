import { chromium } from "playwright";
import { gzipSync } from "node:zlib";
import { readFileSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";

/* audit-weight.mjs — per-route initial JS, LCP, and font bytes, measured
   against a running production server (BASE). Cold loads: a fresh browser
   context per route so nothing comes from cache.

   LCP comes from the CDP trace (loading category) — headless Chromium does
   not emit largest-contentful-paint entries into the JS API, so the JS
   route reports zero here. The trace event is the same one Lighthouse
   reads, so the number is the browser's own LCP.

   OUTPUT
   - ROUTE table: initial JS (load window, gz from disk), first-paint JS
     (scripts fetched before the LCP entry), LCP ms (desktop 1440 and mobile
     390), total transfer, font bytes per page.
   - TOP CHUNKS BY GZ SIZE (the original section, unchanged).
   - Full request logs under REPORT_DIR for diff runs. */

const BASE = process.env.BASE || "http://127.0.0.1:3314";
const REPORT_DIR =
  process.env.REPORT_DIR || path.join(process.cwd(), "..", "emil-weight-report");
const TAG = process.env.TAG || "run";

const ROUTES = [
  ["/", "/"],
  ["/about", "/about"],
  ["/explorations", "/explorations"],
  ["/gallery", "/gallery"],
  ["/gallery/writing/what-the-timer-measures", "/gallery/writing/what-the-timer-measures"],
  ["/journey", "/journey"],
  ["/projects", "/projects"],
  ["/projects/krypt-on", "/projects/krypt-on"],
  ["/projects/this-archive", "/projects/this-archive"],
  ["/socials", "/socials"],
  ["/gate", "/gate"],
];

mkdirSync(REPORT_DIR, { recursive: true });

const browser = await chromium.launch();

const measure = async (label, url, viewport) => {
  const ctx = await browser.newContext(viewport);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);

  const requests = [];
  const traceEvents = [];
  cdp.on("Tracing.dataCollected", (d) => traceEvents.push(...d.value));
  let t0 = null;
  page.on("response", async (res) => {
    try {
      const req = res.request();
      if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
        t0 = Date.now();
      }
      const h = await req.allHeaders();
      if (h["next-router-prefetch"] === "1") return;
      let sz = {};
      try { sz = await req.sizes(); } catch {}
      const len = sz.responseBodySize || 0;
      const u = new URL(res.url());
      const entry = {
        t: t0 ? Date.now() - t0 : 0,
        type: req.resourceType(),
        url: u.pathname + u.search,
        file: u.pathname.startsWith("/_next/static/")
          ? path.join(".next", "static", u.pathname.slice("/_next/static/".length).split("?")[0])
          : null,
        len,
      };
      requests.push(entry);
    } catch {}
  });

  await cdp.send("Page.enable");
  await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["loading", "navigation"] } });
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const done = new Promise((res) => {
    const to = setTimeout(res, 4000);
    cdp.once("Tracing.tracingComplete", () => {
      clearTimeout(to);
      res();
    });
  });
  await cdp.send("Tracing.end");
  await done;
  await page.waitForTimeout(300);

  const navStart = traceEvents.find(
    (e) => e.name === "NavigationTiming navigationStart",
  )?.ts ?? null;
  const lcpEvents = traceEvents.filter((e) => /largestContentfulPaint/i.test(e.name));
  const last = lcpEvents[lcpEvents.length - 1];
  const lcpInfo = last
    ? {
        ms: navStart ? Math.round((last.ts - navStart) / 1000) : null,
        type: last.args?.data?.type ?? null,
        tag: last.args?.data?.nodeName ?? null,
        size: last.args?.data?.size ?? null,
      }
    : null;

  await ctx.close();
  return { label, url, lcpInfo, requests };
};

const gzOf = (file) => {
  try {
    return gzipSync(readFileSync(file)).length;
  } catch {
    return null;
  }
};

const rollup = (label, url, lcpInfo, requests, viewportKey) => {
  const window = requests.filter((r) => r.t <= 7000);
  const scripts = window.filter((r) => r.type === "script");
  const beforeLcp = lcpInfo?.ms != null ? scripts.filter((r) => r.t <= lcpInfo.ms) : [];
  const fonts = window.filter((r) => r.type === "font" || r.url.includes("/fonts/"));
  const images = window.filter((r) => r.type === "image");
  const totalLen = window.reduce((a, r) => a + r.len, 0);

  const chunkGz = (list) => {
    let gz = 0;
    for (const r of list) {
      if (!r.file) continue;
      const g = gzOf(r.file);
      gz += g ?? r.len;
    }
    return gz;
  };

  return {
    route: label,
    viewport: viewportKey,
    lcpMs: lcpInfo?.ms ?? null,
    lcpType: lcpInfo?.type ?? null,
    lcpTag: lcpInfo?.tag ?? null,
    jsLoadKb: Math.round(chunkGz(scripts) / 1024),
    jsBeforeLcpKb: Math.round(chunkGz(beforeLcp) / 1024),
    scriptCount: scripts.length,
    fontBytes: fonts.reduce((a, r) => a + r.len, 0),
    fontUrls: fonts.map((r) => `${r.url} ${Math.round(r.len / 1024)}KB`),
    imageBytes: images.reduce((a, r) => a + r.len, 0),
    totalKb: Math.round(totalLen / 1024),
  };
};

const desktop = { viewport: { width: 1440, height: 1000 } };
const mobile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

const rows = [];
const logs = {};
for (const [label, url] of ROUTES) {
  for (const [key, vp] of [["desktop", desktop], ["mobile", mobile]]) {
    const m = await measure(label, url, vp);
    rows.push(rollup(label, url, m.lcpInfo, m.requests, key));
    logs[`${label.replace(/\//g, "_") || "root"}@${key}`] = m.requests;
  }
}
await browser.close();

writeFileSync(
  path.join(REPORT_DIR, `${TAG}-requests.json`),
  JSON.stringify(logs, null, 2),
);
writeFileSync(
  path.join(REPORT_DIR, `${TAG}-rows.json`),
  JSON.stringify(rows, null, 2),
);

console.log(
  "ROUTE\tVIEWPORT\tLCP_MS\tLCP_TYPE\tJS_LOAD_KB\tJS_BEFORE_LCP_KB\tFONT_KB\tIMAGE_KB\tTOTAL_KB",
);
for (const r of rows) {
  console.log(
    [
      r.route,
      r.viewport,
      r.lcpMs ?? "-",
      r.lcpType ?? "-",
      r.jsLoadKb,
      r.jsBeforeLcpKb,
      Math.round(r.fontBytes / 1024),
      Math.round(r.imageBytes / 1024),
      r.totalKb,
    ].join("\t"),
  );
}

console.log("\nFONT REQUESTS PER ROUTE (desktop)");
for (const r of rows.filter((r) => r.viewport === "desktop" && r.fontUrls.length)) {
  console.log(`${r.route}\t${r.fontUrls.join(" | ")}`);
}

const chunkDir = path.join(process.cwd(), ".next/static/chunks");
const files = readdirSync(chunkDir).filter((f) => f.endsWith(".js"));
const sized = files
  .map((f) => {
    const buf = readFileSync(path.join(chunkDir, f));
    return { f, gz: gzipSync(buf).length };
  })
  .sort((a, b) => b.gz - a.gz)
  .slice(0, 14);
console.log("\nTOP CHUNKS BY GZ SIZE");
for (const s of sized) console.log(`${(s.gz / 1024).toFixed(1)} KB  ${s.f}`);
