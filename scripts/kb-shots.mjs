#!/usr/bin/env node
/**
 * Before/after capture pairs for the keyboard seam's fixes.
 *
 * Usage: BASE=http://127.0.0.1:3311 OUT=~/.capy/work/kb-shots/after node scripts/kb-shots.mjs
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE || "http://127.0.0.1:3311";
const OUT = process.env.OUT || join(process.cwd(), "kb-shots");
const TAG = process.env.TAG || "after";
mkdirSync(join(OUT, TAG), { recursive: true });
const shot = (page, name) => page.screenshot({ path: join(OUT, TAG, `${name}.png`) });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await ctx.newPage();
const settle = (ms = 700) => page.waitForTimeout(ms);

const boot = async (route, w = 1440, h = 900) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
  await settle(2500);
};

/* 1 — writing TOC under the rail. Tab from the top until the first TOC link
   holds focus, then shoot the left edge. */
await boot("/gallery/writing/what-the-timer-measures");
let tocHit = null;
for (let i = 0; i < 16; i++) {
  await page.keyboard.press("Tab");
  await settle(120);
  tocHit = await page.evaluate(() => {
    const el = document.activeElement;
    return el && el.closest(".article-nav") ? el.textContent.trim().slice(0, 30) : null;
  });
  if (tocHit) break;
}
console.log("1 toc focused:", tocHit);
await shot(page, "1-toc-focus");

/* 2 — the card: the radio pill over the Instagram/X rows. */
await boot("/socials");
const rows = await page.evaluate(() => {
  const row = Array.from(document.querySelectorAll(".links-row")).find(
    (r) => r.textContent.includes("Instagram")
  );
  if (!row) return null;
  row.scrollIntoView({ block: "center" });
  return true;
});
if (rows) {
  await settle(400);
  await shot(page, "2-socials-rows");
} else console.log("2 socials rows not found");

/* 3 — the skip link under the site bar (phone width). Tab once from the top. */
await boot("/", 390, 844);
await page.keyboard.press("Tab");
await settle(200);
await shot(page, "3-skip-link");

/* 4 — the gate: a short code, then submit. */
await boot("/gate");
await page.evaluate(() => document.getElementById("gate-code").focus());
await page.keyboard.type("131");
await page.keyboard.press("Enter");
await settle(500);
await shot(page, "4-gate-short-code");

/* 5 — the drawer: walk into it and one Tab past its last control. */
await boot("/", 390, 844);
for (let i = 0; i < 3; i++) {
  await page.keyboard.press("Tab");
  await settle(120);
}
await page.keyboard.press("Enter"); // open the drawer
await settle(500);
// walk the drawer: 5 rail links + Write to me
for (let i = 0; i < 5; i++) {
  await page.keyboard.press("Tab");
  await settle(120);
}
await page.keyboard.press("Tab"); // past the last control
await settle(300);
const leak = await page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return "body";
  return `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 25)}"`;
});
console.log("5 after drawer Tab-past-last:", leak);
await shot(page, "5-drawer-tab-out");

/* 6 — the terminal focus ring, reached by keyboard through the desk. */
await boot("/explorations");
const deskButton = await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll("button[type=button]")).filter(
    (b) => b.closest("section[aria-labelledby='desk-heading']") && b.textContent.trim()
  );
  const b = buttons[0];
  if (!b) return null;
  b.scrollIntoView({ block: "center" });
  b.dataset.kbVisited = "1";
  return b.textContent.trim();
});
console.log("6 desk button:", deskButton);
await settle(400);
// Tab to the first desk button: it is the next stop after focusing top; walk until focused button matches
for (let i = 0; i < 40; i++) {
  await page.keyboard.press("Tab");
  await settle(100);
  const hit = await page.evaluate(() => {
    const el = document.activeElement;
    return el && el.tagName === "BUTTON" && el.closest("section[aria-labelledby='desk-heading']") ? el.textContent.trim() : null;
  });
  if (hit) {
    console.log("6 desk button focused at tab", i + 1, hit);
    break;
  }
}
await page.keyboard.press("Enter"); // open the artefact dialog
await settle(1600); // the Boxes chunk is a dynamic import; wait for it
const dialogOpen = await page.evaluate(() => {
  const d = document.querySelector("dialog[open]");
  if (!d) return null;
  return `${document.activeElement?.tagName}.${String(document.activeElement?.className ?? "").slice(0, 24)}`;
});
console.log("6 dialog open, focus on:", dialogOpen);
await settle(600);
await shot(page, "6-terminal-focus");

/* 7 — the tool glass ring (2px), /journey. */
await boot("/journey");
const gi = await page.evaluate(() => {
  const icon = document.querySelector("a.gi-icon");
  if (!icon) return null;
  icon.scrollIntoView({ block: "center" });
  return true;
});
if (gi) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    await settle(90);
    const hit = await page.evaluate(() => document.activeElement?.classList.contains("gi-icon"));
    if (hit) break;
  }
  await settle(300);
  await shot(page, "7-gi-icon-ring");
} else console.log("7 gi-icon not found");

await browser.close();
console.log("done", TAG);
