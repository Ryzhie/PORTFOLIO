import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { PlatePalette } from "@/shaders/neuform-isolated/NeuformCraftEffects";

/**
 * The engraved certificate's palette, read from the site's own token file —
 * the plate carries no colour literals of its own, so a theme change in
 * globals.css is the plate's theme change too.
 *
 * Server-only: the values are parsed from src/app/globals.css at build and
 * request time and handed to the plate as serializable props. Six tokens are
 * read (--bg-canvas, --bg-surface, --border-strong, --text-ink,
 * --text-muted, --plate-ink-journey); everything else is derived: the sheet
 * gradient's ±5% companions, the rgb triples the canvas needs, the plate
 * light's sheen and the engraved lines' dark-mode boost. If a token moves or
 * a block disappears, the build fails loud rather than serving a guessed
 * palette.
 */

type ThemeName = "dark" | "paper";

const CSS_PATH = join(process.cwd(), "src", "app", "globals.css");

type Rgb = [number, number, number];

function extractVars(css: string, theme: ThemeName): Map<string, string> {
  const vars = new Map<string, string>();
  const marker = new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{`, "g");
  let match: RegExpExecArray | null;
  while ((match = marker.exec(css))) {
    const start = match.index + match[0].length;
    let depth = 1;
    let cursor = start;
    while (cursor < css.length && depth > 0) {
      const character = css[cursor];
      if (character === "{") depth += 1;
      else if (character === "}") depth -= 1;
      cursor += 1;
    }
    const body = css.slice(start, cursor - 1);
    for (const declaration of body.split(";")) {
      const hit = declaration.match(/--([a-z-]+)\s*:\s*([^\n]+)/);
      if (hit) vars.set(hit[1], hit[2].trim());
    }
  }
  return vars;
}

function hexToRgb(value: string): Rgb {
  const clean = value.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`plate-tokens: not a hex colour: ${value}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: Rgb): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

/** A positive amount travels each channel toward white, a negative toward black. */
function shade([r, g, b]: Rgb, amount: number): Rgb {
  const travel = (value: number) =>
    amount >= 0 ? value + (255 - value) * amount : value * (1 + amount);
  return [travel(r), travel(g), travel(b)];
}

/* The plate light's sheen and the engraved lines' dark-mode boost: authored
   numbers from the port, not token colours (the sheen is white on ink, the
   authored cream sheen on paper; the boost holds the lines' authored delta
   on the dark sheet). */
const PLATE_LIGHT: Record<ThemeName, { rgb: string; alpha: number }> = {
  dark: { rgb: "255,255,255", alpha: 0.05 },
  paper: { rgb: "255,252,240", alpha: 0.85 },
};

const LINE_BOOST: Record<ThemeName, number> = {
  /* On the dark sheet the authored alphas land HOT (the low-luminance sheet
     lifts the blended lines well past the cream sheet's ~2.3:1 read); 0.66
     re-tunes them to the authored delta, measured in sRGB compositing. */
  dark: 0.66,
  paper: 1,
};

function buildPalette(theme: ThemeName, vars: Map<string, string>): PlatePalette {
  const need = (name: string) => {
    const value = vars.get(name);
    if (!value) {
      throw new Error(`plate-tokens: --${name} missing for the ${theme} theme`);
    }
    return value;
  };
  const sheet = need("bg-surface");
  const sheetRgb = hexToRgb(sheet);
  const hi = shade(sheetRgb, 0.05);
  const lo = shade(sheetRgb, -0.05);
  return {
    ground: need("bg-canvas"),
    sheet,
    sheetHi: rgbToHex(hi),
    sheetLo: rgbToHex(lo),
    edge: need("border-strong"),
    ink: need("text-ink"),
    muted: need("text-muted"),
    accent: need("plate-ink-journey"),
    inkRgb: hexToRgb(need("text-ink")).join(","),
    sheetRgb: sheetRgb.join(","),
    sheetHiRgb: hi.join(","),
    lightRgb: PLATE_LIGHT[theme].rgb,
    lightAlpha: PLATE_LIGHT[theme].alpha,
    boost: LINE_BOOST[theme],
  };
}

function readPalettes(): Record<ThemeName, PlatePalette> {
  const css = readFileSync(CSS_PATH, "utf8");
  return {
    dark: buildPalette("dark", extractVars(css, "dark")),
    paper: buildPalette("paper", extractVars(css, "paper")),
  };
}

export const PLATE_PALETTES: Record<ThemeName, PlatePalette> = readPalettes();
