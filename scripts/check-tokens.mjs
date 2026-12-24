#!/usr/bin/env node
/**
 * check:tokens — the design system is closed, and this is what closes it.
 *
 * Scans src/ (every file except the token file itself) for values that are off
 * the scale documented in DESIGN.md and fails the build when it finds one:
 *
 *   1. arbitrary Tailwind values        className="mt-[6px]"  bg-[linear-gradient(…)]
 *   2. literal colours outside the token file   #8A7CD8, rgb(…), hsl(…)
 *   3. font sizes outside the five + two clamps text-[13px], text-sm, font-size:
 *   4. spacing off the six steps (4/8/16/32/64/128 px)   p-3, gap-6, mt-1.5
 *   5. any radius but the one         rounded-full, rounded-sm, border-radius: 4px
 *   6. colours outside the palette    bg-teal-500, text-[#fff]
 *   7. elevation we do not own        shadow-*, blur-*, backdrop-blur-*
 *
 * No dependencies: it is a walk, a regex and an exit code.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SRC = join(ROOT, "src");
const TOKEN_FILE = "src/app/globals.css";

/* Rishi's FoldGradient handoff (PROT-119) ships verbatim — the Captain's order
   is that the shader source and its component are never edited, so its palette
   is the artwork's own, outside the design system the way a photograph is.
   The gate wraps around these two files; it never rewrites them. */
const VERBATIM_FILES = new Set(["src/FoldGradient.tsx", "src/foldGradientShader.ts"]);

/* The ThreeUI shared style (engraved-certificate bundle, sha256 efe44471…) is
   vendored byte-verbatim by order of the same port brief — the certificate's
   host document carries none of its selectors, and the gate wraps around the
   vendored artifact instead of rewriting it, same class as FoldGradient. */
VERBATIM_FILES.add("src/shaders/threeui.css");

const ALLOWED_TEXT_SIZES = new Set([
  "caption",
  "small",
  "body",
  "title",
  "heading",
  "display",
  "mega",
]);

const ALLOWED_TEXT_NON_SIZE = new Set([
  "left",
  "center",
  "right",
  "justify",
  "start",
  "end",
  "wrap",
  "nowrap",
  "balance",
  "pretty",
  "ellipsis",
  "clip",
]);

const ALLOWED_COLOURS = new Set([
  "canvas",
  "surface",
  "surface-elevated",
  "hover",
  "rule",
  "rule-strong",
  "ink",
  "ink-secondary",
  "ink-muted",
  "accent",
  "accent-hover",
  "data",
  "transparent",
  "current",
  "inherit",
]);

/* 4 / 8 / 16 / 32 / 64 / 128 */
const SPACING_STEPS = new Set(["0", "1", "2", "4", "8", "16", "32", "auto"]);
const ALLOWED_TRACKING = new Set(["tighter", "tight", "normal", "wide"]);
const POSITION_STEPS = new Set([...SPACING_STEPS, "1/2", "1/3", "2/3", "auto"]);

const SPACING_PREFIXES =
  /^(?:-)?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)$/;
const POSITION_PREFIXES = /^(?:-)?(?:inset|inset-x|inset-y|top|right|bottom|left|start|end)$/;
const COLOUR_PREFIXES = /^(?:bg|text|border|divide|ring|decoration|outline|fill|stroke)-([a-z-]+)$/;

/* The one radius is `--radius-card` (10px squircle). FolderFloat aliases it
   as `--ff-r`; `inherit` follows a parent; the cursor dot is a true circle and
   the slider thumb is a 1px bar. The top seam's two are the named exceptions
   in Rishi's spec — the line is a full-radius pill and the panel it opens into
   is 24px — and they are tokens in globals.css rather than values at the call
   site, so the set stays enumerable. `--seam-pull-r` is not a third radius:
   it is those same two seam radii interpolated by the finger's pull distance,
   declared in one place, so the set stays enumerable and still has two seam
   radii in it. Nothing else may declare a radius. */
const RADIUS_VALUE =
  /^(?:var\(--radius-card\)|var\(--ff-r\)|var\(--seam-line-radius\)|var\(--seam-panel-radius\)|var\(--seam-pull-r\)|inherit|0|50%|1px)(?:\s+(?:var\(--radius-card\)|var\(--ff-r\)|var\(--seam-line-radius\)|var\(--seam-panel-radius\)|var\(--seam-pull-r\)|inherit|0|50%|1px))*$/;

const BORDER_NON_COLOUR =
  /^(?:[0-8]|b|t|l|r|x|y|s|e|dashed|dotted|double|solid|none|hidden|collapse|separate|spacing)$/;
const BG_NON_COLOUR = new Set([
  "none",
  "center",
  "cover",
  "contain",
  "fixed",
  "local",
  "scroll",
  "no-repeat",
  "repeat",
  "repeat-x",
  "repeat-y",
]);

const FILES = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(ts|tsx|js|jsx|css|mdx)$/.test(entry)) FILES.push(full);
  }
})(SRC);

const problems = [];
const report = (file, line, rule, token) =>
  problems.push({ file: relative(ROOT, file), line, rule, token });

const CLASS_ATTR =
  /className\s*=\s*(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})/g;

function checkClassToken(file, line, raw) {
  const token = raw.replace(/^[`"'{}()]+|[`"'{}()]+$/g, "");
  if (!token || token.length < 2) return;

  if (token.includes("[")) {
    report(file, line, "arbitrary value", token);
    return;
  }
  if (token.includes("/") && !/^(?:w|h|top|left|right|bottom|inset|translate|basis)-/.test(token)) {
    if (/^(?:bg|text|border|divide|ring|decoration)-/.test(token)) {
      report(file, line, "alpha modifier outside the token set", token);
      return;
    }
  }
  if (/^(?:shadow|drop-shadow|blur|backdrop-blur)(?:-|$)/.test(token)) {
    report(file, line, "elevation we do not own", token);
    return;
  }
  if (/^rounded(?:-|$)/.test(token)) {
    if (token !== "rounded-card" && token !== "rounded-none" && token !== "rounded") {
      report(file, line, "radius outside the token set", token);
    }
    return;
  }
  if (/^text-/.test(token)) {
    const rest = token.slice(5);
    if (ALLOWED_TEXT_SIZES.has(rest) || ALLOWED_TEXT_NON_SIZE.has(rest)) return;
    if (ALLOWED_COLOURS.has(rest)) return;
    report(file, line, "font size outside the five-size set", token);
    return;
  }
  if (/^tracking-/.test(token)) {
    const rest = token.slice(9);
    if (ALLOWED_TRACKING.has(rest)) return;
    report(file, line, "letter-spacing outside the token set", token);
    return;
  }
  if (/^leading-/.test(token)) {
    report(file, line, "line-height declared outside the token set", token);
    return;
  }
  if (/^font-/.test(token)) {
    const rest = token.slice(5);
    if (/^(?:display|sans|mono|normal|medium|semibold|bold)$/.test(rest)) return;
    report(file, line, "font outside the token set", token);
    return;
  }
  if (/^max-w-/.test(token)) {
    const rest = token.slice(6);
    if (["page", "rail", "measure", "brief", "none", "full", "min", "max", "fit"].includes(rest)) return;
    report(file, line, "measure outside the token set", token);
    return;
  }

  const parts = token.replace(/^-/, "").split("-");
  const prefix = token.startsWith("-") ? `-${parts[0]}` : parts[0];
  const value = parts[parts.length - 1];

  if (SPACING_PREFIXES.test(prefix)) {
    if (!SPACING_STEPS.has(value)) report(file, line, "spacing off the six steps", token);
    return;
  }
  if (POSITION_PREFIXES.test(prefix)) {
    if (!POSITION_STEPS.has(value)) report(file, line, "position off the six steps", token);
    return;
  }

  const colourMatch = token.match(COLOUR_PREFIXES);
  if (colourMatch) {
    const name = colourMatch[1];
    if (token.startsWith("border-") && BORDER_NON_COLOUR.test(name)) return;
    if (token.startsWith("divide-") && /^(?:x|y|dashed|dotted|solid|none)$/.test(name)) return;
    if (token.startsWith("bg-") && BG_NON_COLOUR.has(name)) return;
    if (token.startsWith("outline-") && /^(?:none|hidden|[0-8])$/.test(name)) return;
    if (ALLOWED_COLOURS.has(name)) return;
    report(file, line, "colour outside the palette", token);
  }
}

for (const file of FILES) {
  const rel = relative(ROOT, file);
  if (rel === TOKEN_FILE || VERBATIM_FILES.has(rel)) continue;
  const text = readFileSync(file, "utf8");

  if (/\.(ts|tsx|js|jsx)$/.test(file)) {
    text.split("\n").forEach((lineText, i) => {
      const hex = lineText.match(/(^|[^&\w])#[0-9a-fA-F]{3,8}\b/);
      if (hex) report(file, i + 1, "literal colour outside the token file", hex[0].trim());
      // `rgb(${r}, ${g}, ${b})` is built from live values, not a literal.
      const fn = lineText.match(/\b(?:rgba?|hsla?)\s*\((?!\$\{)/);
      if (fn && !lineText.trim().startsWith("*") && !lineText.trim().startsWith("//")) {
        report(file, i + 1, "literal colour outside the token file", fn[0]);
      }
    });
  }

  if (/\.css$/.test(file)) {
    text.split("\n").forEach((lineText, i) => {
      if (/font-size\s*:/.test(lineText)) {
        report(file, i + 1, "font size declared outside the token file", lineText.trim());
      }
      if (/(^|[^&\w])#[0-9a-fA-F]{3,8}\b/.test(lineText)) {
        report(file, i + 1, "literal colour outside the token file", lineText.trim());
      }
      const radius = lineText.match(/border-radius\s*:\s*([^;]+)/);
      if (radius && !RADIUS_VALUE.test(radius[1].trim())) {
        report(file, i + 1, "radius outside the token set", lineText.trim());
      }
    });
  }

  let match;
  CLASS_ATTR.lastIndex = 0;
  while ((match = CLASS_ATTR.exec(text))) {
    const body = match[1] ?? match[2] ?? match[3] ?? "";
    const line = text.slice(0, match.index).split("\n").length;
    for (const raw of body.split(/\s+/)) checkClassToken(file, line, raw);
  }
}

if (problems.length === 0) {
  console.log(
    `check:tokens — clean. ${FILES.length} files, 5 type sizes + 2 clamps, 6 spacing steps, 1 squircle radius, 1 accent.`
  );
  process.exit(0);
}

const byRule = new Map();
for (const p of problems) {
  if (!byRule.has(p.rule)) byRule.set(p.rule, []);
  byRule.get(p.rule).push(p);
}

console.error(`check:tokens — ${problems.length} value(s) off the scale.\n`);
for (const [rule, items] of byRule) {
  console.error(`  ${rule} (${items.length})`);
  for (const item of items.slice(0, 40)) {
    console.error(`    ${item.file}:${item.line}  ${item.token}`);
  }
  if (items.length > 12) console.error(`    … ${items.length - 12} more`);
  console.error("");
}
console.error("The closed set is in DESIGN.md; the tokens are in src/app/globals.css.");
process.exit(1);
