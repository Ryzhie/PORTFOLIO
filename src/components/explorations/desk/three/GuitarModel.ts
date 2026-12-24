import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import { css } from "../css";
import { lerp, seeded, TAU } from "../lib/math";
import { fuse, rbox, shadows, taper } from "./kit";

/** Distance from bridge (y = 0) to nut. The neck runs up +y and the front faces +z. */
export const SCALE = 2.6;
export const FRETS = 21;
const NECK_END = 0.8;

/** Distance from the bridge at which a string stops when held at this fret. */
export const fretY = (fret: number) => SCALE * Math.pow(2, -fret / 12);
/** Strings run from 0, the low E on the left, to 5. They fan out slightly towards the bridge. */
export const stringX = (string: number, y: number) =>
  (string - 2.5) * lerp(0.062, 0.043, y / SCALE);
const stringZ = (y: number) => lerp(0.118, 0.094, y / SCALE);
const neckWidth = (y: number) => lerp(0.36, 0.27, (y - NECK_END) / (SCALE - NECK_END));

const GAUGES = [0.0082, 0.0068, 0.0055, 0.0042, 0.0036, 0.0032];

/** A soft single-cut body: rounded shoulders, a scoop below the neck and a warm lower bout. */
function bodyShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.17, 0.86);
  s.bezierCurveTo(-0.17, 1.1, -0.32, 1.28, -0.5, 1.26);
  s.bezierCurveTo(-0.66, 1.24, -0.72, 1.06, -0.68, 0.88);
  s.bezierCurveTo(-0.64, 0.7, -0.52, 0.58, -0.52, 0.4);
  s.bezierCurveTo(-0.52, 0.16, -0.74, 0.06, -0.74, -0.22);
  s.bezierCurveTo(-0.74, -0.54, -0.44, -0.7, -0.02, -0.69);
  s.bezierCurveTo(0.44, -0.68, 0.72, -0.44, 0.72, -0.06);
  s.bezierCurveTo(0.72, 0.18, 0.58, 0.3, 0.52, 0.44);
  s.bezierCurveTo(0.46, 0.56, 0.42, 0.62, 0.44, 0.72);
  s.bezierCurveTo(0.46, 0.84, 0.5, 0.98, 0.4, 1.04);
  s.bezierCurveTo(0.32, 1.08, 0.22, 1.0, 0.17, 0.86);
  s.lineTo(-0.17, 0.86);
  s.closePath();
  return s;
}

function headstockShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.135, SCALE);
  s.bezierCurveTo(-0.14, 2.68, -0.2, 2.7, -0.205, 2.78);
  s.lineTo(-0.05, 3.36);
  s.bezierCurveTo(-0.02, 3.46, 0.12, 3.5, 0.21, 3.43);
  s.bezierCurveTo(0.31, 3.35, 0.29, 3.2, 0.25, 3.1);
  s.bezierCurveTo(0.2, 2.96, 0.24, 2.84, 0.19, 2.76);
  s.bezierCurveTo(0.16, 2.7, 0.14, 2.68, 0.135, SCALE);
  s.closePath();
  return s;
}

/** Pale, matte maple with a quiet grain. The body, neck and board share the recipe. */
function maple(base: number, line: number, seed: number, w = 512, h = 1024): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = css(base);
  ctx.fillRect(0, 0, w, h);
  const random = seeded(seed);
  for (let i = 0; i < 190; i++) {
    const x = random() * w;
    const wander = (random() - 0.5) * 34;
    ctx.strokeStyle = css(line);
    ctx.globalAlpha = 0.025 + random() * 0.06;
    ctx.lineWidth = 0.6 + random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + wander, h * 0.33, x - wander, h * 0.66, x + wander * 0.5, h);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const SEGMENTS = 56;
const SIDES = 6;

/** One string: a thin tube whose middle swings when plucked, plus the blur you'd see. */
class GuitarString {
  readonly group = new Group();
  private tube: BufferGeometry;
  private haze: BufferGeometry;
  private hazeMesh: Mesh;
  private amplitude = 0;
  private phase = 0;
  /** Fraction of the string that's free to move, measured from the bridge. */
  private free = 1;
  private vibrating = true;

  get moving() {
    return this.vibrating;
  }

  constructor(
    private index: number,
    metal: MeshStandardMaterial,
    hazeMaterial: MeshBasicMaterial,
  ) {
    const rings = SEGMENTS + 1;
    const normals = new Float32Array(rings * SIDES * 3);
    const triangles: number[] = [];
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < SIDES; s++) {
        const angle = (s / SIDES) * TAU;
        normals.set([Math.cos(angle), 0, Math.sin(angle)], (r * SIDES + s) * 3);
        if (r === SEGMENTS) continue;
        const a = r * SIDES + s;
        const b = r * SIDES + ((s + 1) % SIDES);
        triangles.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
    }
    this.tube = new BufferGeometry();
    this.tube.setAttribute("position", new BufferAttribute(new Float32Array(rings * SIDES * 3), 3).setUsage(DynamicDrawUsage));
    this.tube.setAttribute("normal", new BufferAttribute(normals, 3));
    this.tube.setIndex(triangles);

    this.haze = new BufferGeometry();
    this.haze.setAttribute("position", new BufferAttribute(new Float32Array(rings * 6), 3).setUsage(DynamicDrawUsage));
    const strip: number[] = [];
    for (let r = 0; r < SEGMENTS; r++) strip.push(r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2);
    this.haze.setIndex(strip);

    const mesh = new Mesh(this.tube, metal);
    this.hazeMesh = new Mesh(this.haze, hazeMaterial);
    mesh.frustumCulled = this.hazeMesh.frustumCulled = false;
    this.group.add(mesh, this.hazeMesh);
    this.shape();
  }

  pluck(strength: number, fret = 0) {
    this.free = fretY(fret) / SCALE;
    this.amplitude = Math.max(this.amplitude, strength * 0.02);
    this.vibrating = true;
  }

  mute() {
    this.amplitude *= 0.1;
  }

  update(dt: number) {
    if (!this.vibrating) return;
    this.amplitude *= Math.exp(-dt * (2.1 + this.index * 0.25));
    this.phase += dt * TAU * (17 + this.index * 2.3);
    if (this.amplitude < 0.0002) {
      this.amplitude = 0;
      this.vibrating = false;
    }
    this.shape();
  }

  private shape() {
    const radius = GAUGES[this.index];
    const tube = this.tube.attributes.position as BufferAttribute;
    const haze = this.haze.attributes.position as BufferAttribute;
    for (let r = 0; r <= SEGMENTS; r++) {
      const t = r / SEGMENTS;
      const y = t * SCALE;
      const x = stringX(this.index, y);
      const z = stringZ(y);
      const swing = t < this.free ? this.amplitude * Math.sin((Math.PI * t) / this.free) : 0;
      const now = swing * Math.sin(this.phase);
      for (let s = 0; s < SIDES; s++) {
        const angle = (s / SIDES) * TAU;
        tube.setXYZ(r * SIDES + s, x + now + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
      }
      haze.setXYZ(r * 2, x - swing - radius, y, z);
      haze.setXYZ(r * 2 + 1, x + swing + radius, y, z);
    }
    tube.needsUpdate = haze.needsUpdate = true;
    this.hazeMesh.visible = this.amplitude > 0;
  }
}

export class GuitarModel {
  readonly group = new Group();
  readonly strings: GuitarString[] = [];

  constructor({ bare = false }: { bare?: boolean } = {}) {
    if (!bare) for (const _ of this.build()) { /* straight through */ }
  }

  /**
   * The guitar a part at a time, yielding between parts.
   *
   * A driver that ignores the yields gets the whole instrument in one go,
   * which is what every caller but the desk wants. The desk awaits between
   * parts, so the guitar never lands as one long task.
   */
  *build() {
    const bodyMap = maple(0xf2e3a4, 0xb89a54, 11, 1024, 1320);
    const body = new ExtrudeGeometry(bodyShape(), {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 7,
      curveSegments: 30,
    }).translate(0, 0, -0.15);
    const uv = body.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.85) / 1.7, (uv.getY(i) + 0.8) / 2.2);
    this.group.add(
      new Mesh(body, [
        new MeshStandardMaterial({ map: bodyMap, roughness: 0.84 }),
        new MeshStandardMaterial({ color: 0xe2cf92, roughness: 0.88 }),
      ]),
    );

    yield;
    this.addNeck();
    yield;
    this.addHardware();
    yield;
    this.addWavyLine();
    shadows(this.group);
    yield;
    this.addStrings();
    yield;
  }

  private addNeck() {
    const length = SCALE - NECK_END;
    const middle = (SCALE + NECK_END) / 2;
    const width = (y: number) => neckWidth(y + middle);
    const neckMap = maple(0xe8d3a2, 0xb99a5e, 17, 512, 1024);
    const boardMap = maple(0xe7d2a0, 0xb99a5e, 23, 256, 1024);

    const back = new CylinderGeometry(0.5, 0.5, length, 28, 12).scale(1, 1, 0.34);
    taper(back, (y) => width(y) * 0.98);
    back.translate(0, middle, 0.028);
    const heel = rbox(0.33, 0.3, 0.1, 0.03).translate(0, NECK_END + 0.12, 0);
    const head = new ExtrudeGeometry(headstockShape(), {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 18,
    }).translate(0, 0, -0.008);
    this.group.add(
      new Mesh(
        fuse([back, heel, head]),
        new MeshStandardMaterial({ map: neckMap, roughness: 0.68 }),
      ),
    );

    const board = rbox(1, length + 0.02, 0.05, 0.008, 2);
    taper(board, width);
    this.group.add(
      new Mesh(board.translate(0, middle, 0.056), new MeshStandardMaterial({ map: boardMap, roughness: 0.7 })),
    );

    const frets: BufferGeometry[] = [];
    for (let f = 1; f <= FRETS; f++) {
      const y = fretY(f);
      if (y > NECK_END) frets.push(rbox(neckWidth(y) * 0.985, 0.011, 0.012, 0.005, 2).translate(0, y, 0.084));
    }
    this.group.add(new Mesh(fuse(frets), new MeshStandardMaterial({ color: 0xc9c0a8, metalness: 0.55, roughness: 0.45 })));

    const dots: BufferGeometry[] = [];
    for (const f of [3, 5, 7, 9, 12, 15, 17, 19]) {
      const y = (fretY(f) + fretY(f - 1)) / 2;
      for (const x of f === 12 ? [-0.078, 0.078] : [0]) dots.push(new CircleGeometry(0.019, 24).translate(x, y, 0.0818));
    }
    this.group.add(new Mesh(fuse(dots), new MeshStandardMaterial({ color: 0x5a4630, roughness: 0.8 })));
  }

  private addHardware() {
    const bodyTone = new MeshStandardMaterial({ color: 0xf0dfa0, roughness: 0.82 });
    const bodyEdge = new MeshStandardMaterial({ color: 0xd8c586, roughness: 0.86 });
    const dark = new MeshStandardMaterial({ color: 0x3e3226, roughness: 0.82 });
    const warmMetal = new MeshStandardMaterial({ color: 0xb7a98a, metalness: 0.55, roughness: 0.45 });

    // Two flat, rounded pickups in the body's own colour, with a quiet edge beneath.
    const pickupUnder: BufferGeometry[] = [];
    const pickups: BufferGeometry[] = [];
    for (const y of [0.63, 0.24]) {
      pickupUnder.push(rbox(0.48, 0.17, 0.03, 0.03, 4).translate(0, y, 0.032));
      pickups.push(rbox(0.44, 0.14, 0.035, 0.03, 4).translate(0, y, 0.046));
    }
    this.group.add(new Mesh(fuse(pickupUnder), bodyEdge), new Mesh(fuse(pickups), bodyTone));

    // A rounded rectangular bridge with a dark inset and a soft metal bar.
    this.group.add(
      new Mesh(rbox(0.46, 0.18, 0.07, 0.02, 3).translate(0, 0, 0.05), bodyEdge),
      new Mesh(rbox(0.34, 0.075, 0.02, 0.008, 3).translate(0, 0, 0.095), dark),
      new Mesh(rbox(0.3, 0.025, 0.015, 0.006, 2).translate(0, 0, 0.108), warmMetal),
    );

    // Six tuners in a line, in warm metal and dark wood rather than chrome.
    const posts: BufferGeometry[] = [];
    const buttons: BufferGeometry[] = [];
    for (let s = 0; s < 6; s++) {
      const px = lerp(-0.112, 0.085, s / 5);
      const py = lerp(2.82, 3.32, s / 5);
      posts.push(
        new CylinderGeometry(0.02, 0.02, 0.05, 16).rotateX(Math.PI / 2).translate(px, py, 0.062),
        new CylinderGeometry(0.01, 0.01, 0.16, 10).rotateZ(Math.PI / 2 - 0.12).translate(px - 0.13, py + 0.01, 0.012),
      );
      buttons.push(rbox(0.085, 0.062, 0.03, 0.014).rotateZ(-0.12).translate(px - 0.235, py + 0.024, 0.012));
      const nx = stringX(s, SCALE);
      const run = Math.hypot(px - nx, py - SCALE);
      posts.push(
        new CylinderGeometry(GAUGES[s] * 0.9, GAUGES[s] * 0.9, run, 6)
          .rotateZ(-Math.atan2(px - nx, py - SCALE))
          .translate((px + nx) / 2, (py + SCALE) / 2, 0.085),
      );
    }
    this.group.add(new Mesh(fuse(posts), warmMetal), new Mesh(fuse(buttons), dark));

    // Two small dark toggles on the upper shoulder.
    const toggles: BufferGeometry[] = [];
    for (const [x, y, turn] of [[0.32, 0.98, -0.35], [0.4, 0.92, -0.35]] as const) {
      toggles.push(
        rbox(0.06, 0.036, 0.03, 0.012, 3).rotateZ(turn).translate(x, y, 0.04),
        rbox(0.024, 0.024, 0.024, 0.008, 2).rotateZ(turn).translate(x, y, 0.058),
      );
    }
    this.group.add(new Mesh(fuse(toggles), dark));

    // Nut, in the same pale wood as the neck.
    this.group.add(new Mesh(rbox(0.285, 0.028, 0.045, 0.008).translate(0, SCALE, 0.075), new MeshStandardMaterial({ color: 0xe8d6a8, roughness: 0.7 })));
  }

  private addWavyLine() {
    const curve = new CatmullRomCurve3([
      new Vector3(-0.38, 1.1, 0.012),
      new Vector3(-0.42, 1.04, 0.012),
      new Vector3(-0.36, 0.98, 0.012),
      new Vector3(-0.42, 0.92, 0.012),
      new Vector3(-0.37, 0.86, 0.012),
    ]);
    this.group.add(
      new Mesh(
        new TubeGeometry(curve, 28, 0.008, 6, false),
        new MeshStandardMaterial({ color: 0x5a4630, roughness: 0.82 }),
      ),
    );
  }

  private addStrings() {
    const wound = new MeshStandardMaterial({ color: 0xb8a580, metalness: 0.6, roughness: 0.5 });
    const plain = new MeshStandardMaterial({ color: 0xd8ceb8, metalness: 0.65, roughness: 0.45 });
    const haze = new MeshBasicMaterial({
      color: 0xfff4dc,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: DoubleSide,
    });
    for (let i = 0; i < 6; i++) {
      const string = new GuitarString(i, i < 3 ? wound : plain, haze);
      this.strings.push(string);
      this.group.add(string.group);
    }
  }

  update(dt: number) {
    for (const string of this.strings) string.update(dt);
  }
}
