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
  ["annot", "--annot"],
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

/* ── the material surfaces ──────────────────────────────────────────────────
   Aluminium gives text one new ground: the inside of a milled well. The face
   of a key or a panel is `--bg-elevated`, which the table above already
   measures, but a well is `--bg-canvas` in the dark theme and an oklab mix in
   the paper theme, so it has to be resolved from the token file and measured
   rather than assumed. A ratio here is the worst case for a gate digit or a
   lamp label sitting inside a recess. */

const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fromLinear = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

const toOklab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const fromOklab = ([L, a, b]) => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => clampByte(fromLinear(v) * 255));
};

/** Resolve a token value to RGB: a literal, a `var()` alias, or one oklab mix. */
const resolveColour = (value, vars) => {
  const v = value.trim();
  const alias = v.match(/^var\((--[a-z0-9-]+)\)$/);
  if (alias) return resolveColour(vars[alias[1]] ?? "", vars);
  const mix = v.match(/^color-mix\(\s*in oklab,\s*var\((--[a-z0-9-]+)\)\s+([\d.]+)%,\s*var\((--[a-z0-9-]+)\)\s*\)$/);
  if (mix) {
    const a = toOklab(hexToRgb(resolveColour(vars[mix[1]], vars)));
    const b = toOklab(hexToRgb(resolveColour(vars[mix[3]], vars)));
    const t = Number(mix[2]) / 100;
    const mixed = fromOklab(a.map((x, i) => x * t + b[i] * (1 - t)));
    return "#" + mixed.map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  return v;
};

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

const materialVars = (theme, base) => {
  const found = BLOCKS.find(
    (b) => b.selector.includes(`[data-theme="${theme}"]`) && b.vars["--hw-well"]
  );
  return { ...base, ...(found?.vars ?? {}) };
};

console.log("\nMATERIAL  (text on the inside of a well)");
for (const theme of ["dark", "paper"]) {
  const vars = materialVars(theme, themeBlock(theme));
  const wellHex = resolveColour(vars["--hw-well"] ?? "", vars);
  const well = hexToRgb(wellHex);
  const parts = [];
  for (const [inkName, inkVar] of INKS) {
    const r = ratio(hexToRgb(vars[inkVar]), well);
    if (r < 4.5) failures++;
    parts.push(`${inkName} ${r.toFixed(2)}${r < 4.5 ? " FAIL" : ""}`);
  }
  console.log(`${theme.padEnd(6)} well ${wellHex}  ${parts.join("  ")}`);
}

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

/* ── the two tokens derived from the hue ─────────────────────────────────────
   `--page-hue-hover` and `--page-rule` are mixed from the hue where it is
   declared, so they are measured here rather than trusted. The hover value is
   a text colour on every surface and has to clear 4.5:1. The tinted hairline
   is decorative, so WCAG sets no bar for it — but it replaces a neutral rule
   that was already on the page, and a page's own structure must not be quieter
   than the default it took over. That is the bar: at least as visible as
   `--border-rule` on the canvas. */

const DERIVED = BLOCKS.find((b) => b.vars["--page-hue-hover"])?.vars ?? {};

const srgbToLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const linearToSrgb = (v) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055;

const rgbToOklab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map((v) => srgbToLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const oklabToRgb = ([L, a, b]) => {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(1, Math.max(0, linearToSrgb(v))) * 255));
};

const toHex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");

/* `color-mix(in oklab, var(--a) 76%, var(--b))` — the only mix form the token
   file uses, so only that form is parsed. Anything else is reported, not
   guessed at. */
const mixOklab = (value, themeVars, hue) => {
  const m = value.match(
    /^color-mix\(\s*in oklab\s*,\s*var\((--[a-z0-9-]+)\)\s+([\d.]+)%\s*,\s*var\((--[a-z0-9-]+)\)\s*\)$/
  );
  if (!m) return null;
  const [, firstVar, pct, secondVar] = m;
  const read = (name) => (name === "--page-hue" ? hue : resolve(themeVars[name] ?? "", themeVars));
  const a = read(firstVar);
  const b = read(secondVar);
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return null;
  const p = Number(pct) / 100;
  const la = rgbToOklab(hexToRgb(a));
  const lb = rgbToOklab(hexToRgb(b));
  return toHex(oklabToRgb(la.map((v, i) => v * p + lb[i] * (1 - p))));
};

console.log(
  "\nDERIVED PAGE TOKENS  (hover text 4.5:1 on every surface, tinted rule at least as visible as --border-rule)"
);
console.log(
  `${"route".padEnd(16)}${"theme".padEnd(7)}${"hover".padEnd(10)}${"canvas".padStart(8)}${"surface".padStart(9)}${"elev".padStart(8)}${"hover".padStart(8)}${"rule".padStart(11)}${"vs neutral".padStart(12)}`
);

for (const theme of ["dark", "paper"]) {
  const neutral = ratio(
    hexToRgb(themeBlock(theme)["--border-rule"]),
    hexToRgb(themeBlock(theme)["--bg-canvas"])
  );
  console.log(`  ${theme}: the neutral rule it replaces is ${neutral.toFixed(2)}:1 on the canvas`);
}

for (const { path, key } of ROUTES) {
  for (const theme of ["dark", "paper"]) {
    const themeVars = themeBlock(theme);
    const raw = HUES[theme][`--hue-${key}`];
    if (!raw) continue;
    const hue = resolve(raw, themeVars);
    if (!/^#[0-9a-f]{6}$/i.test(hue)) continue;

    const hoverRaw = DERIVED["--page-hue-hover"];
    const ruleRaw = DERIVED["--page-rule"];
    const hover = hoverRaw ? mixOklab(hoverRaw, themeVars, hue) : null;
    const rule = ruleRaw ? mixOklab(ruleRaw, themeVars, hue) : null;

    if (!hover || !rule) {
      failures++;
      console.log(`  ${path} (${theme}) derived tokens are not a mix this check can read`);
      continue;
    }

    const cells = SURFACES.map(([, surfaceVar]) => ratio(hexToRgb(hover), hexToRgb(themeVars[surfaceVar])));
    const neutral = ratio(hexToRgb(themeVars["--border-rule"]), hexToRgb(themeVars["--bg-canvas"]));
    const tinted = ratio(hexToRgb(rule), hexToRgb(themeVars["--bg-canvas"]));

    console.log(
      `${path.padEnd(16)}${theme.padEnd(7)}${hover.padEnd(10)}` +
        cells.map((r) => r.toFixed(2).padStart(8)).join("") +
        rule.padStart(11) +
        tinted.toFixed(2).padStart(12) +
        (cells.some((r) => r < 4.5) ? "  HOVER FAIL" : "") +
        (tinted < neutral ? "  RULE QUIETER THAN NEUTRAL" : "")
    );

    if (cells.some((r) => r < 4.5)) {
      failures++;
      console.log(`  ${path} (${theme}) hover text is below 4.5:1 on at least one surface`);
    }
    if (tinted < neutral) {
      failures++;
      console.log(
        `  ${path} (${theme}) tinted rule (${tinted.toFixed(2)}:1) is quieter than the neutral rule it replaces (${neutral.toFixed(2)}:1)`
      );
    }
  }
}

/* ── the plate's ink ─────────────────────────────────────────────────────────
   `.page-plate` tints the surface 10% toward the page's own hue, and a hue
   tuned against the canvas loses about 0.6 of its ratio on that tint — the
   /projects title read 4.00:1 on paper and 3.81:1 in dark while every token
   above was green. So the pairing is measured here: the plate's ink against
   the plate it actually sits on, per route, both themes. The raw hue is
   printed beside it as the number this token exists to fix. */

console.log("\nPLATE INK  (the page title on the plate: 4.5:1 against the tint)");
console.log(
  `${"route".padEnd(16)}${"theme".padEnd(7)}${"plate".padEnd(10)}${"ink".padEnd(10)}${"ratio".padStart(8)}${"raw hue".padStart(10)}`
);

for (const { path, key } of ROUTES) {
  for (const theme of ["dark", "paper"]) {
    const themeVars = themeBlock(theme);
    const raw = HUES[theme][`--hue-${key}`];
    if (!raw) continue;
    const hue = resolve(raw, themeVars);
    if (!/^#[0-9a-f]{6}$/i.test(hue)) continue;

    const plate = mixOklab(
      "color-mix(in oklab, var(--page-hue) 10%, var(--bg-surface))",
      themeVars,
      hue
    );
    const inkRaw = HUES[theme][`--plate-ink-${key}`];
    if (!inkRaw) {
      missing.push(`--plate-ink-${key} for ${path} (${theme} theme)`);
      continue;
    }
    const ink = resolve(inkRaw, themeVars);
    if (!/^#[0-9a-f]{6}$/i.test(ink)) {
      missing.push(`--plate-ink-${key} for ${path} (${theme} theme) is not a resolvable hex: ${inkRaw}`);
      continue;
    }

    const onPlate = ratio(hexToRgb(ink), hexToRgb(plate));
    const rawOnPlate = ratio(hexToRgb(hue), hexToRgb(plate));
    console.log(
      `${path.padEnd(16)}${theme.padEnd(7)}${plate.padEnd(10)}${ink.padEnd(10)}` +
        onPlate.toFixed(2).padStart(8) +
        rawOnPlate.toFixed(2).padStart(10) +
        (onPlate < 4.5 ? "  PLATE FAIL" : "")
    );
    if (onPlate < 4.5) {
      failures++;
      console.log(`  ${path} (${theme}) plate ink is ${onPlate.toFixed(2)}:1 on its own plate`);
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
    ? `\nAll text/surface pairs pass WCAG AA (4.5:1), all ${ROUTES.length} page hues pass in both themes, every derived hover and rule token is measured, and every plate ink clears 4.5:1 on its own plate.\n`
    : `\n${failures} check(s) failed.\n`
);
process.exit(failures === 0 ? 0 : 1);
