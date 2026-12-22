#!/usr/bin/env node
/**
 * contrast — every text colour against every surface it can land on, both
 * themes, WCAG 2.1 relative luminance. Values are read from the token file so
 * this cannot drift from what ships.
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

const themeBlock = (name) => {
  const start =
    name === "dark"
      ? css.indexOf("/* ── RYZHE · instrument dark")
      : css.indexOf("/* ── Archive paper");
  const end = css.indexOf("}", start);
  const block = css.slice(start, end);
  const vars = {};
  for (const m of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) vars["--" + m[1]] = m[2].trim();
  return vars;
};

const hexToRgb = (hex) => {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

const luminance = ([r, g, b]) => {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};

const ratio = (a, b) => {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

const SURFACES = [
  ["canvas", "--bg-canvas"],
  ["surface", "--bg-surface"],
  ["elevated", "--bg-elevated"],
  ["hover", "--bg-hover"],
];

const INKS = [
  ["ink", "--text-ink"],
  ["secondary", "--text-secondary"],
  ["muted", "--text-muted"],
  ["accent", "--color-signal"],
  ["accent-hover", "--color-signal-hover"],
  ["data", "--accent-data"],
];

let failures = 0;
for (const theme of ["dark", "paper"]) {
  const vars = themeBlock(theme);
  console.log(`\n${theme.toUpperCase()}  (AA normal text = 4.5:1, non-text = 3:1)`);
  const header = ["            "];
  for (const [s] of SURFACES) header.push(s.padStart(10));
  console.log(header.join(""));
  for (const [inkName, inkVar] of INKS) {
    const row = [inkName.padEnd(12)];
    for (const [, surfaceVar] of SURFACES) {
      const r = ratio(hexToRgb(vars[inkVar]), hexToRgb(vars[surfaceVar]));
      const verdict = r >= 4.5 ? "" : r >= 3 ? " !" : " FAIL";
      if (r < 4.5) failures++;
      row.push(`${r.toFixed(2)}${verdict}`.padStart(10));
    }
    console.log(row.join(""));
  }

  // Inverted pairs that actually occur: text on the accent fill, and the
  // copy on the ink fill used by pressed filter chips.
  const onAccent = ratio(hexToRgb(vars["--text-on-signal"]), hexToRgb(vars["--color-signal"]));
  const onInk = ratio(hexToRgb(vars["--bg-canvas"]), hexToRgb(vars["--text-ink"]));
  console.log(
    `${"on-accent".padEnd(12)}${onAccent.toFixed(2).padStart(10)}   ` +
      `${"on-ink".padEnd(10)}${onInk.toFixed(2).padStart(10)}`
  );
  if (onAccent < 4.5 || onInk < 4.5) failures++;
}

/* ── per-page hues ───────────────────────────────────────────────────────────
   Every route carries a hue of its own and components read it as
   `--page-hue`, so a hue is a text colour on every surface of its theme and a
   graphic colour at full strength. Both are measured:
     text 4.5:1 against every surface       non-text 3:1 against the canvas
   The route list is read from `src/content/site.ts`, so a route added without
   a hue fails here instead of quietly rendering in the fallback accent, and a
   hue left behind by a deleted route fails as dead weight. */

const site = readFileSync(new URL("../src/content/site.ts", import.meta.url), "utf8");

/* `pageKeys` is the one place a route names its hue: "/about" -> "about". */
const ROUTES = [...site.matchAll(/^\s*"(\/[^"]*)":\s*"([a-z]+)",$/gm)].map((m) => ({
  path: m[1],
  key: m[2],
}));

const BLOCKS = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => {
  const vars = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) vars["--" + m[1]] = m[2].trim();
  return { selector: selector.replace(/\/\*[\s\S]*?\*\//g, "").trim(), vars };
});

const hueBlock = (theme) =>
  BLOCKS.find(
    (b) => b.selector.includes(`[data-theme="${theme}"]`) && b.vars["--hue-home"]
  )?.vars ?? {};

/* A hue may point at a theme token (`var(--color-signal)`) instead of a
   literal, so resolve through the same theme block before measuring. */
const resolve = (value, themeVars) => {
  const alias = value.match(/^var\((--[a-z0-9-]+)\)$/);
  return alias ? resolve(themeVars[alias[1]] ?? "", themeVars) : value;
};

const HUES = { dark: hueBlock("dark"), paper: hueBlock("paper") };
const missing = [];
if (!ROUTES.length) missing.push("pageKeys in src/content/site.ts (no route -> hue map found)");

console.log("\nPAGE HUES  (text 4.5:1 on every surface, non-text 3:1 on the canvas)");
console.log(
  `${"route".padEnd(16)}${"theme".padEnd(7)}${"hue".padEnd(10)}${"canvas".padStart(8)}${"surface".padStart(9)}${"elev".padStart(8)}${"hover".padStart(8)}${"on-hue".padStart(8)}`
);

for (const { path, key } of ROUTES) {
  for (const theme of ["dark", "paper"]) {
    const themeVars = themeBlock(theme);
    const raw = HUES[theme][`--hue-${key}`];
    if (!raw) {
      missing.push(`--hue-${key} for ${path} (${theme} theme)`);
      continue;
    }
    const hue = resolve(raw, themeVars);
    if (!/^#[0-9a-f]{6}$/i.test(hue)) {
      missing.push(`--hue-${key} for ${path} (${theme} theme) is not a resolvable hex: ${raw}`);
      continue;
    }
    const rgb = hexToRgb(hue);
    const cells = SURFACES.map(([, surfaceVar]) => ratio(rgb, hexToRgb(themeVars[surfaceVar])));
    const onHue = ratio(hexToRgb(themeVars["--text-on-signal"]), rgb);
    const row = `${path.padEnd(16)}${theme.padEnd(7)}${hue.padEnd(10)}`;
    console.log(
      row +
        cells.map((r) => r.toFixed(2).padStart(8)).join("") +
        onHue.toFixed(2).padStart(8) +
        (cells[0] < 3 ? "  NON-TEXT" : cells.some((r) => r < 4.5) ? "  FAIL" : "")
    );
    if (cells[0] < 3) {
      failures++;
      console.log(`  ${path} (${theme}) is below 3:1 as a graphic on the canvas`);
    }
    if (cells.some((r) => r < 4.5)) {
      failures++;
      console.log(`  ${path} (${theme}) is below 4.5:1 as text on at least one surface`);
    }
    /* A page hue that fills a chip carries `--text-on-signal`; keep that equal
       to the accent's own promise so a page fill is never a contrast trap. */
    if (onHue < 4.5) {
      failures++;
      console.log(`  ${path} (${theme}) cannot carry on-hue text (${onHue.toFixed(2)}:1)`);
    }
  }
}

const HUED = new Set(ROUTES.map(({ key }) => `--hue-${key}`));
for (const [theme, vars] of Object.entries(HUES)) {
  for (const name of Object.keys(vars)) {
    if (name.startsWith("--hue-") && !HUED.has(name)) {
      failures++;
      console.log(`  ${name} (${theme} theme) belongs to no route in pageKeys`);
    }
  }
}

if (missing.length) {
  failures++;
  console.error("\nPage hues missing:");
  for (const item of missing) console.error(`  ${item}`);
}

console.log(
  failures === 0
    ? `\nAll text/surface pairs pass WCAG AA (4.5:1), and all ${ROUTES.length} page hues pass in both themes.\n`
    : `\n${failures} check(s) failed.\n`
);
process.exit(failures === 0 ? 0 : 1);
