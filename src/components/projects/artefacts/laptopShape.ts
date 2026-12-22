/**
 * The laptop from record 01, drawn in the register's ink.
 *
 * Geometry only: world units in, path strings out, painted by the component.
 * The lid stands at the back-left and the keyboard faces the reader, so the
 * face of the screen is the plane the camera can see.
 */

import { assemble, block, frame, path, rule, type Face, type V3 } from "./iso";

/** Lid: length, thickness and the angle it is opened to. */
const LID_ANGLE = Math.atan2(-70, -13);

/** A point on the screen: `a` runs along the hinge, `b` up the lid. */
const at = (a: number, b: number): V3 => [-55 - 13 * b, -40 + 80 * a, 10.5 + 70 * b];

const panel = (a0: number, a1: number, b0: number, b1: number) =>
  path([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]);

/** A point on the deck, which is flat. */
const deck = (x0: number, x1: number, y0: number, y1: number) =>
  path([
    [x0, y0, 10],
    [x1, y0, 10],
    [x1, y1, 10],
    [x0, y1, 10],
  ]);

export const LAPTOP: Face[] = assemble([
  block([0, 0, 5], [116, 80, 10]),
  block([-56, 0, 10], [10, 56, 7]),
  block([-64.5, 0, 45], [71, 80, 6], LID_ANGLE),
]);

export const LAPTOP_VIEW = frame(
  [
    [-72, -40, 81],
    [-72, 40, 81],
    [58, -40, 0],
    [58, 40, 0],
    [-58, 40, 0],
  ],
  5
);

export const SCREEN_GLASS = panel(0.075, 0.925, 0.07, 0.905);

export const SCREEN_LINES = [
  rule([at(0.11, 0.78), at(0.66, 0.78)]),
  rule([at(0.11, 0.67), at(0.52, 0.67)]),
  rule([at(0.11, 0.56), at(0.44, 0.56)]),
];

export const SCREEN_TROUGH = panel(0.11, 0.89, 0.155, 0.255);

/** Six cells of a load, in the order they arrive. */
export const SCREEN_BARS = Array.from({ length: 6 }, (_, i) => {
  const a0 = 0.125 + i * 0.128;
  return panel(a0, a0 + 0.104, 0.17, 0.24);
});

export const KEY_ROWS = [
  [-40, 33],
  [-30, 34],
  [-20, 34],
  [-10, 34],
  [0, 30],
  [8, 18],
].map(([x, half]) =>
  rule([
    [x, -half, 10],
    [x, half, 10],
  ])
);

export const KEY_WELL = deck(-46, 12, -36, 36);

export const TRACKPAD = deck(24, 46, -13, 13);
