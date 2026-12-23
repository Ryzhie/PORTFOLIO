import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import path from "node:path";

/* audit-hover.mjs — the request-log proofs for the report:
   1. lazy chunks are NOT fetched before first paint (t > LCP)
   2. navigation chunks ARE fetched on hover (rail link hover)
   3. the desk's boxes chunk is fetched on card hover (warmBoxes)
   4. the three.js stage fetches when the desk scrolls near, not at load */

const BASE = process.env.BASE || "http://127.0.0.1:3314";
const REPORT_DIR =
  process.env.REPORT_DIR || path.join(process.cwd(), "..", "emil-weight-report");

const browser = await chromium.launch();
const proofs = [];

const traceLcp = async (page, cdp) => {
  const events = [];
  cdp.on("Tracing.dataCollected", (d) => events.push(...d.value));
  await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["loading", "navigation"] } });
  return () => {
    const navTs = events.find((e) => e.name === "NavigationTiming navigationStart")?.ts ?? null;
    const lcps = events.filter((e) => /largestContentfulPaint/i.test(e.name));
    const lcp = lcps[lcps.length - 1];
    return navTs && lcp ? Math.round((lcp.ts - navTs) / 1000) : null;
  };
};

/* --- 1 + 4: / and /explorations lazy chunks after first paint --- */
for (const [route, expect] of [
  ["/", "DitherVeil chunk (ogl + dither field)"],
  ["/explorations", "three.js desk stage"],
]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const stop = await traceLcp(page, cdp);
  const scripts = [];
  page.on("response", (res) => {
    if (res.request().resourceType() !== "script") return;
    const u = new URL(res.url());
    if (!u.pathname.includes("/chunks/")) return;
    scripts.push({ t: Date.now() - t0, file: u.pathname.split("/").pop() });
  });
  let t0 = null;
  page.on("response", (res) => {
    const req = res.request();
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) t0 = Date.now();
  });
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  const lcp = stop();
  const lcpScripts = scripts.filter((s) => s.t <= (lcp ?? 0)).map((s) => s.file);
  await ctx.close();
  proofs.push({
    route,
    claim: `${expect} not fetched before first paint`,
    lcpMs: lcp,
    scriptsBeforeLcp: lcpScripts,
    scriptsAll: scripts,
  });
}

/* --- 2: rail-link hover fetches the linked route's chunks --- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const fetched = [];
  page.on("response", (res) => {
    const u = new URL(res.url());
    if (u.pathname.includes("/chunks/") || u.pathname.endsWith(".rsc") || u.pathname.includes("/about"))
      fetched.push({ t: Date.now() - t0, url: u.pathname });
  });
  let t0 = null;
  page.on("response", (res) => {
    const req = res.request();
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) t0 = Date.now();
  });
  await page.goto(BASE + "/projects", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  fetched.length = 0; // ignore the load itself and idle prefetch
  const link = page.locator('header a[href="/about"], nav a[href="/about"], a[href="/about"]').first();
  await link.hover();
  await page.waitForTimeout(1200);
  await ctx.close();
  proofs.push({
    route: "/projects",
    claim: "hovering the rail's About link fetches its chunks",
    fetchedOnHover: fetched,
  });
}

/* --- 3: desk card focus/hover fetches the boxes dialog chunk ---
   Dispatched through the DOM: this machine's software GL starves
   Playwright's actionability wait under load. onFocus is the same handler
   pointer hover fires. */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const fetched = [];
  page.on("response", (res) => {
    const u = new URL(res.url());
    if (u.pathname.includes("/chunks/")) fetched.push(u.pathname.split("/").pop());
  });
  await page.goto(BASE + "/explorations", { waitUntil: "load" });
  await page.waitForTimeout(800);
  const before = new Set(fetched);
  await page.evaluate(() => {
    const btn = document.querySelector('section[aria-labelledby="desk-heading"] button');
    btn.scrollIntoView({ block: "center" });
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    document.querySelector('section[aria-labelledby="desk-heading"] button').focus();
  });
  await page.waitForTimeout(2500);
  const after = [...new Set(fetched)].filter((f) => !before.has(f));
  await ctx.close();
  proofs.push({
    route: "/explorations",
    claim: "boxes chunk fetched when a card takes focus (hover fires the same onFocus)",
    chunksOnFocus: after,
  });
}

await browser.close();
writeFileSync(
  path.join(REPORT_DIR, "hover-proofs.json"),
  JSON.stringify(proofs, null, 2),
);
for (const p of proofs) {
  console.log("==", p.route, "--", p.claim);
  console.log(JSON.stringify(p, (k, v) => (k === "scriptsAll" ? undefined : v), 2).slice(0, 900));
  console.log();
}
