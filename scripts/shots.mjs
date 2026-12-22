import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = process.env.OUT;
const BASE = "http://127.0.0.1:3111";
const ROUTES = [
  ["home", "/"],
  ["projects", "/projects"],
  ["writing", "/writing"],
  ["profile", "/profile"],
  ["about", "/about"],
  ["project-detail", "/projects/ryoku-daily-driver"],
];

const SIZES = [
  ["1440", 1440, 900],
  ["360", 360, 780],
];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

for (const theme of ["dark", "paper"]) {
  for (const [name, path] of ROUTES) {
    for (const [label, width, height] of SIZES) {
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      page.on("console", (m) => {
        if (m.type() === "error" || m.type() === "warning") errors.push(`${name}/${theme}/${label}: ${m.text()}`);
      });
      page.on("pageerror", (e) => errors.push(`${name}/${theme}/${label}: PAGEERROR ${e.message}`));
      if (theme === "paper") {
        await page.addInitScript(() => {
          document.addEventListener("DOMContentLoaded", () => {
            document.documentElement.setAttribute("data-theme", "paper");
          });
        });
      }
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      if (theme === "paper") {
        await page.evaluate(() => document.documentElement.setAttribute("data-theme", "paper"));
      }
      await page.waitForTimeout(700);
      await page.screenshot({
        path: `${OUT}/${name}-${label}-${theme}.png`,
        fullPage: label === "360" ? true : theme === "dark",
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      if (overflow > 0) errors.push(`${name}/${theme}/${label}: horizontal overflow ${overflow}px`);
      await ctx.close();
    }
  }
}

await browser.close();
console.log(errors.length ? errors.join("\n") : "no console errors, no overflow");
