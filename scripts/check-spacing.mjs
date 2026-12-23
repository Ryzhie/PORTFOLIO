#!/usr/bin/env node
/**
 * check:spacing — the co-located half of the closed spacing set.
 *
 * `check:tokens` reads class names and the token file; it cannot see a
 * `padding: 5px` written inside a component stylesheet (its own header names
 * co-located CSS as its blind spot). This gate walks every component
 * stylesheet's margin, padding and gap declarations — the rhythm values — and
 * fails on any authored pixel value outside the six spacing steps
 * (4/8/16/32/64/128).
 *
 * What passes, each with its reason:
 *   - 0px                     no spacing is not a spacing
 *   - 1px, 2px                below the first step they read as hairline gaps,
 *                             not rhythm (debug panels, inlaid hairlines)
 *   - negative px             optical pulls: a thumb nudged off its track, a
 *                             panel slid out of reach; placement, not rhythm
 *   - values with var()/calc() derived from sizes or tokens, not chosen
 *   - the named exemptions below — each one is a debt with an owner, and the
 *     line names it. When the owning batch lands, delete the line; the gate
 *     then holds the rule without help.
 *
 * `globals.css` is exempt by design: it is the file the rule is defined in.
 * Position offsets (top/left/right/bottom) are out of scope: they belong to
 * optical alignment, which is judged on the rendered page, not by grep.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("../src", import.meta.url).pathname;
const STEPS = new Set(["0px", "1px", "2px", "4px", "8px", "16px", "32px", "64px", "128px"]);
const PROPS = /^(margin|padding|gap|row-gap|column-gap)[a-z-]*$/;

/* Debts with an owner. Each line: file, value, why it exists, who owns it. */
const EXEMPT = new Set([
  // The book's foot sits inside a perspective row: the board plane recedes,
  // so the feet land 12px above the row's edge. Scene geometry, not rhythm.
  "components/library/bookshelf.css|12",
  // The empty-slot copy clears the receding board plane. Scene geometry.
  "components/library/bookshelf.css|40",
  // The question column = the thread system's own node (8px) + gap (16px).
  // Derived alignment; 16 or 32 alone would break the column it aligns to.
  "components/home/home.css|24",
  // The metal mark's 8px footprint is built from a 2px core + 3px bleed —
  // size construction for a drawn dot, not rhythm spacing.
  "app/(site)/journey/_components/reflective.css|3",
  // Drawer panel padding — owned by swarm/mobile-chrome (the menu key batch).
  // Move it to a step when that batch lands and delete this line.
  "components/shell/shell.css|24",
  // Article sidebar's fallback item gap — the essay-TOC area is owned by
  // swarm/emil-slop. Set the fallback to a step there and delete this line.
  "components/writing/reactbits/LineSidebar.css|20",
]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (name.endsWith(".css")) out.push(p);
  }
  return out;
}

const files = walk(ROOT).filter((f) => !f.endsWith("globals.css"));
const failures = [];
let checked = 0;

for (const file of files) {
  const rel = relative(ROOT, file);
  const css = readFileSync(file, "utf8");
  for (const m of css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)) {
    const prop = m[1];
    if (!PROPS.test(prop)) continue;
    for (const raw of m[2].split(/\s+/)) {
      const v = raw.trim();
      const px = v.match(/^(-?)(\d+(?:\.\d+)?)px$/);
      if (!px) continue;
      checked++;
      const sign = px[1] ? "-" : "";
      if (sign === "-") continue;
      if (STEPS.has(v)) continue;
      if (EXEMPT.has(`${rel}|${px[2]}`)) continue;
      failures.push(`${rel}: ${prop}: ${v}`);
    }
  }
}

if (failures.length) {
  console.error(`check:spacing — FAIL. Off-scale rhythm values (steps: 4/8/16/32/64/128):`);
  for (const f of failures) console.error("  " + f);
  console.error("Every exemption must be a named line in EXEMPT with its owner.");
  process.exit(1);
}
console.log(`check:spacing — clean. ${checked} spacing values across ${files.length} stylesheets hold the six steps.`);
