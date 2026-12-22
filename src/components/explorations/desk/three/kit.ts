import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  type ColorRepresentation,
  type Material,
  type Mesh,
  type Object3D,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Rounded box, sized width × height × depth. */
export const rbox = (w: number, h: number, d: number, radius = 0.05, segments = 3) =>
  new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2.01, h / 2.01, d / 2.01));

/** Bake a colour into the vertices, so differently coloured parts can share one mesh. */
export function tint(geometry: BufferGeometry, color: ColorRepresentation): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const { r, g, b } = new Color(color);
  const count = flat.attributes.position.count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set([r, g, b], i * 3);
  flat.setAttribute("color", new BufferAttribute(data, 3));
  return flat;
}

/** Merge parts into one geometry, keeping only the attributes they all share. */
export function fuse(parts: BufferGeometry[]): BufferGeometry {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const shared = Object.keys(flat[0].attributes).filter((k) => flat.every((g) => k in g.attributes));
  for (const g of flat) {
    for (const key of Object.keys(g.attributes)) if (!shared.includes(key)) g.deleteAttribute(key);
  }
  const merged = mergeGeometries(flat);
  if (!merged) throw new Error("Could not merge geometry");
  for (const g of [...parts, ...flat]) g.dispose();
  return merged;
}

/** Scale a geometry's width along its height: `at(y)` returns the x multiplier. */
export function taper(geometry: BufferGeometry, at: (y: number) => number, axes: "x" | "xz" = "x") {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = at(p.getY(i));
    p.setX(i, p.getX(i) * k);
    if (axes === "xz") p.setZ(i, p.getZ(i) * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function shadows<T extends Object3D>(root: T, cast = true, receive = true): T {
  root.traverse((o) => {
    if ((o as Mesh).isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return root;
}

export function disposeTree(root: Object3D) {
  root.traverse((o) => {
    const mesh = o as Partial<Mesh>;
    mesh.geometry?.dispose();
    const materials = ([] as (Material | undefined)[]).concat(mesh.material ?? []);
    for (const material of materials) {
      if (!material) continue;
      for (const value of Object.values(material)) {
        if (value && (value as Texture).isTexture) (value as Texture).dispose();
      }
      material.dispose();
    }
  });
}
