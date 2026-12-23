/**
 * The fold field's palette, derived from the page's own hue.
 *
 * One rule, applied to every master page except the home:
 *
 *   complement(hue) = the page hue rotated 180° in OKLCH, with its own
 *   lightness and chroma kept. Three stops are then taken from that hue at
 *   descending lightness (dark theme) or ascending (paper), and the deep tint
 *   is the complement turned a further −30° for the shadowed folds.
 *
 * Nothing here invents a colour. The hue comes from `--page-hue` — the single
 * slot every route selects with `data-page` in globals.css — so a page that
 * changes its hue changes its field with it, and the seven per-page hues stay
 * the only colours on the site. The home is deliberately absent from this
 * rule: it keeps Rishi's own palette and props, untouched.
 *
 * The derivation is checkable from outside: the wrapper publishes the three
 * stops as `--fold-stop-1..3`, so a gate can read them back and confirm the
 * hue sits 180° from `--page-hue` without re-implementing this file.
 */

type Theme = "dark" | "paper";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

/**
 * Whatever the browser resolved a token to → [r, g, b] in 0–1. Both shapes are
 * parsed generically: digits pulled from the paren form, or a hex word read as
 * a number. No colour is written here — the values always come from the token
 * file through getComputedStyle, which is what keeps this file inside the
 * closed design set.
 */
function parseColour(value: string): [number, number, number] | null {
  const v = value.trim();
  if (!v) return null;
  const paren = v.match(/[a-z]*\(([^)]+)\)/i);
  if (paren) {
    const parts = paren[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3) return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
  }
  const word = v.replace(/^[^0-9a-f]+/i, "").replace(/[^0-9a-f]/gi, "");
  if (word.length === 6 || word.length === 8) {
    const n = parseInt(word.slice(0, 6), 16);
    if (!Number.isNaN(n)) return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  return null;
}

function toOklch(rgb: [number, number, number]) {
  const [r, g, b] = rgb.map(srgbToLinear);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.hypot(a, bb);
  const h = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return { L, C, h };
}

function fromOklch(L: number, C: number, h: number): string {
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const bb = C * Math.sin(rad);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bb;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const hex = (v: number) =>
    Math.round(clamp01(linearToSrgb(clamp01(v))) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** A token as the browser resolved it — the only way a colour enters this file. */
export function readToken(name: string): string {
  if (typeof window === "undefined") return "";
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export interface FoldPalette {
  colors: [string, string, string];
  bgColor: string;
  shadowColor: string;
  softness: number;
  saturation: number;
  zoom: number;
  speed: number;
  /** the hue the derivation started from and the complement it produced, in degrees */
  sourceHue: number;
  complementHue: number;
}

export function complementPalette(pageHue: string, ground: string, theme: Theme): FoldPalette {
  // The accent is the registered initial value of `--page-hue`, in OKLCH: a
  // route with no hue of its own still gets a field in RYZHE's colour.
  const rgb = parseColour(pageHue);
  const { L: Lg, C: Cg } = toOklch(parseColour(ground) ?? [0, 0, 0]);
  const { C, h } = rgb ? toOklch(rgb) : { C: 0.14, h: 292 };
  const complementHue = (h + 180) % 360;
  const deepHue = (complementHue + 330) % 360;
  const chroma = Math.min(C, 0.16);

  const stops: [number, number][] =
    theme === "dark"
      ? [
          [0.26, chroma * 0.95],
          [0.4, chroma * 0.85],
          [0.52, chroma * 0.65],
        ]
      : [
          [0.7, chroma * 0.55],
          [0.8, chroma * 0.5],
          [0.88, chroma * 0.4],
        ];

  return {
    colors: stops.map(([L, c]) => fromOklch(L, c, complementHue)) as [string, string, string],
    // The field's own ground is the page's ground, held at the complement's hue
    // with almost no chroma: the art sits in the page rather than on a slab.
    bgColor: fromOklch(Lg, Math.min(Cg, 0.015), complementHue),
    shadowColor: fromOklch(
      theme === "dark" ? Math.min(0.9, Lg + 0.13) : Math.max(0.1, Lg - 0.07),
      chroma * 0.7,
      deepHue
    ),
    softness: theme === "dark" ? 1.5 : 1.6,
    saturation: 0.9,
    zoom: theme === "dark" ? 12 : 13,
    /** a third of the lead speed: the field is atmosphere here, not the subject */
    speed: 0.35,
    sourceHue: h,
    complementHue,
  };
}
