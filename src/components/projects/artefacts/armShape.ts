/**
 * The bench arm from record 04: the direction the entry points at, built from
 * the parts that record actually lists — a plinth, a column, two links and a
 * servo head. Only the head turns, because that is the one axis the entry can
 * claim.
 */

import { assemble, block, flat, frame, proj, rule, strut, type Face, type V3 } from "./iso";

const HEAD: V3 = [86, 0, 56];
const R = 9;
const H = 11;

export const ARM: Face[] = assemble([
  block([0, 0, 4], [62, 46, 8]),
  block([0, 0, 36], [22, 20, 56]),
  block([0, 0, 66], [28, 24, 14]),
  strut([6, 0, 70], [44, 0, 106], 18, 13),
  block([46, 0, 104], [18, 22, 14]),
  strut([46, 0, 102], [86, 0, 62], 15, 11),
  block([86, 0, 44], [13, 13, 10]),
  block([86, -8, 31], [6.5, 7, 18]),
  block([86, 8, 31], [6.5, 7, 18]),
]);

/** The turned head: a cylinder seen from above, so its top is a flat ellipse. */
export const TIP = flat([HEAD[0], HEAD[1], HEAD[2] + H / 2], R);

const [tx, ty, ta, tb] = TIP;

export const HEAD_BODY = `M${tx - ta} ${ty}L${tx - ta} ${ty + H}A${ta} ${tb} 0 0 0 ${tx + ta} ${
  ty + H
}L${tx + ta} ${ty}Z`;

/** Four marks on the collar, one long, so a quarter turn is legible. */
const spoke = (deg: number, r0: number, r1: number) => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return `M${(c * r0).toFixed(2)} ${(s * r0).toFixed(2)}L${(c * r1).toFixed(2)} ${(s * r1).toFixed(2)}`;
};

export const COLLAR_MARKS = [
  spoke(0, 0.52, 0.88),
  spoke(120, 0.52, 0.88),
  spoke(240, 0.52, 0.88),
  spoke(60, 0.3, 0.94),
];

export const ARM_VIEW = frame(
  [
    [-31, -23, 0],
    [-31, 23, 0],
    [31, -23, 0],
    [31, 23, 0],
    [HEAD[0] + R, HEAD[1] - R, HEAD[2] + H],
    [HEAD[0] + R, HEAD[1] + R, HEAD[2] - H],
    [44, 0, 112],
    [86, -12, 24],
  ],
  5
);

/** A cable from the plinth, up the outside of the column, onto the elbow. */
export const CABLE = rule([
  [-14, 14, 10],
  [-12, 17, 44],
  [-2, 19, 74],
  [20, 19, 92],
  [44, 12, 100],
]);

export const SCREWS = [
  proj([-24, -17, 8]),
  proj([24, -17, 8]),
  proj([24, 17, 8]),
  proj([-24, 17, 8]),
];
