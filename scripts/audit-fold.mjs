import { chromium } from "playwright";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/* audit-fold.mjs — what the FoldGradient shader costs the home route's first
   paint today, measured without touching the mount (fold-tune owns that).

   Reported: the chunk that carries ShaderMount + foldGradientShader, its gz
   size and whether / fetches it before LCP; script-eval time per chunk (CDP
   Performance trace); rAF frames in the first three seconds after load,
   attributed to the calling chunk via the frame callback's stack; long tasks
   in the first five seconds. */

const BASE = process.env.BASE || "http://127.0.0.1:3314";
const REPORT_DIR =
  process.env.REPORT_DIR || path.join(process.cwd(), "..", "emil-weight-report");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);

const traceEvents = [];
cdp.on("Tracing.dataCollected", (d) => traceEvents.push(...d.value));

const requests = [];
let t0 = null;
page.on("response", async (res) => {
  const req = res.request();
  if (req.isNavigationRequest() && req.frame() === page.mainFrame()) t0 = Date.now();
  if (req.resourceType() !== "script") return;
  let len = 0;
  try { len = (await req.sizes()).responseBodySize || 0; } catch {}
  const u = new URL(res.url());
  requests.push({ t: t0 ? Date.now() - t0 : 0, file: u.pathname.split("/").pop(), len });
});

/* Count rAF frames and attribute each to the chunk URL whose stack scheduled
   it. Error() inside the callback of each frame: the first frame in a chunk's
   own file, the callback's caller. */
await page.addInitScript(() => {
  window.__raf = { total: 0, byCaller: {} };
  const orig = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => {
    window.__raf.total += 1;
    const wrapped = () => {
      try {
        const stack = new Error().stack || "";
        for (const line of stack.split("\n")) {
          const m = line.match(/_next\/static\/chunks\/([A-Za-z0-9_.-]+\.js)/);
          if (m) {
            window.__raf.byCaller[m[1]] = (window.__raf.byCaller[m[1]] || 0) + 1;
            break;
          }
        }
      } catch {}
      cb(performance.now());
    };
    return orig(wrapped);
  };
});

await cdp.send("Page.enable");
await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["loading", "navigation", "devtools.timeline"] } });
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const navStart = Date.now();
await page.waitForTimeout(3000);
const raf = await page.evaluate(() => window.__raf);
const longTasks = await page.evaluate(() =>
  new Promise((res) => {
    const tasks = [];
    try {
      const obs = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) tasks.push({ name: e.name, duration: Math.round(e.duration) });
      });
      obs.observe({ entryTypes: ["longtask"] });
    } catch {}
    setTimeout(() => res(tasks.slice(0, 20)), 1800);
  }),
);
const done = new Promise((res) => { const to = setTimeout(res, 4000); cdp.once("Tracing.tracingComplete", () => { clearTimeout(to); res(); }); });
await cdp.send("Tracing.end");
await done;

/* trace: LCP + EvaluateScript per URL */
const navTs = traceEvents.find((e) => e.name === "NavigationTiming navigationStart")?.ts ?? null;
const lcpEvents = traceEvents.filter((e) => /largestContentfulPaint/i.test(e.name));
const lcp = lcpEvents[lcpEvents.length - 1];
const lcpMs = navTs && lcp ? Math.round((lcp.ts - navTs) / 1000) : null;
const evals = {};
for (const e of traceEvents) {
  if (e.name !== "EvaluateScript") continue;
  const url = e.args?.data?.url || "(inline)";
  const short = url.includes("/chunks/") ? url.split("/chunks/")[1] : url;
  evals[short] ??= { count: 0, ms: 0 };
  evals[short].count += 1;
  evals[short].ms += Math.round((e.dur || 0) / 1000);
}

const scriptGz = (file) => {
  try {
    return gzipSync(readFileSync(path.join(process.cwd(), ".next/static/chunks", file))).length;
  } catch {
    return null;
  }
};

/* Which chunk carries the shader: search for the ShaderMount marker. */
const { execSync } = await import("node:child_process");
let shaderChunk = null;
try {
  shaderChunk = execSync(
    `grep -l "ShaderMount" .next/static/chunks/*.js | head -1 | xargs -n1 basename`,
    { cwd: process.cwd(), encoding: "utf8" },
  ).trim();
} catch {}

const out = {
  lcpMs,
  lcpNode: lcp?.args?.data?.nodeName ?? null,
  shaderChunk,
  shaderChunkGz: shaderChunk ? scriptGz(shaderChunk) : null,
  shaderChunkLoadedBeforeLcp: shaderChunk
    ? (requests.find((r) => r.file === shaderChunk)?.t ?? 9999) <= (lcpMs ?? 0)
    : null,
  shaderChunkFetchMs: shaderChunk ? requests.find((r) => r.file === shaderChunk)?.t ?? null : null,
  scriptRequests: requests.map((r) => ({ ...r, gz: scriptGz(r.file) ?? Math.round(r.len / 1024) })),
  evalPerChunk: Object.fromEntries(Object.entries(evals).sort((a, b) => b[1].ms - a[1].ms)),
  rafFirst3s: raf,
  longTasks,
};
writeFileSync(path.join(REPORT_DIR, "fold-cost.json"), JSON.stringify(out, null, 2));

console.log("LCP:", lcpMs, "ms on", lcp?.args?.data?.nodeName);
console.log("shader chunk:", shaderChunk, "| gz", out.shaderChunkGz, "B | fetched at", out.shaderChunkFetchMs, "ms (before LCP:", out.shaderChunkLoadedBeforeLcp, ")");
console.log("\nSCRIPT EVAL (ms, CDP EvaluateScript)");
for (const [f, v] of Object.entries(out.evalPerChunk).slice(0, 10)) console.log(`  ${String(v.ms).padStart(4)} ms  ${f} (x${v.count})`);
console.log("\nRAF frames in first 3s, by scheduling chunk");
for (const [f, n] of Object.entries(raf.byCaller).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${f}`);
console.log("  total:", raf.total);
console.log("\nLONG TASKS (first 5s)", longTasks.slice(0, 6));
await browser.close();
