/**
 * The RYZHE display face: "Rishi Patel" drawn on the ball grid.
 *
 * This is not a font. Each glyph is plotted on a 16-row grid — cap rows 0..15,
 * x-height rows 5..15 — with 3-cell stems, 1-cell hairline bars and angular
 * staircuts, so the letterforms are the same shape the A4 bulbs draw and the
 * portrait's ball screen speaks. The wordmark and the bulb treatment are one
 * drawing: the face renders as bulbs (the hero, A4's one surface) or as solid
 * ink cells, and the same drawing scales to every width — the grid is
 * intrinsic, so the phone reads the same letterforms at its own pitch.
 *
 * Widths are in cells; rows are exactly `width` characters. A cell is one
 * ball; the pitch comes from the render size, so the drawing scales with the
 * h1's own clamp and no new size token is minted.
 */

const G = (width: number, rows: string[]) => ({ width, rows });

export const WORDMARK_ROWS = 16;
/** x-height band: rows 5..15. Caps and ascenders run the full 16. */
export const WORDMARK_X_TOP = 5;

export const wordmarkGlyphs = {
  R: G(12, [
    ".#########..",
    ".###.....##.",
    ".###.....##.",
    ".###.....##.",
    ".###....##..",
    ".###....##..",
    ".###...##...",
    ".########...",
    ".###.###....",
    ".###.###....",
    ".###..##....",
    ".###..##....",
    ".###...##...",
    ".###...##...",
    ".###....##..",
    ".###....##..",
  ]),
  P: G(11, [
    ".#########..",
    ".###.....##.",
    ".###.....##.",
    ".###.....##.",
    ".###....##..",
    ".###....##..",
    ".###...##...",
    ".########...",
    ".###........",
    ".###........",
    ".###........",
    ".###........",
    ".###........",
    ".###........",
    ".###........",
    ".###........",
  ]),
  i: G(3, [
    "...",
    "###",
    "###",
    "...",
    "...",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
  ]),
  s: G(10, [
    "..........",
    "..........",
    "..........",
    "..........",
    "..........",
    "..#######.",
    ".###...##.",
    ".###......",
    ".###......",
    ".#######..",
    ".....###..",
    ".....###..",
    "......###.",
    ".###...##.",
    ".###...##.",
    "..#######.",
  ]),
  h: G(10, [
    "###.......",
    "###.......",
    "###.......",
    "###.......",
    "#########.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
    "###...###.",
  ]),
  a: G(10, [
    "..........",
    "..........",
    "..........",
    "..........",
    "..........",
    ".######...",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".########.",
  ]),
  t: G(9, [
    ".........",
    ".........",
    ".........",
    "..###....",
    "..###....",
    "########.",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
  ]),
  e: G(10, [
    "..........",
    "..........",
    "..........",
    "..........",
    "..........",
    ".########.",
    ".###...##.",
    ".###...##.",
    ".########.",
    ".###......",
    ".###......",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    ".###...##.",
    "..######..",
  ]),
  l: G(3, [
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
    "###",
  ]),
  " ": G(5, [
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
    ".....",
  ]),
} as const;

/** Per-pair extra air in cells (may be negative). */
const pairKern: Record<string, number> = {
  Pa: -1,
};

export interface WordmarkLayout {
  /** One entry per drawn ball: [column, row] in grid cells. */
  cells: Array<[number, number]>;
  /** The drawing's width in cells. */
  width: number;
}

/** Lay a string of the face's own glyphs out on the grid. */
export function layoutWordmark(text: string): WordmarkLayout {
  const cells: Array<[number, number]> = [];
  let x = 0;
  for (let c = 0; c < text.length; c++) {
    const glyph = wordmarkGlyphs[text[c] as keyof typeof wordmarkGlyphs];
    if (!glyph) throw new Error(`wordmark face has no glyph for "${text[c]}"`);
    for (let r = 0; r < WORDMARK_ROWS; r++) {
      const row = glyph.rows[r] ?? "";
      for (let k = 0; k < row.length; k++) {
        if (row[k] === "#") cells.push([x + k, r]);
      }
    }
    x += glyph.width;
    if (c < text.length - 1) x += 1 + (pairKern[`${text[c]}${text[c + 1]}`] ?? 0);
  }
  return { cells, width: x };
}
