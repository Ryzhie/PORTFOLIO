/**
 * The RYZHE mark: Rishi's signature monogram, traced from the supplied
 * hand-drawn artwork to stroked centre-lines.
 *
 * It is one pen stroke, so it is one path. The first trace of the artwork broke
 * the line wherever the pen crossed itself or the skeleton branched, and those
 * breaks made the mark read as fragments instead of a signature: the pen never
 * lifted, so neither does the path. Crossings are lines passing through other
 * lines and turns are cusps in the same line, so nothing needs to be closed up.
 *
 * The geometry is the trace, not a redrawing: the wobble in these curves is the
 * hand that made the mark. Do not tidy it, and do not re-key the numbers --
 * regenerate from the source artwork instead. `public/ryzhe-mark.svg` carries the
 * same paths; keep the two in step.
 *
 * The two accent dashes are marks of the pen. The pen did lift for those, so they
 * stay separate paths, and they are deliberate.
 */
export const markViewBox = "0 0 416 337" as const;

export const markStrokes = [
  // The gesture: one pen stroke, stem to far tip.
  "M21.5 224.7C21.5 213.4 21.5 202.1 21.5 190.7C21.5 179.5 21.6 168.2 21.5 156.7" +
    "C21.3 144 21.5 135.1 21.5 122.7C21.5 111.8 21.5 100.6 21.5 89.7C21.5 90.2 21.5 90.7 21.5 91.2" +
    "C21.7 90.8 22 90.5 22.2 90.1C32.1 84.6 41.9 78.9 51.7 73.2C61.5 67.5 71.3 61.7 81.1 56.1" +
    "C90.9 50.4 100.8 44.8 110.8 39.5C120.8 34.2 131 29.1 141.3 24.4C141.3 24.4 141.4 24.3 141.4 24.3" +
    "C143.2 23.2 144.9 22.1 146.6 21C145.3 22.4 144.1 23.8 142.8 25.3C135.5 34.2 128.1 42.3 120.2 50.6" +
    "C112.3 58.8 104.3 66.9 96.4 75C88.4 83.1 80.3 91 72 98.8C63.7 106.7 55.7 114.7 47.6 122.5" +
    "C39.5 130.4 30.6 137.8 22.8 145.8C18.2 150.7 14.6 155.8 9.1 159.7C7.5 160.9 5.7 161.9 3.7 163" +
    "C3.6 163.2 3.4 163.5 3.3 163.7C3.5 163.3 3.7 162.9 3.9 162.5C7.5 160.1 11.4 158.2 15.4 156.6" +
    "C26 152.1 36.4 147.8 46.6 143.1C56.9 138.4 67.2 133.7 77.6 129.1C88 124.6 98.4 120.2 108.9 115.8" +
    "C119.4 111.5 129.9 107.2 140.3 102.8C150.7 98.3 161.1 93.8 171.4 88.9C172.8 88.2 174.3 87.5 175.8 86.8" +
    "C176.5 86.6 177.3 86.5 178 86.3C177.9 87.1 177.8 87.8 177.6 88.5C171 97.8 164.7 107.2 158.4 116.7" +
    "C152.2 126.2 146.1 135.7 140.2 145.4C134.3 155 128.4 164.8 122.7 174.5C116.9 184.3 111.2 194.2 105.6 204" +
    "C99.9 213.9 94.3 223.7 88.7 233.6C83.1 243.4 77.4 253.3 71.6 263.1C65.9 272.9 60.1 282.6 54.1 292.2" +
    "C48.1 301.8 42 311.4 35.6 320.8C33.2 324.3 30.8 327.8 28.4 331.3C28.3 332.1 28.1 332.9 28 333.6" +
    "C28.6 333.2 29.1 332.8 29.7 332.4C30.6 332.2 31.5 332 32.3 331.8C33.2 331.5 34 331.1 34.7 330.7" +
    "C35.5 330.2 36.3 329.7 37 329C38.1 328.1 39.1 327 40 325.8C47.1 316.7 53.5 307.3 59.7 298" +
    "C66 288.5 72.2 279 78.6 269.6C84.9 260.2 91.4 250.9 97.8 241.5C104.2 232.1 110.5 222.8 117 213.4" +
    "C123.3 204.2 129.9 194.9 136.8 185.6C143.4 176.5 150.2 167.4 157.2 158.2" +
    "C164.1 149.2 171.1 140.2 178.1 131.3C185.2 122.3 192.4 113.4 199.4 104.6C206.7 95.6 213.9 86.8 221 78.2" +
    "C228.3 69.4 235.1 60.4 241.6 51C248 41.8 256.1 33.9 263.3 24.8C265.2 22.5 267.1 20.2 269.2 18.5" +
    "C270.2 17.6 271.2 16.9 272.3 16.4C273.2 15.8 274.1 15.4 274.6 15C274.8 14.8 275 14.6 275.2 14.3" +
    "C277 12.1 280.4 6.6 282.5 4.1C282.7 3.8 282.9 3.5 283.1 3.2C282.6 3.6 282.1 4 281.6 4.4" +
    "C276.1 14.3 270.5 24.2 265 34C259.4 43.9 253.9 53.8 248.4 63.7C242.9 73.6 237.4 83.6 232.1 93.6" +
    "C226.7 103.6 221.3 113.5 215.5 123.3C209.7 133 203.5 142.5 197.3 152C194.3 156.6 191.4 161.1 188.5 165.7" +
    "C188.3 166 188.1 166.2 187.9 166.5C188.1 166.2 188.2 165.9 188.4 165.7C188.9 164.9 189.4 164.2 190 163.6" +
    "C190.7 162.8 191.6 162.1 192.5 161.4C201.2 155.1 209.7 147.1 218.1 139.2" +
    "C226.5 131.5 234.8 123.7 243.6 116.8C245.1 115.6 246.5 114.5 248 113.5C249.3 112.2 250.5 111 251.8 109.7" +
    "C251 111.4 250.2 113 249.3 114.6C245.4 125.3 241.4 135.9 237.3 146.4C233.2 157 229.3 167.6 224.5 177.9" +
    "C223.6 179.7 222.7 181.5 221.8 183.3C221.4 183.3 221 183.4 220.6 183.5" +
    "C220.7 183.1 220.8 182.7 220.9 182.4C221.5 181.6 222.1 180.9 222.9 180.2" +
    "C230.6 173.4 240.7 166.7 249.3 158.9C257.6 151.4 266.2 144 275.1 136.7" +
    "C283.8 129.5 292.7 122.4 301.7 115.4C310.7 108.4 319.8 101.6 328.9 95C338.3 88.2 347.6 81.6 356.7 75.3" +
    "C366.2 68.7 375.5 62.5 384.8 55.9C393.7 49.7 402.6 43.1 411.9 38.2",
  // The first accent dash, above the middle.
  "M186.4 59.2C178.4 61.2 170.2 62.8 161.9 64.2",
  // The second accent dash, right of the middle.
  "M258.9 81C268.1 80.7 276.8 79.2 286.2 79.2",] as const;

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
 * doubling scales -- at the header's 20px it is -2px/-2.5px, at the hero's 120px
 * it is -12px/-15px -- and always reads as a misregistered print, not a blur.
 * The strengths differ because a 1.3:1 step off the canvas is texture: the mark
 * only reads as handwriting at about 18%, and the hero has room to carry more.
 */
export const ghostMark = {
  offsetEm: { x: 0.24, y: 0.19 },
  opacity: { header: 0.18, hero: 0.26 },
} as const;
