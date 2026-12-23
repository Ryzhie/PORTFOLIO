import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/* audit-fonts.mjs — what the site actually renders, per font family.

   Walks every route's DOM (plus the interactive states that carry text:
   opened <details>, aria-expanded buttons, desk-box dialogs, a gallery
   search echo), reads each text node's computed font-family/weight/style,
   and unions the characters per family. Vault markdown is unioned in raw
   — it is the same text the site renders at build time. */

const BASE = process.env.BASE || "http://127.0.0.1:3314";
const REPORT_DIR =
  process.env.REPORT_DIR || path.join(process.cwd(), "..", "emil-weight-report");
const TAG = process.env.TAG || "run";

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

mkdirSync(REPORT_DIR, { recursive: true });

const browser = await chromium.launch();
const perFamily = {};
const pageFonts = {};
const clickLog = [];

const collect = async (page) =>
  page.evaluate(() => {
    const families = {};
    const famOf = (cs) => {
      const list = cs.fontFamily || "";
      const parts = list.split(",");
      for (const p of parts) {
        const name = p.replace(/["']/g, "").trim();
        if (!name) continue;
        if (!/fallback/i.test(name)) return name;
      }
      return parts[0] ? parts[0].replace(/["']/g, "").trim() : "unknown";
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const value = node.nodeValue;
      if (!value || !value.trim()) continue;
      const el = node.parentElement;
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const fam = famOf(cs);
      const weight = cs.fontWeight;
      const style = cs.fontStyle;
      const fvs = cs.fontVariationSettings === "normal" ? "" : cs.fontVariationSettings;
      const key = fam;
      families[key] ??= { chars: "", weights: {}, styles: {}, fvs: {} };
      families[key].chars += value;
      families[key].weights[weight] = true;
      families[key].styles[style] = true;
      if (fvs) families[key].fvs[fvs] = true;
    }
    return families;
  });

const openInteractions = async (page, route) => {
  /* Every <details> opens; every aria-expanded button toggles once; desk-box
     dialogs open from the artefact cards. Each step is logged so the report
     can say which states contributed text. */
  const steps = await page.evaluate(() => {
    const steps = [];
    document.querySelectorAll("details").forEach((d, i) => {
      if (!d.open) steps.push({ kind: "details", index: i });
    });
    document
      .querySelectorAll('[aria-expanded="false"], [aria-expanded="true"]')
      .forEach((b, i) => {
        if (b.offsetParent !== null) steps.push({ kind: "toggle", index: i });
      });
    return steps;
  });
  for (const s of steps.slice(0, 40)) {
    try {
      if (s.kind === "details") {
        await page.evaluate((i) => {
          const d = document.querySelectorAll("details")[i];
          d.open = true;
        }, s.index);
      } else {
        await page.evaluate((i) => {
          const list = [...document.querySelectorAll('[aria-expanded]')].filter(
            (b) => b.offsetParent !== null,
          );
          list[i].click();
        }, s.index);
        await page.waitForTimeout(350);
        await page.evaluate((i) => {
          const list = [...document.querySelectorAll('[aria-expanded]')].filter(
            (b) => b.offsetParent !== null,
          );
          list[i].click();
        }, s.index);
      }
      clickLog.push(`${route}: ${s.kind}#${s.index}`);
      await page.waitForTimeout(250);
    } catch {}
  }
  /* Desk artefact dialogs: the four cards' open buttons. */
  const deskButtons = await page.$$('section[aria-labelledby="desk-heading"] button');
  for (let i = 0; i < Math.min(deskButtons.length, 4); i++) {
    try {
      await deskButtons[i].click();
      await page.waitForTimeout(700);
      clickLog.push(`${route}: desk-dialog#${i}`);
      const esc = await page.$("dialog");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
    } catch {}
  }
};

for (const route of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const fontsHere = new Set();
  page.on("response", (res) => {
    const u = new URL(res.url());
    if (u.pathname.includes("/fonts/")) fontsHere.add(u.pathname);
  });
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page
    .waitForFunction(() => !document.documentElement.hasAttribute("data-intro"), { timeout: 5000 })
    .catch(() => {});
  await page.waitForTimeout(600);
  let families = await collect(page);
  await openInteractions(page, route);
  families = await collect(page);
  for (const [fam, data] of Object.entries(families)) {
    perFamily[fam] ??= { chars: "", weights: {}, styles: {}, fvs: {} };
    perFamily[fam].chars += data.chars;
    for (const [w, v] of Object.entries(data.weights)) perFamily[fam].weights[w] ||= v;
    for (const [s, v] of Object.entries(data.styles)) perFamily[fam].styles[s] ||= v;
    for (const [f, v] of Object.entries(data.fvs)) perFamily[fam].fvs[f] ||= v;
  }
  pageFonts[route] = [...fontsHere].sort();
  await ctx.close();
}

/* Gallery search echo: the server renders the query text back. */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/gallery?q=caf%C3%A9+%C3%B1+%C3%97+%E2%82%AC", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(500);
  const families = await collect(page);
  for (const [fam, data] of Object.entries(families)) {
    perFamily[fam] ??= { chars: "", weights: {}, styles: {}, fvs: {} };
    perFamily[fam].chars += data.chars;
  }
  clickLog.push("/gallery?q=café ñ × €: search echo");
  await ctx.close();
}

/* Vault markdown, raw — it is the text the site renders from disk. */
let vaultChars = "";
const vaultRoot = path.join(process.cwd(), "vault");
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === ".obsidian") continue;
      walk(p);
    } else if (e.name.endsWith(".md")) {
      vaultChars += readFileSync(p, "utf8");
    }
  }
};
walk(vaultRoot);

await browser.close();

const cleaned = {};
for (const [fam, data] of Object.entries(perFamily)) {
  const chars = [...new Set(data.chars.replace(/\s/g, "") + (data.chars.includes(" ") ? " " : ""))].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join("");
  cleaned[fam] = {
    weightCount: Object.keys(data.weights).length,
    weights: Object.keys(data.weights).sort(),
    styles: Object.keys(data.styles),
    fvs: Object.keys(data.fvs),
    charCount: [...new Set(data.chars)].length,
    chars,
  };
}

writeFileSync(
  path.join(REPORT_DIR, `${TAG}-font-usage.json`),
  JSON.stringify(
    { perFamily: cleaned, pageFonts, vaultChars, clickLog },
    null,
    2,
  ),
);

console.log("FAMILY\tWEIGHTS\tSTYLES\tFVS\tUNIQUE_CHARS");
for (const [fam, d] of Object.entries(cleaned)) {
  console.log(
    [fam, d.weights.join(","), d.styles.join(","), d.fvs.join(" | ") || "-", d.charCount].join("\t"),
  );
}
console.log("\nCLICK LOG");
for (const l of clickLog) console.log(" ", l);
console.log("\nVAULT chars:", [...new Set(vaultChars)].length, "unique (raw, incl markdown syntax)");
