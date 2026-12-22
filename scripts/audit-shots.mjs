import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = process.env.OUT;
const BASE = process.env.BASE || "http://127.0.0.1:3111";

const ROUTES = [
  ["home", "/"],
  ["about", "/about"],
  ["explorations", "/explorations"],
  ["writing", "/writing"],
  ["writing-what-the-timer-measures", "/writing/what-the-timer-measures"],
  ["library", "/library"],
  ["hobbies", "/hobbies"],
  ["projects", "/projects"],
  ["project-krypt-on", "/projects/krypt-on"],
  ["project-this-archive", "/projects/this-archive"],
  ["profile", "/profile"],
  ["links", "/links"],
  ["not-found", "/nothing-is-here"],
];

const SIZES = [
  ["1440", 1440, 1000],
  ["390", 390, 844],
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
      page.on("pageerror", (e) => errors.push(`${name}/${theme}/${label}: ${e.message}`));
      if (theme === "paper") {
        await page.addInitScript(() => {
          try {
            localStorage.setItem("ryzhe:theme", "paper");
          } catch {}
        });
      }
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      await page.evaluate((t) => {
        document.documentElement.setAttribute("data-theme", t);
        document.documentElement.setAttribute("data-boot", "skip");
      }, theme);
      await page.waitForTimeout(600);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (over > 0) errors.push(`${name}/${theme}/${label}: overflow ${over}px`);
      await page.screenshot({
        path: `${OUT}/${name}-${label}-${theme}.png`,
        fullPage: true,
      });
      await ctx.close();
    }
  }
}

await browser.close();
if (errors.length) {
  console.log(errors.join("\n"));
} else {
  console.log(`screenshots clean: ${ROUTES.length * SIZES.length * 2} images`);
}
