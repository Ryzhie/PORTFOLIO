import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The token board's one authority: `src/app/globals.css` itself.
 *
 * The board never restates a value. The file is parsed at build time, the two
 * theme blocks are collected separately, and the board prints what the site
 * actually ships — so a value that changes in the token file changes on the
 * board in the same build, and a value the board shows is by construction a
 * value the checker enforces.
 */

type Vars = Record<string, string>;

interface ThemeBlock {
  paper: boolean;
  body: string;
}

/** Walks the stylesheet and returns every top-level block with its selector. */
function blocks(css: string): ThemeBlock[] {
  const found: ThemeBlock[] = [];
  let index = 0;
  while (index < css.length) {
    const open = css.indexOf("{", index);
    if (open === -1) break;
    const selectorStart = css.lastIndexOf("}", open) + 1;
    const selector = css
      .slice(selectorStart, open)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .trim();
    let depth = 1;
    let cursor = open + 1;
    while (cursor < css.length && depth > 0) {
      const char = css[cursor];
      if (char === "{") depth += 1;
      else if (char === "}") depth -= 1;
      cursor += 1;
    }
    if (selector && !selector.startsWith("@")) {
      found.push({
        paper: selector.includes('[data-theme="paper"]'),
        body: css.slice(open + 1, cursor - 1),
      });
    }
    index = cursor;
  }
  return found;
}

function parseVars(body: string): Vars {
  const vars: Vars = {};
  for (const match of body.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;{}]+);/g)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

export interface TokenThemes {
  dark: Vars;
  paper: Vars;
}

/** The two themes' custom properties, exactly as globals.css declares them. */
export function readTokenThemes(): TokenThemes {
  const css = readFileSync(
    join(process.cwd(), "src/app/globals.css"),
    "utf8",
  );
  const dark: Vars = {};
  const paper: Vars = {};
  for (const block of blocks(css)) {
    const vars = parseVars(block.body);
    const target = block.paper ? paper : dark;
    for (const [name, value] of Object.entries(vars)) {
      /* Later declarations win, as the cascade would resolve them. */
      target[name] = value;
    }
  }
  return { dark, paper };
}

/** The surface, ink and signal slots the boards print, in table order. */
export const COLOR_SLOTS: Array<{ var: string; label: string }> = [
  { var: "--bg-canvas", label: "canvas" },
  { var: "--bg-surface", label: "surface" },
  { var: "--bg-elevated", label: "surface-elevated" },
  { var: "--bg-hover", label: "hover" },
  { var: "--border-rule", label: "rule" },
  { var: "--border-strong", label: "rule-strong" },
  { var: "--text-ink", label: "ink" },
  { var: "--text-secondary", label: "ink-secondary" },
  { var: "--text-muted", label: "ink-muted" },
  { var: "--color-signal", label: "accent" },
  { var: "--color-signal-hover", label: "accent-hover" },
  { var: "--accent-data", label: "data" },
  { var: "--text-on-signal", label: "on-signal" },
  { var: "--annot", label: "annot" },
];

/** The page hues and their plate inks. */
export const PAGE_HUES: Array<{ var: string; ink: string; label: string }> = [
  { var: "--hue-home", ink: "--plate-ink-home", label: "home — cobalt" },
  { var: "--hue-about", ink: "--plate-ink-about", label: "about — ochre" },
  { var: "--hue-projects", ink: "--plate-ink-projects", label: "projects — cyan" },
  { var: "--hue-explorations", ink: "--plate-ink-explorations", label: "explorations — moss" },
  { var: "--hue-gallery", ink: "--plate-ink-gallery", label: "gallery — rose" },
  { var: "--hue-journey", ink: "--plate-ink-journey", label: "journey — slate" },
  { var: "--hue-socials", ink: "--plate-ink-socials", label: "socials — blue" },
];
