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

console.log(
  failures === 0
    ? "\nAll text/surface pairs pass WCAG AA (4.5:1).\n"
    : `\n${failures} pair(s) below 4.5:1.\n`
);
process.exit(failures === 0 ? 0 : 1);
