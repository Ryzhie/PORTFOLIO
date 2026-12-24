#!/usr/bin/env node
/**
 * check:law — the Instrumental editorial archive's law, as a gate.
 *
 * The design law is written in `council/design/direction-v3.md` and the
 * desktop composition ruling. A checklist cannot fail, so this script turns
 * the checkable parts of the law into verdicts. Every check prints PASS, FAIL,
 * REPORT, SKIP or MANUAL, and the process exits 1 on any FAIL.
 *
 * Static checks (no browser):
 *
 *   radius        every `border-radius` resolves to the one squircle, a circle,
 *                 `inherit`, `1px`, or a named seam radius. Prints the
 *                 inventory. The law's own inventory is 50× `var(--radius-card)`,
 *                 8× `50%`, 2× `inherit`, 1× `var(--seam-panel-radius)`, 1×
 *                 `var(--seam-line-radius)`, 1× `1px`.
 *   shadow        every `box-shadow` colour is a token, `color-mix`, or
 *                 `currentColor`; a literal `rgba()` is a failure. The two
 *                 offenders are the page-turn leaf's directional shadow in
 *                 `interaction.css` (not TopSeam — TopSeam's shadows are all
 *                 token-owned), named for removal by the AESTHETE.
 *   cursor        no document-wide `cursor: none`, and `TargetCursor` is not
 *                 mounted outside the desk canvas. The reticle is removed as a
 *                 document-wide pointer; in-canvas feedback only.
 *   backdrop-filter  only the page-edge blur (GradualBlur) may use it. This
 *                 pass is PROVISIONAL: the AESTHETE is re-evaluating whether
 *                 GradualBlur reads as ground depth or as a glass pane.
 *   glass         a class stem containing `glass` may not declare a glass
 *                 treatment (backdrop-filter, glass token, translucent fill,
 *                 specular gradient). The legacy `.gi-glass` name is reported,
 *                 not failed, because its treatment is already flat. Known
 *                 future tightening: once the `--glass-*` token block is
 *                 deleted, `var(--glass-*)` usages become a failure; today
 *                 they are reported, not failed, because a token usage is not
 *                 a treatment.
 *   skeleton      fetch every route's served HTML and fail on a banned
 *                 placeholder label used as structure: `SKELETON:`, `entry
 *                 heading — where a visit starts`, `record line`, `production
 *                 facts`, `the law's variant`, `slot`, `open slot`. The match
 *                 is on an element's own text content being exactly the banned
 *                 string (and its parent's text being the same, so a span
 *                 inside a sentence is not a label), or on a class/attribute
 *                 that marks a placeholder. Prose saying "an open slot" is
 *                 permitted. Needs `BASE`; no browser.
 *
 * Browser checks (need `BASE` and `--browser`):
 *
 *   route-hue     each of the seven routes carries its own `--page-hue`, read
 *                 from the same page as the expected `--hue-<route>` token, in
 *                 both themes. The seven hues must be distinct.
 *   portrait-hue  every chromatic pixel in the portrait region of a 1440
 *                 screenshot, binned by hue; more than 0.5% in 250–310°
 *                 (violet) fails. The face dither ships blue-on-ground.
 *   spine-datum   the 1440 and 1920 column spine: block edges against the four
 *                 datum lines, and section gaps against the 4/8/16/32/64/128
 *                 ladder. The datum maths is the one in
 *                 `scripts/measure-hero-centroid.mjs` (the hero-fold's 1180px
 *                 container, 12 columns, 32px gutters). REPORT by default while
 *                 the desktop layer is rebuilt; pass `--strict-spine` to make
 *                 it a failing gate.
 *   ink-floor     the portrait's mass at 1440 and 1920, dark. The right 45%
 *                 of the frame must be at least 8% ink, and no tested
 *                 horizontal band may read 0.00%. Ink is `r + g + b > 150`:
 *                 that threshold separates the blue balls from the dither
 *                 field's faint texture. At `> 90` the field itself counts and
 *                 the number stops meaning anything (pre-spine 20.01% vs
 *                 spine 16.23% — a 19% difference that looks like nothing;
 *                 at `> 150` it is 9.93% vs 5.43%, the actual finding). The
 *                 mask-fade bands (top 18%, bottom 34% of the plate) are
 *                 excluded from the band test because zero ink there is
 *                 correct work; their fractions are still reported.
 *   contrast      the painted-contrast ratchet (`check:contrast-ratchet`),
 *                 spawned as its own process. `--all` runs it.
 *
 * The dock check is MANUAL and stays manual: "the theme control lives inside
 * the dock, opened on request, never as a permanently-exposed cluster" cannot
 * be made to fail reliably from the DOM without guessing at intent, so it is
 * printed as a checklist item rather than shipped as a check that cannot go
 * red. A check that cannot go red teaches people to trust a green that means
 * nothing.
 *
 * Usage
 *   npm run check:law                       # static only
 *   SELFCHECK=1 npm run check:law           # prove the static checks can fail
 *   BASE=http://127.0.0.1:3141 npm run check:law -- --browser
 *   BASE=http://127.0.0.1:3141 npm run check:law -- --all
 *   BASE=http://127.0.0.1:3141 npm run check:law -- --browser --selfcheck
 *   BASE=http://127.0.0.1:3141 npm run check:law -- --browser --strict-spine
 *
 * Env
 *   BASE       target origin for the served-HTML and browser checks.
 *   SELFCHECK  1 = prove every check can fail on a deliberately broken fixture.
 */
import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const GLOBALS = join(SRC, "app/globals.css");
const DESK = join(SRC, "components/explorations/desk");

const argv = process.argv.slice(2);
const has = (flag) => argv.includes(flag);
const BROWSER = has("--browser") || has("--all");
const CONTRAST = has("--all") || has("--contrast");
const STRICT_SPINE = has("--strict-spine");
const SELFCHECK = has("--selfcheck") || process.env.SELFCHECK === "1";
const JSON_OUT = has("--json");
const BASE = (process.env.BASE || "").replace(/\/$/, "");

/* ── files ───────────────────────────────────────────────────────────────── */

function walk(dir, exts, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, exts, out);
    else if (exts.some((ext) => entry.endsWith(ext))) out.push(full);
  }
  return out;
}

const CSS_FILES = walk(SRC, [".css"]);
const SOURCE_FILES = walk(SRC, [".ts", ".tsx", ".js", ".jsx"]);

/* ── a small CSS reader ────────────────────────────────────────────────────
   The gate needs the selector, the declaration and the line, not a regex over
   a whole file. Comments are blanked with spaces so offsets and line numbers
   survive. At-rules with blocks are walked into; a rule is a prelude and a
   body with no nested braces. */

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, " "));
}

function parseRules(css, base = 0, out = []) {
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open === -1) break;
    const prelude = css.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth += 1;
      else if (css[j] === "}") depth -= 1;
      j += 1;
    }
    const body = css.slice(open + 1, j - 1);
    if (prelude.startsWith("@")) {
      parseRules(body, base + open + 1, out);
    } else if (prelude) {
      out.push({ selector: prelude, body, start: base + i, bodyStart: base + open + 1 });
    }
    i = j;
  }
  return out;
}

function declarations(body) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (ch === ";" && depth === 0) {
      parts.push({ text: body.slice(start, i), offset: start });
      start = i + 1;
    }
  }
  parts.push({ text: body.slice(start), offset: start });
  return parts
    .map(({ text, offset }) => {
      const colon = text.indexOf(":");
      if (colon === -1) return null;
      const lead = text.length - text.trimStart().length;
      return {
        prop: text.slice(0, colon).trim().toLowerCase(),
        value: text.slice(colon + 1).trim(),
        offset: offset + lead,
      };
    })
    .filter(Boolean);
}

const lineOf = (text, offset) => text.slice(0, offset).split("\n").length;
const rel = (file) => relative(ROOT, file);

function readCss(file) {
  const raw = readFileSync(file, "utf8");
  return { file, raw, css: stripComments(raw) };
}

/* ── static checks ───────────────────────────────────────────────────────── */

/* The one radius is `--radius-card` (10px squircle). `50%` is a true circle
   (the dither dots and balls), `inherit` follows a parent, `1px` is the slider
   bar, and the seam's two radii are named tokens. Nothing else may declare a
   radius. */
const RADIUS_VALUE =
  /^(?:var\(--radius-card\)|var\(--ff-r\)|var\(--seam-line-radius\)|var\(--seam-panel-radius\)|var\(--seam-pull-r\)|inherit|0|50%|1px)(?:\s+(?:var\(--radius-card\)|var\(--ff-r\)|var\(--seam-line-radius\)|var\(--seam-panel-radius\)|var\(--seam-pull-r\)|inherit|0|50%|1px))*$/;

export function checkRadius(files) {
  const inventory = new Map();
  const bad = [];
  for (const { file, css } of files) {
    for (const rule of parseRules(css)) {
      for (const d of declarations(rule.body)) {
        if (!/^border(?:-[a-z]+)*-radius$/.test(d.prop)) continue;
        const value = d.value.replace(/\s*!important\s*$/, "").trim();
        inventory.set(value, (inventory.get(value) || 0) + 1);
        if (!RADIUS_VALUE.test(value)) {
          bad.push({ file: rel(file), line: lineOf(css, rule.bodyStart + d.offset), value });
        }
      }
    }
  }
  return { inventory, bad };
}

/* A shadow is owned by the Instrument vocabulary when every colour in it is a
   token, a `color-mix` of tokens, `currentColor`, or `transparent`. A literal
   `rgba()` is a shadow nobody owns. */
function hasLiteralColour(value) {
  if (/(?:rgba?|hsla?)\(|#[0-9a-fA-F]{3,8}\b/.test(value)) return true;
  const stripped = value
    .replace(/var\([^)]*\)/g, "")
    .replace(/color-mix\([^)]*\)/g, "")
    .replace(/currentColor/gi, "");
  return /\b(?:black|white|red|green|blue|gray|grey|silver|maroon|olive|lime|aqua|teal|navy|fuchsia|purple|orange|yellow)\b/i.test(
    stripped
  );
}

export function checkShadow(files) {
  const bad = [];
  let total = 0;
  for (const { file, css } of files) {
    for (const rule of parseRules(css)) {
      for (const d of declarations(rule.body)) {
        if (d.prop !== "box-shadow") continue;
        total += 1;
        const value = d.value.replace(/\s*!important\s*$/, "").trim();
        if (/^none$/i.test(value)) continue;
        if (hasLiteralColour(value)) {
          bad.push({ file: rel(file), line: lineOf(css, rule.bodyStart + d.offset), value });
        }
      }
    }
  }
  return { total, bad };
}

function isDocumentWide(selector) {
  return selector.split(",").some((part) => {
    const base = part
      .trim()
      .replace(/::?[a-z-]+(\([^)]*\))?/gi, "")
      .trim();
    if (!base) return false;
    if (/^(?:html|body|\*|:root)$/.test(base)) return true;
    if (/^(?:html|body)\s+\*/.test(base)) return true;
    if (/^(?:html|body)\b/.test(base)) return true;
    if (/^\*/.test(base)) return true;
    return false;
  });
}

export function checkCursor(cssFiles, sourceFiles) {
  const bad = [];

  for (const { file, css } of cssFiles) {
    for (const rule of parseRules(css)) {
      for (const d of declarations(rule.body)) {
        if (d.prop !== "cursor") continue;
        if (!/^none$/i.test(d.value.replace(/\s*!important\s*$/, "").trim())) continue;
        if (isDocumentWide(rule.selector)) {
          bad.push({
            file: rel(file),
            line: lineOf(css, rule.bodyStart + d.offset),
            kind: "css",
            detail: `${rule.selector.trim()} { cursor: none }`,
          });
        }
      }
    }
  }

  for (const file of sourceFiles) {
    const raw = readFileSync(file, "utf8");
    const lines = raw.split("\n");
    lines.forEach((line, i) => {
      if (!/cursor:\s*none/i.test(line)) return;
      const context = lines.slice(Math.max(0, i - 24), i + 1).join("\n");
      if (/\bhtml\b|\bbody\b|\*/.test(context)) {
        bad.push({
          file: rel(file),
          line: i + 1,
          kind: "js",
          detail: "injected document-wide cursor: none",
        });
      }
    });
  }

  for (const file of sourceFiles) {
    if (file === join(SRC, "components/shell/ShellCursor.tsx")) continue;
    if (file === join(SRC, "components/shell/TargetCursor.jsx")) continue;
    if (file.startsWith(DESK)) continue;
    const raw = readFileSync(file, "utf8");
    const lines = raw.split("\n");
    lines.forEach((line, i) => {
      if (/<ShellCursor\b|<TargetCursor\b/.test(line)) {
        bad.push({
          file: rel(file),
          line: i + 1,
          kind: "mount",
          detail: "mounted outside the desk canvas",
        });
      }
      if (/from\s+["'][^"']*(?:ShellCursor|TargetCursor)["']/.test(line)) {
        bad.push({
          file: rel(file),
          line: i + 1,
          kind: "import",
          detail: "imported outside the desk canvas",
        });
      }
    });
  }

  return { bad };
}

const BACKDROP_ALLOW = new Set([
  join(SRC, "components/shell/GradualBlur.tsx"),
  join(SRC, "components/shell/GradualBlur.css"),
]);

export function checkBackdrop(files) {
  const bad = [];
  let allowed = 0;
  for (const { file, text } of files) {
    const clean = stripComments(text);
    clean.split("\n").forEach((line, i) => {
      if (!/backdrop-filter|backdropFilter/.test(line)) return;
      if (BACKDROP_ALLOW.has(file)) {
        allowed += 1;
        return;
      }
      bad.push({ file: rel(file), line: i + 1, value: line.trim().slice(0, 120) });
    });
  }
  return { allowed, bad };
}

export function checkGlass(cssFiles) {
  const bad = [];
  const reports = [];
  for (const { file, css } of cssFiles) {
    if (file === GLOBALS) continue;
    for (const rule of parseRules(css)) {
      const classes = [...rule.selector.matchAll(/\.([a-zA-Z0-9_-]*glass[a-zA-Z0-9_-]*)/g)].map(
        (m) => m[1]
      );
      if (!classes.length) continue;
      const treatment = [];
      if (/backdrop-filter/.test(rule.body)) treatment.push("backdrop-filter");
      if (/var\(--glass-/.test(rule.body)) treatment.push("glass token");
      if (/background(?:-color)?\s*:[^;]*rgba\([^)]*,\s*0?\.\d+\s*\)/.test(rule.body)) {
        treatment.push("translucent fill");
      }
      if (/background-image\s*:[^;]*linear-gradient\([^;]*rgba\(/.test(rule.body)) {
        treatment.push("specular gradient");
      }
      if (treatment.length) {
        bad.push({
          file: rel(file),
          line: lineOf(css, rule.start),
          selector: rule.selector.replace(/\s+/g, " ").trim(),
          treatment: treatment.join(", "),
        });
      } else {
        reports.push({
          file: rel(file),
          line: lineOf(css, rule.start),
          selector: rule.selector.replace(/\s+/g, " ").trim(),
          note: "legacy class name, flat treatment",
        });
      }
    }
    css.split("\n").forEach((line, i) => {
      if (/var\(--glass-/.test(line)) {
        reports.push({
          file: rel(file),
          line: i + 1,
          selector: "glass token usage",
          note: line.trim().slice(0, 110),
        });
      }
    });
  }
  return { bad, reports };
}

export function checkSkeleton(sourceFiles) {
  const bad = [];
  for (const file of sourceFiles) {
    const raw = readFileSync(file, "utf8");
    raw.split("\n").forEach((line, i) => {
      const hit =
        /\bSKELETON\b/.test(line) ||
        /data-skeleton/.test(line) ||
        /className\s*=\s*["'`][^"'`]*\bskeleton-/.test(line) ||
        />\s*(?:Open slot|Slot|Record line|Entry heading)\s*</.test(line) ||
        /aria-label\s*=\s*["'](?:Open slot|Slot|Record line|Entry heading)["']/.test(line);
      if (hit) bad.push({ file: rel(file), line: i + 1, value: line.trim().slice(0, 120) });
    });
  }
  return { bad };
}

/* ── skeleton labels in the served HTML ────────────────────────────────────
   The law bans the label as structure, not the words in a sentence. The
   served HTML is parsed into elements; an element is a banned label when its
   own text content is exactly one of the banned strings and it is not an
   inline element inside a longer sentence, or when a class or attribute marks
   it as a placeholder. */

const BANNED_LABELS = new Set([
  "SKELETON:",
  "entry heading — where a visit starts",
  "record line",
  "production facts",
  "the law's variant",
  "slot",
  "open slot",
]);

const PLACEHOLDER_MARKERS = new Set([
  "skeleton",
  "slot",
  "record-line",
  "entry-heading",
  "production-facts",
  "law-variant",
]);

const INLINE_TAGS = new Set([
  "span", "em", "strong", "b", "i", "a", "code", "small", "mark", "abbr",
  "time", "sup", "sub", "br", "wbr",
]);

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
  "param", "source", "track", "wbr",
]);

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

function parseHtml(html) {
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const root = { tag: "#root", attrs: {}, children: [], parent: null };
  const stack = [root];
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^<>]*?)?)\/?>/g;
  let last = 0;
  let match;
  const addText = (text) => {
    if (!text) return;
    const parent = stack[stack.length - 1];
    parent.children.push({
      tag: "#text",
      text: decodeEntities(text),
      attrs: {},
      children: [],
      parent,
    });
  };
  while ((match = tagRe.exec(clean))) {
    addText(clean.slice(last, match.index));
    last = tagRe.lastIndex;
    const [full, tag, attrText] = match;
    const name = tag.toLowerCase();
    if (full.startsWith("</")) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tag === name) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const attrs = {};
    const attrRe =
      /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let a;
    while ((a = attrRe.exec(attrText || ""))) {
      attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
    }
    const parent = stack[stack.length - 1];
    const node = { tag: name, attrs, children: [], parent };
    parent.children.push(node);
    if (!full.endsWith("/>") && !VOID_TAGS.has(name)) stack.push(node);
  }
  addText(clean.slice(last));
  return root;
}

function textContent(node) {
  if (node.tag === "#text") return node.text;
  return node.children.map(textContent).join("");
}

function walkElements(node, out = []) {
  if (node.tag !== "#root" && node.tag !== "#text") out.push(node);
  for (const child of node.children) walkElements(child, out);
  return out;
}

export function checkSkeletonServed(html, route) {
  const root = parseHtml(html);
  const bad = [];
  for (const el of walkElements(root)) {
    const text = el.children.map(textContent).join("").replace(/\s+/g, " ").trim();
    const parentText = el.parent ? textContent(el.parent).replace(/\s+/g, " ").trim() : "";
    const inline = INLINE_TAGS.has(el.tag);
    if (BANNED_LABELS.has(text) && (!inline || parentText === text)) {
      bad.push({ route, tag: el.tag, kind: "label", value: text });
    }
    const classes = (el.attrs.class || "").split(/\s+/).filter(Boolean);
    for (const marker of PLACEHOLDER_MARKERS) {
      if (classes.includes(marker)) {
        bad.push({ route, tag: el.tag, kind: `class ${marker}`, value: text.slice(0, 80) });
      }
    }
    if (el.attrs["data-skeleton"] !== undefined) {
      bad.push({ route, tag: el.tag, kind: "data-skeleton", value: text.slice(0, 80) });
    }
  }
  return bad;
}

export async function fetchSkeletonLabels(base, routes) {
  const bad = [];
  const fetched = [];
  for (const [path] of routes) {
    try {
      const res = await fetch(base + path, { redirect: "follow" });
      if (!res.ok) {
        bad.push({ route: path, tag: "-", kind: `HTTP ${res.status}`, value: "route did not load" });
        continue;
      }
      const html = await res.text();
      fetched.push(path);
      bad.push(...checkSkeletonServed(html, path));
    } catch (error) {
      bad.push({ route: path, tag: "-", kind: "fetch failed", value: String(error).slice(0, 80) });
    }
  }
  return { bad, fetched };
}

/* ── pure verdicts ─────────────────────────────────────────────────────────
   The arithmetic is separated from the I/O so the verdict can be tested
   without a browser or a filesystem. Each judge takes the measured rows and
   returns { ok, failures }. */

export function judgeRadius({ inventory, bad }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file}:${b.line}  ${b.value}`),
    inventory,
  };
}

export function judgeShadow({ total, bad }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file}:${b.line}  ${b.value}`),
    total,
  };
}

export function judgeCursor({ bad }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file}:${b.line}  ${b.detail}`),
  };
}

export function judgeBackdrop({ allowed, bad }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file}:${b.line}  ${b.value}`),
    allowed,
  };
}

export function judgeGlass({ bad, reports }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file}:${b.line}  ${b.selector} — ${b.treatment}`),
    reports,
  };
}

export function judgeSkeleton({ bad }) {
  return {
    ok: bad.length === 0,
    failures: bad.map((b) => `${b.file ?? b.route}:${b.line ?? b.tag}  ${b.value}`),
  };
}

export function judgeRouteHue(rows, expectedByTheme) {
  const failures = [];
  for (const row of rows) {
    if (row.page !== row.key) {
      failures.push(`${row.path} ${row.theme}: data-page is "${row.page}", expected "${row.key}"`);
    }
    if (row.applied !== row.expected) {
      failures.push(
        `${row.path} ${row.theme}: --page-hue is ${row.applied}, expected --hue-${row.key} ${row.expected}`
      );
    }
  }
  for (const theme of Object.keys(expectedByTheme)) {
    const seen = new Map();
    for (const [key, value] of expectedByTheme[theme]) {
      if (seen.has(value)) {
        failures.push(
          `${theme}: --hue-${key} equals --hue-${seen.get(value)} (${value}) — the seven hues must be distinct`
        );
      } else {
        seen.set(value, key);
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

export function judgePortraitHue(rows, ceiling = VIOLET_CEILING) {
  const failures = [];
  for (const row of rows) {
    if (row.chromatic === 0) {
      failures.push(`${row.theme}: no chromatic pixels in the portrait region — the plate did not paint`);
    } else if (row.pct > ceiling) {
      failures.push(
        `${row.theme}: ${row.pct.toFixed(2)}% of ${row.chromatic} chromatic pixels in 250–310° (violet) — over the ${ceiling}% ceiling`
      );
    }
  }
  return { ok: failures.length === 0, failures };
}

export function judgeSpine(data, { strict = false } = {}) {
  const failures = [];
  if (data.error) {
    failures.push(data.error);
  } else {
    for (const block of data.blocks) {
      if (!block.leftOn) failures.push(`${block.sel} left edge ${block.left} is not on a datum line`);
      if (!block.rightOn) failures.push(`${block.sel} right edge ${block.right} is not on a datum line`);
    }
    for (const gap of data.offLadder) {
      failures.push(
        `section gap ${gap.gap}px (${gap.from} → ${gap.to}) is off the 4/8/16/32/64/128 ladder`
      );
    }
  }
  return { ok: failures.length === 0, failures, strict };
}

/* ── browser checks ──────────────────────────────────────────────────────── */

const ROUTES = [
  ["/", "home"],
  ["/about", "about"],
  ["/explorations", "explorations"],
  ["/gallery", "gallery"],
  ["/journey", "journey"],
  ["/projects", "projects"],
  ["/socials", "socials"],
];

const THEMES = ["dark", "paper"];

async function newThemedContext(browser, theme, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("ryzhe:theme", t);
      sessionStorage.setItem("ryzhe:boot", "1");
    } catch {
      /* private mode: the theme simply does not survive the reload */
    }
  }, theme);
  return context;
}

async function settleTheme(page, theme) {
  await page
    .waitForFunction((t) => document.documentElement.getAttribute("data-theme") === t, theme, {
      timeout: 15000,
    })
    .catch(() => {});
  await page.waitForTimeout(400);
}

function hueOf(rgb) {
  const match = String(rgb).match(/rgba?\(([^)]+)\)/);
  if (!match) return null;
  const [r, g, b] = match[1].split(",").map((value) => parseFloat(value));
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  if (chroma === 0) return null;
  let hue;
  if (max === r) hue = ((g - b) / chroma) % 6;
  else if (max === g) hue = (b - r) / chroma + 2;
  else hue = (r - g) / chroma + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return Math.round(hue);
}

export async function checkRouteHue(browser, { selfcheck = false } = {}) {
  const selfcheckFailures = [];
  const rows = [];
  const expectedByTheme = { dark: new Map(), paper: new Map() };

  for (const theme of THEMES) {
    const context = await newThemedContext(browser, theme);
    const page = await context.newPage();
    for (const [path, key] of ROUTES) {
      await page.goto(BASE + path, { waitUntil: "load", timeout: 60000 });
      await settleTheme(page, theme);
      await page
        .waitForFunction(() => Boolean(document.documentElement.dataset.page), { timeout: 10000 })
        .catch(() => {});
      const data = await page.evaluate(({ key }) => {
        const probe = document.createElement("span");
        probe.style.position = "absolute";
        probe.style.visibility = "hidden";
        probe.style.pointerEvents = "none";
        document.body.appendChild(probe);
        probe.style.backgroundColor = "var(--page-hue)";
        const applied = getComputedStyle(probe).backgroundColor;
        probe.style.backgroundColor = `var(--hue-${key})`;
        const expected = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { page: document.documentElement.dataset.page, applied, expected };
      }, { key });

      rows.push({ theme, path, key, ...data });
      expectedByTheme[theme].set(key, data.expected);

      if (selfcheck) {
        const injected = await page.evaluate(({ key }) => {
          const probe = document.createElement("span");
          probe.style.position = "absolute";
          probe.style.visibility = "hidden";
          probe.style.setProperty("--page-hue", "rgb(255, 0, 255)");
          document.body.appendChild(probe);
          probe.style.backgroundColor = "var(--page-hue)";
          const applied = getComputedStyle(probe).backgroundColor;
          probe.style.backgroundColor = `var(--hue-${key})`;
          const expected = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return { applied, expected };
        }, { key });
        if (injected.applied === injected.expected) {
          selfcheckFailures.push(`${path} ${theme}: SELFCHECK — injected violet did not change --page-hue`);
        }
      }
    }
    await context.close();
  }

  const verdict = judgeRouteHue(rows, expectedByTheme);
  return { failures: [...verdict.failures, ...selfcheckFailures], rows };
}

const PORTRAIT_CLIP = { x: 700, y: 20, width: 730, height: 740 };
const VIOLET_CEILING = 0.5;

async function portraitHistogram(page, clip) {
  const shot = await page.screenshot({ clip });
  return page.evaluate(async ({ b64 }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let chromatic = 0;
    let violet = 0;
    const bins = new Array(36).fill(0);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      if (chroma < 12) continue;
      let h;
      if (max === r) h = ((g - b) / chroma) % 6;
      else if (max === g) h = (b - r) / chroma + 2;
      else h = (r - g) / chroma + 4;
      h *= 60;
      if (h < 0) h += 360;
      chromatic += 1;
      bins[Math.min(35, Math.floor(h / 10))] += 1;
      if (h >= 250 && h <= 310) violet += 1;
    }
    return { chromatic, violet, bins };
  }, { b64: shot.toString("base64") });
}

export async function checkPortraitHue(browser, { selfcheck = false } = {}) {
  const selfcheckFailures = [];
  const rows = [];

  for (const theme of THEMES) {
    const context = await newThemedContext(browser, theme);
    const page = await context.newPage();
    await page.goto(BASE + "/", { waitUntil: "load", timeout: 60000 });
    await settleTheme(page, theme);
    await page.waitForSelector(".hero-plate canvas, .hero-plate img", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2200);

    const result = await portraitHistogram(page, PORTRAIT_CLIP);
    const pct = result.chromatic ? (result.violet / result.chromatic) * 100 : 0;
    rows.push({ theme, ...result, pct });

    if (selfcheck) {
      await page.evaluate((clip) => {
        const box = document.createElement("div");
        box.id = "__law_selfcheck_violet";
        box.style.cssText = `position:fixed;left:${clip.x}px;top:${clip.y}px;width:${clip.width}px;height:${clip.height}px;background:rgb(160,40,220);z-index:2147483647;pointer-events:none`;
        document.body.appendChild(box);
      }, PORTRAIT_CLIP);
      await page.waitForTimeout(120);
      const injected = await portraitHistogram(page, PORTRAIT_CLIP);
      const injectedPct = injected.chromatic ? (injected.violet / injected.chromatic) * 100 : 0;
      if (injectedPct <= VIOLET_CEILING) {
        selfcheckFailures.push(
          `${theme}: SELFCHECK — injected violet read ${injectedPct.toFixed(2)}%, the check did not fail`
        );
      }
      await page.evaluate(() => document.getElementById("__law_selfcheck_violet")?.remove());
    }

    await context.close();
  }

  const verdict = judgePortraitHue(rows);
  return { failures: [...verdict.failures, ...selfcheckFailures], rows };
}

export async function checkSpine(browser, { strict = false, selfcheck = false } = {}) {
  const failures = [];
  const rows = [];

  for (const [width, height] of [
    [1440, 985],
    [1920, 1080],
  ]) {
    const context = await newThemedContext(browser, "dark", { width, height });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await page.goto(BASE + "/", { waitUntil: "load", timeout: 60000 });
    await settleTheme(page, "dark");
    await page.waitForTimeout(1200);

    const data = await page.evaluate(() => {
      const fold = document.querySelector(".hero-fold");
      if (!fold) return { error: "no .hero-fold" };
      const fr = fold.getBoundingClientRect();
      const foldX = fr.x;
      const foldW = fr.width;
      const containerW = Math.min(1180, foldW);
      const offset = Math.max(0, (foldW - 1180) / 2);
      const col = (containerW - 352) / 12;
      const datum = {
        leftContentEdge: foldX + offset,
        proseLeft: foldX + offset + col + 32,
        proseRight: foldX + offset + 7 * col + 192,
        gutterLeft: foldX + offset + 7 * col + 224,
        gutterRight: foldX + offset + 10 * col + 288,
        rightMarginLeft: foldX + offset + 10 * col + 320,
        rightMarginRight: foldX + offset + containerW,
        col: +col.toFixed(2),
      };
      const near = (a, b) => Math.abs(a - b) <= 1;
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: +r.x.toFixed(1), right: +r.right.toFixed(1), w: +r.width.toFixed(1) };
      };
      const nearest = (x) => {
        let best = null;
        for (const [name, line] of Object.entries(datum)) {
          if (typeof line !== "number") continue;
          const d = Math.abs(x - line);
          if (!best || d < best.d) best = { name, line, d };
        }
        return best;
      };
      const blocks = [];
      const add = (sel, r, leftDatum, rightDatum, rightBleed = false) => {
        if (!r) return;
        blocks.push({
          sel,
          left: r.x,
          right: r.right,
          leftOn: near(r.x, leftDatum),
          rightOn: rightBleed ? r.right >= innerWidth - 1 : near(r.right, rightDatum),
          leftNearest: nearest(r.x),
          rightNearest: nearest(r.right),
          rightBleed,
        });
      };
      add(".hero-copy-block", rect(".hero-copy-block"), datum.proseLeft, datum.proseRight);
      add(".hero-copy-block h1", rect(".hero-copy-block h1"), datum.proseLeft, datum.proseRight);
      add(".hero-intro", rect(".hero-intro"), datum.proseLeft, datum.proseRight);
      add(".hero-plate", rect(".hero-plate"), datum.gutterLeft, datum.rightMarginRight, true);

      const sections = [...document.querySelectorAll("main > *, .thread-scope > section")]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            tag: el.tagName.toLowerCase(),
            cls: (el.className || "").toString().slice(0, 40),
            top: r.top + scrollY,
            bottom: r.bottom + scrollY,
          };
        })
        .sort((a, b) => a.top - b.top);
      const gaps = [];
      for (let i = 1; i < sections.length; i += 1) {
        const gap = Math.round(sections[i].top - sections[i - 1].bottom);
        if (gap > 0) gaps.push({ from: sections[i - 1].cls, to: sections[i].cls, gap });
      }
      const ladder = new Set([0, 4, 8, 16, 32, 64, 128]);
      const offLadder = gaps.filter((g) => !ladder.has(g.gap));
      return { width: innerWidth, height: innerHeight, datum, blocks, gaps, offLadder };
    });

    if (!data.error) {
      const styleId = "law-spine-probe";
      await page.evaluate((id) => {
        const style = document.createElement("style");
        style.id = id;
        style.textContent = "";
        document.head.appendChild(style);
      }, styleId);
      const setHide = async (css) => {
        await page.evaluate(
          ({ id, css }) => {
            document.getElementById(id).textContent = css;
          },
          { id: styleId, css }
        );
        await page.waitForTimeout(80);
      };
      const clip = { x: 0, y: 0, width: data.width, height: data.height };
      const shot = async () => (await page.screenshot({ clip })).toString("base64");
      await setHide(".hero-copy-block{visibility:hidden!important}");
      const portraitShot = await shot();
      await setHide(".hero-plate{visibility:hidden!important}");
      const textShot = await shot();
      await setHide(
        ".hero-copy-block{visibility:hidden!important}.hero-plate{visibility:hidden!important}"
      );
      const groundShot = await shot();
      await setHide("");
      const ink = await page.evaluate(
        async ({ portraitShot, textShot, groundShot, w, h }) => {
          const load = (b64) =>
            new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = reject;
              img.src = "data:image/png;base64," + b64;
            });
          const [p, t, g] = await Promise.all([portraitShot, textShot, groundShot].map(load));
          const draw = (img) => {
            const c = document.createElement("canvas");
            c.width = img.width;
            c.height = img.height;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, c.width, c.height).data;
          };
          const [pp, pt, pg] = [p, t, g].map(draw);
          const lum = (r, g, b) => {
            const ch = (v) => {
              v /= 255;
              return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
            };
            return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
          };
          const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const box = (shot, ground) => {
            let minX = w;
            let maxX = -1;
            let minY = h;
            let maxY = -1;
            for (let y = 0; y < h; y += 1) {
              for (let x = 0; x < w; x += 1) {
                const i = (y * w + x) * 4;
                const a = lum(shot[i], shot[i + 1], shot[i + 2]);
                const b = lum(ground[i], ground[i + 1], ground[i + 2]);
                if (ratio(a, b) - 1 <= 0.01) continue;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
            return maxX < 0 ? null : { minX, maxX, minY, maxY };
          };
          return { text: box(pt, pg), portrait: box(pp, pg) };
        },
        { portraitShot, textShot, groundShot, w: data.width, h: data.height }
      );
      data.ink = ink;
      if (ink.text) {
        const nearestDatum = (x) => {
          let best = null;
          for (const [name, line] of Object.entries(data.datum)) {
            if (typeof line !== "number") continue;
            const d = Math.abs(x - line);
            if (!best || d < best.d) best = { name, line, d };
          }
          return best;
        };
        data.blocks.push({
          sel: "text ink",
          left: ink.text.minX,
          right: ink.text.maxX,
          leftOn: Math.abs(ink.text.minX - data.datum.proseLeft) <= 1,
          rightOn: true,
          leftNearest: nearestDatum(ink.text.minX),
          rightNearest: nearestDatum(ink.text.maxX),
        });
      }
    }

    const verdict = judgeSpine(data, { strict });
    failures.push(...verdict.failures.map((f) => `${width}: ${f}`));
    rows.push({ width, ...data });

    if (selfcheck) {
      const injected = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.id = "__law_selfcheck_offset";
        probe.style.cssText = "position:absolute;left:13px;top:0;width:40px;height:40px";
        document.body.appendChild(probe);
        const r = probe.getBoundingClientRect();
        probe.remove();
        return { left: r.left };
      });
      if (injected.left === 0) failures.push(`${width}: SELFCHECK — injected free offset did not move`);
    }

    await context.close();
  }

  return { failures, rows };
}

/* ── ink floor (A10) ───────────────────────────────────────────────────────
   The datum test cannot see mass, and mass is what makes an anchor an anchor.
   The spine build halved the composition's ink (portrait 9.93% → 5.43% at
   1440, lower third 1.37% → 0.00%) while every datum check passed. This is
   the gate that sees the emptiness.

   Ink is `r + g + b > 150`, measured on a dark 1440×985 and 1920×1080
   screenshot at DPR 1 with the rail excluded (x ≥ 150). The portrait region
   is the right 45% of the frame. Bands are six horizontal slices; a band is
   excluded from the fail condition only when it lies entirely inside the
   plate's mask-fade (top 18%, bottom 34%), because zero ink there is the mask
   doing its job. The excluded bands' fractions are still printed. */

const INK_THRESHOLD = 150;
const INK_FLOOR = 8;
const RAIL_EXCLUDE = 150;
const MASK_FADE_TOP = 0.18;
const MASK_FADE_BOTTOM = 0.34;
const INK_BANDS = 6;

export function judgeInkFloor(rows, { floor = INK_FLOOR } = {}) {
  const failures = [];
  for (const row of rows) {
    if (row.portrait.pct < floor) {
      failures.push(
        `${row.width}: portrait ink ${row.portrait.pct.toFixed(2)}% — under the ${floor}% floor`
      );
    }
    for (const band of row.bands) {
      if (band.excluded) continue;
      if (band.pct === 0) {
        failures.push(`${row.width}: band ${band.index} (y ${band.y0}–${band.y1}) reads 0.00% ink`);
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

export async function checkInkFloor(browser, { selfcheck = false } = {}) {
  const failures = [];
  const rows = [];

  for (const [width, height] of [
    [1440, 985],
    [1920, 1080],
  ]) {
    const context = await newThemedContext(browser, "dark", { width, height });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await page.goto(BASE + "/", { waitUntil: "load", timeout: 60000 });
    await settleTheme(page, "dark");
    await page.waitForSelector(".hero-plate canvas, .hero-plate img", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2200);

    const measure = async () => {
      const shot = await page.screenshot({ clip: { x: 0, y: 0, width, height } });
      return page.evaluate(
        async ({ b64, width, height, inkThreshold, rail, fadeTop, fadeBottom, bandCount }) => {
          const img = new Image();
          img.src = "data:image/png;base64," + b64;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const inkAt = (x, y) => {
            const i = (y * canvas.width + x) * 4;
            return data[i] + data[i + 1] + data[i + 2] > inkThreshold;
          };
          const portraitX = Math.floor(width * 0.55);
          let portraitInk = 0;
          let portraitTotal = 0;
          for (let y = 0; y < height; y += 1) {
            for (let x = portraitX; x < width; x += 1) {
              portraitTotal += 1;
              if (inkAt(x, y)) portraitInk += 1;
            }
          }
          const bands = [];
          const bandH = height / bandCount;
          for (let b = 0; b < bandCount; b += 1) {
            const y0 = Math.floor(b * bandH);
            const y1 = Math.floor((b + 1) * bandH);
            const excluded = y1 <= height * fadeTop || y0 >= height * (1 - fadeBottom);
            let ink = 0;
            let total = 0;
            for (let y = y0; y < y1; y += 1) {
              for (let x = rail; x < width; x += 1) {
                total += 1;
                if (inkAt(x, y)) ink += 1;
              }
            }
            bands.push({
              index: b,
              y0,
              y1,
              ink,
              total,
              pct: total ? (ink / total) * 100 : 0,
              excluded,
            });
          }
          return {
            portrait: {
              ink: portraitInk,
              total: portraitTotal,
              pct: (portraitInk / portraitTotal) * 100,
            },
            bands,
          };
        },
        {
          b64: shot.toString("base64"),
          width,
          height,
          inkThreshold: INK_THRESHOLD,
          rail: RAIL_EXCLUDE,
          fadeTop: MASK_FADE_TOP,
          fadeBottom: MASK_FADE_BOTTOM,
          bandCount: INK_BANDS,
        }
      );
    };

    const result = await measure();
    rows.push({ width, height, ...result });
    const verdict = judgeInkFloor([{ width, ...result }]);
    failures.push(...verdict.failures);

    if (selfcheck) {
      await page.evaluate(
        ({ width, height }) => {
          const box = document.createElement("div");
          box.id = "__law_selfcheck_ink";
          box.style.cssText = `position:fixed;left:${Math.floor(width * 0.55)}px;top:0;width:${width}px;height:${height}px;background:#000;z-index:2147483647;pointer-events:none`;
          document.body.appendChild(box);
        },
        { width, height }
      );
      await page.waitForTimeout(120);
      const injected = await measure();
      if (injected.portrait.pct >= INK_FLOOR) {
        failures.push(
          `${width}: SELFCHECK — blacked-out portrait still read ${injected.portrait.pct.toFixed(2)}% ink`
        );
      }
      await page.evaluate(() => document.getElementById("__law_selfcheck_ink")?.remove());

      const tested = result.bands.find((band) => !band.excluded);
      if (tested) {
        await page.evaluate(
          ({ y0, y1, width }) => {
            const box = document.createElement("div");
            box.id = "__law_selfcheck_band";
            box.style.cssText = `position:fixed;left:0;top:${y0}px;width:${width}px;height:${y1 - y0}px;background:#000;z-index:2147483647;pointer-events:none`;
            document.body.appendChild(box);
          },
          { y0: tested.y0, y1: tested.y1, width }
        );
        await page.waitForTimeout(120);
        const injectedBand = await measure();
        const band = injectedBand.bands.find((b) => b.index === tested.index);
        if (band && band.pct !== 0) {
          failures.push(
            `${width}: SELFCHECK — blacked-out band ${tested.index} still read ${band.pct.toFixed(2)}% ink`
          );
        }
        await page.evaluate(() => document.getElementById("__law_selfcheck_band")?.remove());
      }
    }

    await context.close();
  }

  return { failures, rows };
}

function checkContrast() {
  const res = spawnSync(process.execPath, [join(ROOT, "scripts/check-contrast-ratchet.mjs")], {
    cwd: ROOT,
    env: { ...process.env, BASE },
    encoding: "utf8",
    timeout: 20 * 60 * 1000,
  });
  const out = `${res.stdout || ""}${res.stderr || ""}`;
  const verdict =
    out
      .split("\n")
      .filter((line) => /check:contrast-ratchet —/.test(line))
      .pop() || "(no verdict line)";
  const table = out
    .split("\n")
    .filter((line) => /^\s{2}(?:route|\/)/.test(line));
  return { ok: res.status === 0, verdict, table, out };
}

/* ── reporting ───────────────────────────────────────────────────────────── */

const results = [];
function record(name, status, lines = [], failures = 0) {
  results.push({ name, status, lines, failures });
}

function printResults(mode) {
  if (JSON_OUT) {
    console.log(JSON.stringify({ mode, results }, null, 2));
    return;
  }
  console.log(`\ncheck:law — the Instrumental editorial archive (${mode})\n`);
  const width = Math.max(...results.map((r) => r.name.length));
  for (const r of results) {
    console.log(`  ${r.status.padEnd(6)}  ${r.name.padEnd(width)}  ${r.lines[0] || ""}`);
    for (const line of r.lines.slice(1)) console.log(`          ${" ".repeat(width)}  ${line}`);
  }
  const failures = results.reduce((n, r) => n + r.failures, 0);
  console.log("");
  if (failures) {
    console.error(`check:law — ${failures} failure(s)\n`);
  } else {
    console.log("check:law — clean.\n");
  }
}

/* ── static run ──────────────────────────────────────────────────────────── */

async function runStatic(files = null) {
  const cssFiles = files?.css ?? CSS_FILES.map(readCss);
  const sourceFiles = files?.source ?? SOURCE_FILES;

  const radius = judgeRadius(checkRadius(cssFiles));
  if (!radius.ok) {
    record(
      "radius",
      "FAIL",
      [
        `${radius.failures.length} radius value(s) outside the token set`,
        ...radius.failures.slice(0, 12),
      ],
      radius.failures.length
    );
  } else {
    const inventory = [...radius.inventory.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([value, count]) => `${count}× ${value}`)
      .join(", ");
    record("radius", "PASS", [inventory || "no border-radius declarations"]);
  }

  const shadow = judgeShadow(checkShadow(cssFiles));
  if (!shadow.ok) {
    record(
      "shadow",
      "FAIL",
      [
        `${shadow.failures.length} literal shadow(s) of ${shadow.total}`,
        ...shadow.failures.slice(0, 12),
      ],
      shadow.failures.length
    );
  } else {
    record("shadow", "PASS", [`${shadow.total} box-shadow declaration(s), all token-owned`]);
  }

  const cursor = judgeCursor(checkCursor(cssFiles, sourceFiles));
  if (!cursor.ok) {
    record(
      "cursor",
      "FAIL",
      [
        `${cursor.failures.length} document-wide cursor finding(s)`,
        ...cursor.failures.slice(0, 12),
      ],
      cursor.failures.length
    );
  } else {
    record("cursor", "PASS", ["no document-wide cursor: none; TargetCursor is desk-scoped"]);
  }

  const backdrop = judgeBackdrop(
    checkBackdrop([
      ...cssFiles.map(({ file, raw }) => ({ file, text: raw })),
      ...sourceFiles.map((file) => ({ file, text: readFileSync(file, "utf8") })),
    ])
  );
  if (!backdrop.ok) {
    record(
      "backdrop-filter",
      "FAIL",
      [
        `${backdrop.failures.length} backdrop-filter use(s) outside the page-edge blur`,
        ...backdrop.failures.slice(0, 12),
      ],
      backdrop.failures.length
    );
  } else {
    record("backdrop-filter", "PASS", [
      `${backdrop.allowed} use(s), all in GradualBlur — provisional: GradualBlur is re-evaluated as ground vs glass`,
    ]);
  }

  const glass = judgeGlass(checkGlass(cssFiles));
  if (!glass.ok) {
    record(
      "glass",
      "FAIL",
      [
        `${glass.failures.length} glass treatment(s) on a glass class stem`,
        ...glass.failures.slice(0, 12),
      ],
      glass.failures.length
    );
  } else {
    const legacy = glass.reports.filter((r) => r.note === "legacy class name, flat treatment");
    const tokens = glass.reports.filter((r) => r.selector === "glass token usage");
    record("glass", "PASS", [
      `0 glass treatment(s)${legacy.length ? `; ${legacy.length} legacy class name(s) reported` : ""}${tokens.length ? `; ${tokens.length} glass token usage(s) reported (future tightening: fail once the token block is deleted)` : ""}`,
      ...legacy.slice(0, 4).map((r) => `${r.file}:${r.line}  ${r.selector} — ${r.note}`),
      ...tokens.slice(0, 4).map((r) => `${r.file}:${r.line}  ${r.note}`),
    ]);
  }

  const sourceSkeleton = checkSkeleton(sourceFiles);
  const served = BASE ? await fetchSkeletonLabels(BASE, ROUTES) : { bad: [], fetched: [] };
  const skeletonFailures = [
    ...sourceSkeleton.bad.map((b) => `${b.file}:${b.line}  ${b.value}`),
    ...served.bad.map((b) => `${b.route} <${b.tag}>  ${b.kind}: ${b.value}`),
  ];
  if (skeletonFailures.length) {
    record(
      "skeleton",
      "FAIL",
      [`${skeletonFailures.length} structural skeleton label(s)`, ...skeletonFailures.slice(0, 12)],
      skeletonFailures.length
    );
  } else {
    record("skeleton", "PASS", [
      BASE
        ? `0 structural labels in ${served.fetched.length} served route(s); prose 'open slot' is permitted`
        : "0 structural labels in source; served-HTML check skipped (set BASE)",
    ]);
  }
}

/* ── selfcheck ───────────────────────────────────────────────────────────── */

async function runStaticSelfcheck() {
  const synthetic = [
    {
      file: "synthetic.css",
      css: stripComments(`
        .bad-radius { border-radius: 7px; }
        .bad-shadow { box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5); }
        html, html * { cursor: none !important; }
        .glass-card { backdrop-filter: blur(4px); background: rgba(255, 255, 255, 0.1); }
      `),
    },
  ];
  const radius = checkRadius(synthetic);
  const shadow = checkShadow(synthetic);
  const cursor = checkCursor(synthetic, []);
  const backdrop = checkBackdrop([{ file: "synthetic.css", text: synthetic[0].css }]);
  const glass = checkGlass(synthetic);
  const skeletonServed = checkSkeletonServed(
    `
      <p>each one carries an open slot for the write-up</p>
      <p>open slot</p>
      <div class="slot">x</div>
      <div><span>SKELETON:</span></div>
    `,
    "/synthetic"
  );
  const routeHue = judgeRouteHue(
    [
      {
        path: "/synthetic",
        theme: "dark",
        key: "home",
        page: "home",
        applied: "rgb(255, 0, 255)",
        expected: "rgb(76, 141, 255)",
      },
    ],
    { dark: new Map([["home", "rgb(76, 141, 255)"]]) }
  );
  const portrait = judgePortraitHue([{ theme: "dark", chromatic: 1000, violet: 100, pct: 10 }]);
  const spine = judgeSpine({
    blocks: [{ sel: ".synthetic", left: 13, right: 40, leftOn: false, rightOn: false }],
    offLadder: [{ from: "a", to: "b", gap: 48 }],
  });
  const inkFloor = judgeInkFloor([
    {
      width: 1440,
      portrait: { pct: 5 },
      bands: [{ index: 1, y0: 0, y1: 100, pct: 0, excluded: false }],
    },
  ]);
  const { judge: judgeContrast } = await import("./check-contrast-ratchet.mjs");
  const contrast = judgeContrast(
    [
      {
        route: "/",
        width: 1440,
        theme: "dark",
        runs: 10,
        below45: 1,
        below3: 0,
        chrome: 0,
        unpainted: 0,
        drift: 0,
        worst: 3.2,
        nonTextProbes: 0,
        nonTextBelow3: 0,
      },
    ],
    { paper: {} }
  );
  const checks = [
    ["radius", radius.bad.length > 0],
    ["shadow", shadow.bad.length > 0],
    ["cursor", cursor.bad.length > 0],
    ["backdrop-filter", backdrop.bad.length > 0],
    ["glass", glass.bad.length > 0],
    ["skeleton (served)", skeletonServed.length > 0],
    ["route-hue", !routeHue.ok],
    ["portrait-hue", !portrait.ok],
    ["spine-datum", !spine.ok],
    ["ink-floor", !inkFloor.ok],
    ["contrast-ratchet", contrast.failures.length > 0],
  ];
  const missed = checks.filter(([, ok]) => !ok).map(([name]) => name);
  if (missed.length) {
    record("selfcheck", "FAIL", [`checks did not flag: ${missed.join(", ")}`], missed.length);
  } else {
    record("selfcheck", "PASS", [
      "synthetic radius, shadow, cursor, backdrop-filter, glass, served skeleton, route-hue, portrait-hue, spine-datum, ink-floor and contrast-ratchet all flagged",
    ]);
  }
}

/* ── main ────────────────────────────────────────────────────────────────── */

async function main() {
  await runStatic();
  if (SELFCHECK) await runStaticSelfcheck();

  if (BROWSER) {
    if (!BASE) {
      record("browser", "SKIP", ["BASE is unset — set BASE=http://127.0.0.1:<port> and pass --browser"]);
    } else {
      const { chromium } = await import("playwright");
      const browser = await chromium.launch({ args: ["--use-angle=gl"] });

      const routeHue = await checkRouteHue(browser, { selfcheck: SELFCHECK });
      if (routeHue.failures.length) {
        record(
          "route-hue",
          "FAIL",
          [`${routeHue.failures.length} route-hue finding(s)`, ...routeHue.failures.slice(0, 12)],
          routeHue.failures.length
        );
      } else {
        record("route-hue", "PASS", [
          `${ROUTES.length} routes × ${THEMES.length} themes; seven distinct hues per theme`,
          ...routeHue.rows.map((row) => {
            const applied = hueOf(row.applied);
            const expected = hueOf(row.expected);
            return `${row.path} ${row.theme}: ${applied}° vs --hue-${row.key} ${expected}°`;
          }),
        ]);
      }

      const portrait = await checkPortraitHue(browser, { selfcheck: SELFCHECK });
      if (portrait.failures.length) {
        record(
          "portrait-hue",
          "FAIL",
          [`${portrait.failures.length} portrait-hue finding(s)`, ...portrait.failures.slice(0, 12)],
          portrait.failures.length
        );
      } else {
        record(
          "portrait-hue",
          "PASS",
          portrait.rows.map((row) => {
            const top = row.bins
              .map((count, index) => ({ index, count }))
              .sort((a, b) => b.count - a.count)
              .slice(0, 3)
              .map(
                ({ index, count }) =>
                  `${index * 10}–${index * 10 + 10}° ${((count / row.chromatic) * 100).toFixed(1)}%`
              )
              .join(", ");
            return `${row.theme}: ${row.pct.toFixed(2)}% violet of ${row.chromatic.toLocaleString()} chromatic pixels; top bins ${top}`;
          })
        );
      }

      const ink = await checkInkFloor(browser, { selfcheck: SELFCHECK });
      if (ink.failures.length) {
        record(
          "ink-floor",
          "FAIL",
          [`${ink.failures.length} ink-floor finding(s)`, ...ink.failures.slice(0, 12)],
          ink.failures.length
        );
      } else {
        record(
          "ink-floor",
          "PASS",
          ink.rows.map((row) => {
            const tested = row.bands.filter((band) => !band.excluded);
            const min = tested.length ? Math.min(...tested.map((band) => band.pct)) : 0;
            const bands = row.bands
              .map(
                (band) =>
                  `band ${band.index} ${band.pct.toFixed(2)}%${band.excluded ? " (mask-fade, excluded)" : ""}`
              )
              .join(", ");
            return `${row.width}: portrait ${row.portrait.pct.toFixed(2)}%, min tested band ${min.toFixed(2)}%; ${bands}`;
          })
        );
      }

      const spine = await checkSpine(browser, { strict: STRICT_SPINE, selfcheck: SELFCHECK });
      const inkLines = spine.rows.flatMap((row) => {
        const datum = row.datum;
        const datumLine = `datums left ${datum.leftContentEdge.toFixed(1)}, prose ${datum.proseLeft.toFixed(1)}..${datum.proseRight.toFixed(1)}, gutter ${datum.gutterLeft.toFixed(1)}..${datum.gutterRight.toFixed(1)}, right ${datum.rightMarginLeft.toFixed(1)}..${datum.rightMarginRight.toFixed(1)}`;
        const blockLines = row.blocks.map((block) => {
          const left = block.leftNearest
            ? `${block.left} (${block.leftNearest.d.toFixed(1)}px from ${block.leftNearest.name})`
            : `${block.left} (no datum)`;
          const right = block.rightBleed
            ? `${block.right} (bleeds to viewport edge)`
            : block.rightNearest
              ? `${block.right} (${block.rightNearest.d.toFixed(1)}px from ${block.rightNearest.name})`
              : `${block.right} (no datum)`;
          return `  ${block.sel} left ${left}, right ${right}`;
        });
        const text = row.ink?.text ? `${row.ink.text.minX}..${row.ink.text.maxX}` : "none";
        const portrait = row.ink?.portrait
          ? `${row.ink.portrait.minX}..${row.ink.portrait.maxX}`
          : "none";
        return [
          `${row.width}: ${datumLine}`,
          ...blockLines,
          `  ink boxes: text ${text}, portrait ${portrait}`,
        ];
      });
      if (spine.failures.length && STRICT_SPINE) {
        record(
          "spine-datum",
          "FAIL",
          [
            `${spine.failures.length} spine finding(s)`,
            ...spine.failures.slice(0, 12),
            ...inkLines,
          ],
          spine.failures.length
        );
      } else if (spine.failures.length) {
        record("spine-datum", "REPORT", [
          `${spine.failures.length} finding(s); REPORT until the desktop layer lands (--strict-spine to fail)`,
          ...spine.failures.slice(0, 8),
          ...inkLines,
        ]);
      } else {
        record("spine-datum", "PASS", [
          "every block edge on a datum line; every section gap on the ladder",
          ...inkLines,
        ]);
      }

      await browser.close();
    }
  } else {
    record("route-hue", "SKIP", ["needs a browser (--browser with BASE)"]);
    record("portrait-hue", "SKIP", ["needs a browser (--browser with BASE)"]);
    record("spine-datum", "SKIP", ["needs a browser (--browser with BASE)"]);
    record("ink-floor", "SKIP", ["needs a browser (--browser with BASE)"]);
  }

  if (CONTRAST) {
    if (!BASE) {
      record("contrast-ratchet", "SKIP", ["BASE is unset — the ratchet needs a server"]);
    } else {
      const contrast = checkContrast();
      record(
        "contrast-ratchet",
        contrast.ok ? "PASS" : "FAIL",
        [contrast.verdict, ...contrast.table],
        contrast.ok ? 0 : 1
      );
    }
  } else {
    record("contrast-ratchet", "SKIP", ["needs a browser (--all with BASE)"]);
  }

  record("dock", "MANUAL", [
    "theme control lives inside the dock, opened on request; no permanently-exposed cluster",
  ]);

  printResults(BROWSER ? (CONTRAST ? "static + browser + contrast" : "static + browser") : "static");
  const failures = results.reduce((n, r) => n + r.failures, 0);
  process.exit(failures ? 1 : 0);
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) {
  main().catch((error) => {
    console.error(`check:law — crashed: ${error?.stack || error}`);
    process.exit(2);
  });
}
