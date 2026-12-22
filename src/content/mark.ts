/**
 * The RYZHE mark: Rishi's signature monogram, traced from the supplied
 * hand-drawn artwork to stroked centre-lines. Twelve open paths, drawn once at
 * natural pen weight and never filled, so the mark inherits `currentColor` and
 * one copy works on dark and on paper.
 *
 * The geometry is the trace, not a redrawing: the wobble in these curves is the
 * hand that made the mark. Do not tidy it, and do not re-key the numbers --
 * regenerate from the source artwork instead. `public/ryzhe-mark.svg` carries
 * the same paths; keep the two in step.
 */
export const markViewBox = "0 0 416 337" as const;

export const markStrokes = [
  "M282.8 4.0C279.8 7.9 276.7 12.7 273.8 15.8C270.8 18.9 270.0 17.6 265.2 22.6C260.5 27.6 251.9 37.3 245.2 45.8C238.5 54.2 231.3 65.4 225.0 73.4C218.7 81.4 218.8 79.4 207.5 93.7C196.2 107.9 171.5 140.0 157.2 158.8C142.9 177.6 141.2 178.5 121.6 206.6C101.9 234.7 53.5 306.8 39.2 327.4C25.0 348.0 37.6 329.2 36.1 330.0C34.6 330.8 32.1 331.5 30.0 332.2",
  "M172.8 88.0C173.7 88.3 175.3 88.1 175.5 88.9C175.8 89.7 177.1 88.6 174.5 92.8C171.9 97.0 165.8 105.0 159.8 114.2C153.8 123.4 146.5 135.1 138.6 147.9C130.8 160.7 124.4 170.9 112.7 191.2C100.9 211.5 81.3 247.3 67.9 269.6C54.6 291.9 38.9 314.8 32.7 325.0C26.5 335.2 31.4 328.8 30.8 330.7",
  "M411.8 38.0C389.0 53.5 361.8 71.8 343.6 84.6C325.3 97.3 313.7 106.0 302.4 114.5C291.2 123.0 287.7 125.9 276.2 135.7C264.7 145.5 241.7 166.2 233.3 173.3C224.9 180.3 227.5 176.4 225.7 177.8C223.8 179.2 223.3 180.4 222.1 181.7",
  "M145.8 22.0C144.5 23.0 143.4 23.2 141.9 24.9C140.4 26.6 142.0 26.4 136.9 32.2C131.9 38.0 121.6 49.2 111.6 59.7C101.5 70.1 87.9 83.5 76.6 94.7C65.3 105.8 52.7 118.2 43.7 126.5C34.8 134.8 26.7 140.7 22.9 144.5C19.1 148.2 21.7 147.5 20.7 148.8C19.7 150.1 18.2 150.8 17.0 152.1C15.9 153.3 16.2 154.5 14.0 156.4C11.9 158.3 7.3 161.0 4.0 163.2",
  "M131.2 29.0C117.3 36.4 107.5 40.9 89.4 51.1C71.3 61.3 33.8 82.9 22.5 90.1C11.2 97.3 21.8 85.5 21.8 94.4C21.7 103.4 22.1 127.3 22.2 143.8",
  "M272.8 17.5C272.2 19.4 279.0 8.4 271.0 23.3C263.0 38.2 234.7 89.4 224.8 107.1C214.8 124.8 216.4 122.0 211.6 129.7C206.8 137.4 198.9 148.6 196.1 153.3C193.3 157.9 195.2 156.2 194.8 157.7",
  "M167.8 90.5C141.1 101.8 111.1 114.2 87.8 124.4C64.5 134.6 38.9 146.8 28.0 151.6C17.2 156.3 24.4 152.5 22.6 153.0",
  "M250.8 110.0C249.8 111.4 250.8 111.7 247.8 114.3C244.9 116.9 240.9 118.9 233.2 125.7C225.5 132.5 207.9 149.6 201.4 155.2C195.0 160.8 196.3 157.8 194.3 159.4C192.4 161.1 191.3 163.1 189.8 164.9",
  "M21.8 224.0C21.7 202.7 21.9 172.3 21.7 160.0C21.6 147.7 21.1 153.3 20.8 150.0",
  "M248.2 115.0C248.0 116.9 250.9 111.2 247.4 120.6C243.9 130.1 230.8 162.5 227.3 171.8C223.8 181.1 226.6 174.9 226.2 176.4",
  "M286.2 79.0C277.3 79.5 268.3 80.0 259.4 80.5",
  "M186.2 59.0C178.3 60.6 170.3 62.3 162.3 64.0",
] as const;

/**
 * Two weights, and the difference is optical rather than stylistic. `drawn` is
 * the pen as it appears on paper (about 0.9% of the mark's height) and is the
 * right weight once the mark is 120px tall or more. Below that a faithful
 * hairline lands under a device pixel and the mark turns to mist, so small
 * placements lift the stroke to roughly one CSS pixel.
 */
export const markWeights = {
  /** The pen as drawn: for the mark at 240px wide and up. */
  drawn: 2.9,
  /** Half the optical lift: 120-240px wide. */
  medium: 5.4,
  /** Under 120px wide the stroke has to reach a device pixel or the mark fogs. */
  display: 12,
} as const;

/**
 * The layered wordmark: the name set in type, the mark written behind it. The
 * offset is a share of the word's own size rather than a fixed distance, so the
 * doubling scales — at the header's 20px it is -2px/-2.5px, at the hero's 120px
 * it is -12px/-15px — and always reads as a misregistered print, not a blur.
 * The strengths differ because a 1.3:1 step off the canvas is texture: the mark
 * only reads as handwriting at about 18%, and the hero has room to carry more.
 */
export const ghostMark = {
  offsetEm: { x: -0.1, y: -0.125 },
  opacity: { header: 0.18, hero: 0.26 },
} as const;
