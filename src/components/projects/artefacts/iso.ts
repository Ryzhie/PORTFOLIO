/**
 * An axonometric projector for the margin artefacts.
 *
 * World units in (x down-right, y down-left, z up, 30° axonometric), SVG path
 * strings out. Faces are culled against the camera and toned by which way they
 * point, so a solid is shaded by the drawing rather than by hand — top, right
 * and left get their own wash, and a rotated part shades itself.
 */

export type V3 = [number, number, number];

export type Face = { d: string; t: "t" | "r" | "l"; z: number };

const K = Math.cos(Math.PI / 6);
const q = (n: number) => Math.round(n * 10) / 10;

export const proj = ([x, y, z]: V3): [number, number] => [(x - y) * K, (x + y) / 2 - z];

const draw = (pts: [number, number][], close: boolean) =>
  `M${pts.map(([x, y]) => `${q(x)} ${q(y)}`).join("L")}${close ? "Z" : ""}`;

/** A filled face or a stroked rule, from world points. */
export const path = (pts: V3[]) => draw(pts.map(proj), true);
export const rule = (pts: V3[]) => draw(pts.map(proj), false);

/** Screen geometry for a circle lying flat, which is how every turned part meets the camera. */
export const flat = (c: V3, r: number): [number, number, number, number] => {
  const [x, y] = proj(c);
  return [x, y, r * K * Math.SQRT2, r * Math.SQRT1_2];
};

const VIEW: V3 = [1, 1, 1];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Corner order is bit-packed: x = i&1, y = (i>>1)&1, z = (i>>2)&1. */
const QUADS = [
  [4, 6, 7, 5],
  [2, 3, 7, 6],
  [1, 3, 7, 5],
  [0, 2, 6, 4],
  [0, 1, 5, 4],
  [0, 1, 3, 2],
];

function shade(corners: V3[]): Face[] {
  const faces: Face[] = [];
  for (const quad of QUADS) {
    const pts = quad.map((i) => corners[i]);
    const n = cross(sub(pts[1], pts[0]), sub(pts[3], pts[0]));
    if (n[0] + n[1] + n[2] <= 1e-6) continue;
    const z = pts.reduce((s, p) => s + p[0] + p[1] + p[2], 0) / 4;
    const t =
      Math.abs(n[2]) > Math.max(Math.abs(n[0]), Math.abs(n[1]))
        ? "t"
        : n[0] > n[1]
          ? "r"
          : "l";
    faces.push({ d: path(pts), t, z });
  }
  return faces;
}

/** A box, optionally turned about the vertical axis. */
export function block(c: V3, size: V3, angle = 0): Face[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners: V3[] = [];
  for (let i = 0; i < 8; i += 1) {
    const lx = ((i & 1) - 0.5) * size[0];
    const ly = (((i >> 1) & 1) - 0.5) * size[1];
    const lz = (((i >> 2) & 1) - 0.5) * size[2];
    corners.push([c[0] + lx * cos + lz * sin, c[1] + ly, c[2] - lx * sin + lz * cos]);
  }
  return shade(corners);
}

/** A strut between two joints, given its depth (y) and its width in the plane of the swing. */
export function strut(a: V3, b: V3, depth: number, width: number): Face[] {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  return block(
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    [Math.hypot(dx, dz), depth, width],
    Math.atan2(-dz, dx)
  );
}

/** One depth-sorted list for the whole drawing, so parts occlude each other. */
export function assemble(parts: Face[][]): Face[] {
  return parts.flat().sort((a, b) => a.z - b.z);
}

/** The tight viewBox around a set of world points, with a little air. */
export function frame(points: V3[], pad = 4): string {
  const xs = points.map((p) => proj(p)[0]);
  const ys = points.map((p) => proj(p)[1]);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  return `${q(x0)} ${q(y0)} ${q(Math.max(...xs) + pad - x0)} ${q(Math.max(...ys) + pad - y0)}`;
}
