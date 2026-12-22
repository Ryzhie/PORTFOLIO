import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3111";
const PAGE = process.argv[2] || "/";

const browser = await chromium.launch();

async function measure({ label, width, height, throttle, reducedMotion = "no-preference" }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    reducedMotion,
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (throttle) {
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript(() => {
    window.__cls = 0;
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) {
          window.__cls += e.value;
          window.__shifts.push({ v: e.value, t: Math.round(e.startTime) });
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
    window.__lcp = 0;
    new PerformanceObserver((list) => {
      const es = list.getEntries();
      window.__lcp = es[es.length - 1].startTime;
      window.__lcpEl = es[es.length - 1].element ? es[es.length - 1].element.tagName : "?";
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto(BASE + PAGE, { waitUntil: "load" });
  await page.waitForTimeout(throttle ? 6000 : 2500);
  const out = await page.evaluate(() => ({
    cls: window.__cls,
    shifts: window.__shifts,
    lcp: Math.round(window.__lcp),
    lcpEl: window.__lcpEl,
    font: getComputedStyle(document.querySelector("h1") || document.body).fontFamily,
    fontStatus: document.fonts.check('500 16px "__none"'),
  }));
  await ctx.close();
  return { label, ...out };
}

const results = [];
results.push(await measure({ label: "desktop 1440", width: 1440, height: 900 }));
results.push(await measure({ label: "mobile 390 throttled", width: 390, height: 844, throttle: true }));
results.push(await measure({ label: "mobile 390 reduced-motion", width: 390, height: 844, throttle: true, reducedMotion: "reduce" }));

console.log(JSON.stringify(results, null, 2));
await browser.close();
