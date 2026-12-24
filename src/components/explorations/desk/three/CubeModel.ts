import {
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Quaternion,
  Shape,
  Vector3,
} from "three";
import { type Turn, invertTurn } from "../lib/cube-moves";
import { easeInOut } from "../lib/math";
import { fuse, rbox, shadows, tint } from "./kit";

type Face = "U" | "R" | "F" | "D" | "L" | "B";
export type CubeColors = Record<Face, number>;

const WHITE = 0xf5f4ee;
const RED = 0xd0232c;
const GREEN = 0x1c9a50;
const YELLOW = 0xf7cf23;
const ORANGE = 0xf27c1c;
const BLUE = 0x1d59bd;
const PLASTIC = 0x17191a;

/** White on top, green in front: how most people hold it. */
export const CLASSIC: CubeColors = { U: WHITE, R: RED, F: GREEN, D: YELLOW, L: ORANGE, B: BLUE };
/** The same cube tipped forwards so the white side faces you. */
export const WHITE_FRONT: CubeColors = { F: WHITE, R: RED, U: BLUE, D: GREEN, L: ORANGE, B: YELLOW };

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const QUARTER = Math.PI / 2;

/** How to stand a tile, modelled facing +z, on each side of a cubie. */
const SIDES: { face: Face; normal: Vector3; matrix: Matrix4 }[] = (
  [
    ["U", 0, 1, 0, -QUARTER, 0],
    ["R", 1, 0, 0, 0, QUARTER],
    ["F", 0, 0, 1, 0, 0],
    ["D", 0, -1, 0, QUARTER, 0],
    ["L", -1, 0, 0, 0, -QUARTER],
    ["B", 0, 0, -1, 0, Math.PI],
  ] as [Face, number, number, number, number, number][]
).map(([face, x, y, z, rx, ry]) => {
  const normal = new Vector3(x, y, z);
  const matrix = new Matrix4()
    .makeTranslation(normal.clone().multiplyScalar(0.485))
    .multiply(new Matrix4().makeRotationX(rx))
    .multiply(new Matrix4().makeRotationY(ry));
  return { face, normal, matrix };
});

export interface Cubie {
  mesh: Mesh;
  home: Vector3;
  position: Vector3;
  rotation: Quaternion;
}

function tileShape(size: number, r: number): Shape {
  const h = size / 2;
  const s = new Shape();
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.absarc(h - r, -h + r, r, -QUARTER, 0, false);
  s.lineTo(h, h - r);
  s.absarc(h - r, h - r, r, 0, QUARTER, false);
  s.lineTo(-h + r, h);
  s.absarc(-h + r, h - r, r, QUARTER, Math.PI, false);
  s.lineTo(-h, -h + r);
  s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Index of a sticker in the usual U R F D L B unfolding. */
function faceletIndex({ x, y, z }: Vector3, n: Vector3): number {
  if (n.y > 0.5) return (z + 1) * 3 + (x + 1);
  if (n.x > 0.5) return 9 + (1 - y) * 3 + (1 - z);
  if (n.z > 0.5) return 18 + (1 - y) * 3 + (x + 1);
  if (n.y < -0.5) return 27 + (1 - z) * 3 + (x + 1);
  if (n.x < -0.5) return 36 + (1 - y) * 3 + (z + 1);
  return 45 + (1 - y) * 3 + (1 - x);
}

export interface CubeOptions {
  /** Edge length of the whole cube. */
  size?: number;
  colors?: CubeColors;
  /** Leave the cube unbuilt; the caller drives `build()` itself. */
  bare?: boolean;
}

export class CubeModel {
  readonly group = new Group();
  readonly cubies: Cubie[] = [];

  private tmpQ = new Quaternion();
  private tmpM = new Matrix4();
  private cursor = 0;

  private size: number;
  private colors: CubeColors;

  constructor({ size = 1.2, colors = CLASSIC, bare = false }: CubeOptions = {}) {
    this.size = size;
    this.colors = colors;
    if (!bare) for (const _ of this.build()) { /* straight through */ }
  }

  /**
   * Build the twenty-seven cubies a batch at a time, yielding between batches.
   *
   * A driver that ignores the yields gets the whole cube in one go, which is
   * what every caller but the desk wants. The desk awaits between batches, so
   * the cube never lands as one long task.
   */
  *build() {
    const { colors } = this;
    const tile = new ExtrudeGeometry(tileShape(0.79, 0.15), {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 8,
    });
    const plastic = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.42,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
    });

    let made = 0;
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const home = new Vector3(x, y, z);
          const parts = [tint(rbox(0.97, 0.97, 0.97, 0.11, 4), PLASTIC)];
          for (const side of SIDES) {
            if (side.normal.dot(home) !== 1) continue;
            parts.push(tint(tile.clone().applyMatrix4(side.matrix), colors[side.face]));
          }
          const mesh = new Mesh(fuse(parts), plastic);
          this.cubies.push({ mesh, home, position: home.clone(), rotation: new Quaternion() });
          this.group.add(mesh);
          if (++made % 4 === 0) yield;
        }
      }
    }
    tile.dispose();

    shadows(this.group);
    this.group.scale.setScalar(this.size / 3);
    this.settle();
  }

  /** Commit a turn to the cube's state. */
  apply(turn: Turn) {
    const spin = this.tmpQ.setFromAxisAngle(AXES[turn.axis], turn.quarters * QUARTER);
    for (const cubie of this.cubies) {
      if (!turn.layers.includes(cubie.position[turn.axis])) continue;
      cubie.position.applyQuaternion(spin).round();
      cubie.rotation.premultiply(spin);
      // Rounding the matrix keeps the orientation exact however many turns are made.
      this.tmpM.makeRotationFromQuaternion(cubie.rotation);
      this.tmpM.elements.forEach((v, i, all) => (all[i] = Math.round(v)));
      cubie.rotation.setFromRotationMatrix(this.tmpM);
    }
  }

  /** Draw the cube at rest, or with one set of layers part-way through a turn. */
  settle(turn?: Turn, angle = 0) {
    const spin = turn && this.tmpQ.setFromAxisAngle(AXES[turn.axis], angle);
    for (const { mesh, position, rotation } of this.cubies) {
      mesh.position.copy(position);
      mesh.quaternion.copy(rotation);
      if (spin && turn && turn.layers.includes(position[turn.axis])) {
        mesh.position.applyQuaternion(spin);
        mesh.quaternion.premultiply(spin);
      }
    }
  }

  /** Move to a fractional position along a list of turns, forwards or backwards. */
  seek(turns: Turn[], at: number) {
    const whole = Math.min(turns.length, Math.max(0, Math.floor(at)));
    while (this.cursor < whole) this.apply(turns[this.cursor++]);
    while (this.cursor > whole) this.apply(invertTurn(turns[--this.cursor]));
    const next = turns[whole];
    if (next) this.settle(next, easeInOut(Math.max(0, at - whole)) * next.quarters * QUARTER);
    else this.settle();
  }

  reset() {
    this.cursor = 0;
    for (const cubie of this.cubies) {
      cubie.position.copy(cubie.home);
      cubie.rotation.identity();
    }
    this.settle();
  }

  /** The 54 stickers, each named after the centre it currently matches. */
  facelets(): string {
    const stickers = new Array<Face>(54);
    const normal = new Vector3();
    for (const cubie of this.cubies) {
      for (const side of SIDES) {
        if (side.normal.dot(cubie.home) !== 1) continue;
        normal.copy(side.normal).applyQuaternion(cubie.rotation);
        stickers[faceletIndex(cubie.position, normal)] = side.face;
      }
    }
    const nameOf = new Map<Face, string>();
    [..."URFDLB"].forEach((face, i) => nameOf.set(stickers[i * 9 + 4], face));
    return stickers.map((s) => nameOf.get(s)).join("");
  }

  isSolved(): boolean {
    return /^(.)\1{8}(.)\2{8}(.)\3{8}(.)\4{8}(.)\5{8}(.)\6{8}$/.test(this.facelets());
  }
}
