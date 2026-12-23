/*
 * The fold's per-page palette — derived, never hand-picked.
 *
 * Every master page shows the same FoldGradient shader Rishi handed over;
 * off the home page the art goes quieter and slower and its five colour
 * stops are DERIVED from that page's own hue token (`--page-hue`, the seven
 * values `globals.css` measures). No literal colour lives here: a stop is a
 * transform of the one hue the page already owns, so a page's field is
 * always in conversation with its own accent rather than decorated by one
 * imported colour.
 *
 * The rule (one sentence: walk the hue from its deep shade to its
 * complement, cap the chroma, and land the theme's ground under it):
 *
 *   Given the page hue as OKLCH (L, C, h) with C capped at 0.085:
 *     the five stops, in the shader's low → high field order, sit at
 *       dark theme — (0.16, .90C, h) (0.33, .95C, h+10°) (0.56, .80C, h+20°)
 *                     (0.27, C,    h−50°) (0.80, .90C, h+180°)
 *       paper theme — (0.970, .55C, h) (0.945, .70C, h+10°) (0.915, .80C, h+20°)
 *                     (0.955, .60C, h−50°) (0.820, .85C, h+180°)
 *     and the sheet gaps take the theme's own canvas (`--bg-canvas`), so the
 *     field's dark gaps in the dark theme and its paper gaps on paper are
 *     the page's ground itself — the art merges into the page instead of
 *     sitting on it.
 *
 *   The last stop is the complement (h + 180°) at high lightness: only the
 *   brightest sheet edges reach it, which is what makes the field read as
 *   complementary to the page rather than painted in it. The fourth stop
 *   steps back off the ramp (his own palette dips dark before its hottest
 *   stop; the shape is kept). On paper every stop stays light enough that
 *   near-black ink never lands on a dark sheet — the failure that put cream
 *   plates behind the home's body in the first place cannot recur on any
 *   other page, because the palette cannot go there.
 *
 *   `shadowColor` is one step of the hue above the ground, so shadowed sheet
 *   edges carry the page's tint instead of grey. The drape angle drifts
 *   per page by a documented amount of the hue's own angle
 *   (`52 + (h mod 24) − 12` degrees), so no two masters share the same
 *   framing while all of them stay in the shader's family.
 *
 * The home page takes none of this: it renders Rishi's own five stops and
 * prop values exactly as handed over (the lead look), with only the scrim
 * and the shell around them.
 */

import type { FoldGradientProps } from "@/FoldGradient";

type RGB = [number, number, number];

const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const linearToSrgb = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055;

function parseColor(value: string): RGB {
  const v = value.trim();
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) return m[1].split(/[, ]+/).slice(0, 3).map((x) => parseFloat(x)) as RGB;
  return [0, 0, 0];
}

function toHex([r, g, b]: RGB): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.round(Math.min(1, Math.max(0, linearToSrgb(v))) * 255))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function toOklab([r, g, b]: RGB): [number, number, number] {
  const lr = srgbToLinear(r / 255), lg = srgbToLinear(g / 255), lb = srgbToLinear(b / 255);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab(L: number, a: number, b: number): RGB {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/* Chroma cap: an atmosphere, not a poster. The home's vivid handoff stays
   the one loud surface in the system. */
const MAX_C = 0.085;

/* [L, chroma factor, hue offset in degrees] per stop, in the shader's low →
   high field order — the table the comment above documents. */
const DARK_STOPS: [number, number, number][] = [
  [0.16, 0.9, 0], [0.33, 0.95, 10], [0.56, 0.8, 20], [0.27, 1.0, -50], [0.8, 0.9, 180],
];
const PAPER_STOPS: [number, number, number][] = [
  [0.97, 0.55, 0], [0.945, 0.7, 10], [0.915, 0.8, 20], [0.955, 0.6, -50], [0.82, 0.85, 180],
];

/* Rishi's per-page dial table, verbatim (10:40 ruling). First number: the
   field dial — the art layer's opacity, applied in CSS from `data-dials`.
   Second: the complement dial — how much of the +180° complement stop the
   page's palette carries (leak-only everywhere; 1.0 only on the home, which
   runs his handoff palette and takes none of this). The home's third value,
   "medium", is his field's own speed: 0.7, between the quiet pages' 0.4
   and the handoff's full 1.0. */
export const DIALS: Record<string, { field: number; comp: number; speed: number }> = {
  home: { field: 1, comp: 1, speed: 0.7 },
  about: { field: 0.45, comp: 0.6, speed: 0.4 },
  explorations: { field: 0.5, comp: 0.7, speed: 0.4 },
  gallery: { field: 0.28, comp: 0.45, speed: 0.4 },
  journey: { field: 0.22, comp: 0.35, speed: 0.4 },
  projects: { field: 0.4, comp: 0.55, speed: 0.4 },
  socials: { field: 0.55, comp: 0.5, speed: 0.4 },
};

export interface FoldConfig {
  key: string;
  paper: boolean;
  hue: string;
  ground: string;
  /** The five derived stops (dark → hot). */
  colors: string[];
  bgColor: string;
  shadowColor: string;
  softness: number;
  saturation: number;
  rotation: number;
  zoom: number;
  /** Animation speed of the quiet field; the home keeps the handoff's 1. */
  speed: number;
  props: FoldGradientProps;
}

export function foldConfigFor(key: string, hue: string, ground: string, paper: boolean): FoldConfig {
  const [L, a, b] = toOklab(parseColor(hue));
  const chroma = Math.min(Math.hypot(a, b), MAX_C);
  const angle = (Math.atan2(b, a) * 180) / Math.PI;
  const at = (Lx: number, cf: number, deg: number): string => {
    const rad = ((angle + deg) * Math.PI) / 180;
    return toHex(fromOklab(Lx, Math.cos(rad) * cf * chroma, Math.sin(rad) * cf * chroma));
  };
  const table = paper ? PAPER_STOPS : DARK_STOPS;
  const comp = DIALS[key]?.comp ?? 0.5;
  /* The complement is leak-only: the dial pulls the last stop's lightness
     toward the field's own mid lightness and its chroma down, so a low dial
     leaves a trace of the complement at the brightest sheet edges and 1.0
     is the full +180°. (Home never reaches here — it runs the handoff.) */
  const [cl, ccf, cdeg] = table[4];
  const midL = (table[0][0] + table[1][0] + table[2][0] + table[3][0]) / 4;
  const compStop: [number, number, number] = [midL * (1 - comp) + cl * comp, ccf * comp, cdeg];
  const scaled = [...table.slice(0, 4), compStop];
  const colors = scaled.map(([Lx, cf, deg]) => at(Lx, cf, deg));
  const shadow = paper ? at(0.9, 0.4, 10) : at(0.22, 0.5, 0);

  const props: FoldGradientProps = {
    colors,
    bgColor: ground,
    shadowColor: shadow,
    softness: 1.6,
    saturation: 0.55,
    rotation: 52 + (Math.round(angle) % 24) - 12,
    zoom: 12,
    ribbon: 0,
    ribbonWidth: 1,
  };

  const speed = DIALS[key]?.speed ?? 0.4;
  return { key, paper, hue, ground, colors, bgColor: ground, shadowColor: shadow, softness: 1.6, saturation: 0.55, rotation: props.rotation as number, zoom: 12, speed, props };
}
