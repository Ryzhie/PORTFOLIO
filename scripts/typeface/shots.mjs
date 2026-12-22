import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = process.env.OUT;
const BASE = "http://127.0.0.1:3111";
const ROUTES = [
  ["home", "/"], ["about", "/about"], ["explorations", "/explorations"],
  ["writing", "/writing"], ["library", "/library"], ["hobbies", "/hobbies"],
  ["projects", "/projects"], ["profile", "/profile"], ["links", "/links"],
  ["project-detail", "/projects/strata"], ["article", "/writing/what-the-timer-measures"],
];
const SIZES = [["1440", 1440, 900], ["390", 390, 844]];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const errors = [];
for (const theme of ["dark", "paper"]) {
  for (const [name, path] of ROUTES) {
    for (const [label, width, height] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`${name}/${theme}/${label}: ${e.message}`));
      if (theme === "paper") await page.addInitScript(() => {
        localStorage.setItem("ryzhe:theme", "paper");
      });
      const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
      if (res.status() !== 200) errors.push(`${name}/${theme}/${label}: HTTP ${res.status()}`);
      await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/${name}-${label}-${theme}.png`, fullPage: label === "390" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) errors.push(`${name}/${theme}/${label}: overflow ${overflow}px`);
      await ctx.close();
    }
  }
}
console.log(errors.length ? errors.join("\n") : "clean: 11 routes x 2 themes x 2 widths");
await browser.close();
