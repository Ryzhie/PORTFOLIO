import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  SRGBColorSpace,
} from "three";
import { clamp, lerp, seeded, TAU } from "../lib/math";
import { fuse, rbox, shadows, taper, tint } from "./kit";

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

function bodyShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.17, 0.9);
  s.bezierCurveTo(-0.17, 1.12, -0.27, 1.25, -0.41, 1.28);
  s.bezierCurveTo(-0.58, 1.31, -0.66, 1.12, -0.63, 0.92);
  s.bezierCurveTo(-0.6, 0.72, -0.5, 0.62, -0.5, 0.42);
  s.bezierCurveTo(-0.5, 0.2, -0.75, 0.12, -0.75, -0.18);
  s.bezierCurveTo(-0.75, -0.5, -0.43, -0.69, -0.02, -0.68);
  s.bezierCurveTo(0.43, -0.66, 0.71, -0.42, 0.71, -0.06);
  s.bezierCurveTo(0.71, 0.22, 0.47, 0.28, 0.47, 0.5);
  s.bezierCurveTo(0.47, 0.68, 0.59, 0.76, 0.59, 0.93);
  s.bezierCurveTo(0.59, 1.09, 0.48, 1.16, 0.37, 1.12);
  s.bezierCurveTo(0.24, 1.07, 0.17, 0.97, 0.17, 0.8);
  s.lineTo(-0.17, 0.8);
  s.closePath();
  return s;
}

function pickguardShape(): Shape {
  const s = new Shape();
  s.moveTo(-0.19, 0.8);
  s.bezierCurveTo(-0.2, 1.0, -0.3, 1.13, -0.41, 1.12);
  s.bezierCurveTo(-0.52, 1.1, -0.51, 0.86, -0.44, 0.68);
  s.bezierCurveTo(-0.37, 0.5, -0.37, 0.34, -0.31, 0.16);
  s.bezierCurveTo(-0.28, 0.08, -0.22, 0.09, -0.14, 0.09);
  s.lineTo(0.2, 0.09);
  s.bezierCurveTo(0.27, 0.02, 0.24, -0.26, 0.36, -0.36);
  s.bezierCurveTo(0.47, -0.44, 0.61, -0.26, 0.61, -0.06);
  s.bezierCurveTo(0.61, 0.16, 0.38, 0.26, 0.375, 0.5);
  s.bezierCurveTo(0.375, 0.7, 0.49, 0.78, 0.49, 0.92);
  s.bezierCurveTo(0.49, 1.0, 0.43, 1.03, 0.37, 1.0);
  s.bezierCurveTo(0.27, 0.95, 0.19, 0.9, 0.19, 0.8);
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

/** Amber in the middle, fading to near-black at the edge, following the outline of the body. */
function sunburst(): CanvasTexture {
  const w = 1020;
  const h = 1320;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const outline = bodyShape().getPoints(40);
  const toX = (x: number) => ((x + 0.85) / 1.7) * w;
  const toY = (y: number) => (1 - (y + 0.8) / 2.2) * h;

  const stops: [number, [number, number, number]][] = [
    [0, [38, 14, 8]],
    [0.16, [70, 22, 10]],
    [0.34, [150, 52, 16]],
    [0.55, [214, 104, 28]],
    [0.78, [236, 146, 50]],
    [1, [244, 172, 78]],
  ];
  const mix = (t: number) => {
    let i = 1;
    while (i < stops.length - 1 && stops[i][0] < t) i++;
    const [a, from] = stops[i - 1];
    const [b, to] = stops[i];
    const k = clamp((t - a) / (b - a), 0, 1);
    return `rgb(${from.map((v, c) => Math.round(lerp(v, to[c], k))).join(",")})`;
  };

  ctx.fillStyle = mix(0);
  ctx.fillRect(0, 0, w, h);
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const k = lerp(1.0, 0.24, t);
    ctx.beginPath();
    for (const p of outline) ctx.lineTo(toX(p.x * k), toY(0.24 + (p.y - 0.24) * k));
    ctx.closePath();
    ctx.fillStyle = mix(t);
    ctx.fill();
  }

  // Long, gently wandering grain, drawn along the neck.
  const random = seeded(11);
  for (let i = 0; i < 260; i++) {
    const x = random() * w;
    const wander = (random() - 0.5) * 50;
    ctx.strokeStyle = `rgba(${random() < 0.7 ? "50,16,4" : "255,214,150"},${0.02 + random() * 0.07})`;
    ctx.lineWidth = 0.6 + random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + wander, h * 0.3, x - wander, h * 0.65, x + wander * 0.4, h);
    ctx.stroke();
  }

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

  constructor() {
    const lacquer = { clearcoat: 1, clearcoatRoughness: 0.08, roughness: 0.42 };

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
        new MeshPhysicalMaterial({ map: sunburst(), ...lacquer }),
        new MeshPhysicalMaterial({ color: 0x2c1009, ...lacquer }),
      ]),
    );

    const guard = new ExtrudeGeometry(pickguardShape(), {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 24,
    });
    this.group.add(
      new Mesh(guard, new MeshPhysicalMaterial({ color: 0xefe7d2, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 })),
    );

    this.addNeck();
    this.addHardware();
    shadows(this.group);
    this.addStrings();
  }

  private addNeck() {
    const length = SCALE - NECK_END;
    const middle = (SCALE + NECK_END) / 2;
    const width = (y: number) => neckWidth(y + middle);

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
        new MeshPhysicalMaterial({ color: 0xdba665, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.15 }),
      ),
    );

    const board = rbox(1, length + 0.02, 0.05, 0.008, 2);
    taper(board, width);
    this.group.add(
      new Mesh(board.translate(0, middle, 0.056), new MeshStandardMaterial({ color: 0x3d2519, roughness: 0.62 })),
    );

    const frets: BufferGeometry[] = [];
    for (let f = 1; f <= FRETS; f++) {
      const y = fretY(f);
      if (y > NECK_END) frets.push(rbox(neckWidth(y) * 0.985, 0.011, 0.012, 0.005, 2).translate(0, y, 0.084));
    }
    this.group.add(new Mesh(fuse(frets), new MeshStandardMaterial({ color: 0xdcdcd4, metalness: 0.9, roughness: 0.28 })));

    const dots: BufferGeometry[] = [];
    for (const f of [3, 5, 7, 9, 12, 15, 17, 19]) {
      const y = (fretY(f) + fretY(f - 1)) / 2;
      for (const x of f === 12 ? [-0.078, 0.078] : [0]) dots.push(new CircleGeometry(0.019, 24).translate(x, y, 0.0818));
    }
    this.group.add(new Mesh(fuse(dots), new MeshStandardMaterial({ color: 0xefe8d6, roughness: 0.3 })));
  }

  private addHardware() {
    const chrome = new MeshStandardMaterial({ color: 0xd9dbd8, metalness: 1, roughness: 0.22 });
    const plastic = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.5 });
    const metal: BufferGeometry[] = [
      rbox(0.44, 0.13, 0.03, 0.012).translate(0, -0.01, 0.018),
      rbox(0.42, 0.075, 0.06, 0.02).translate(0, -0.2, 0.034),
    ];
    const moulded: BufferGeometry[] = [tint(rbox(0.285, 0.028, 0.045, 0.008).translate(0, SCALE, 0.075), 0xefe7d2)];

    for (const y of [0.63, 0.24]) {
      moulded.push(tint(rbox(0.44, 0.15, 0.05, 0.03, 4).translate(0, y, 0.035), 0x1d1f1e));
      for (let s = 0; s < 6; s++) {
        metal.push(new CylinderGeometry(0.013, 0.013, 0.014, 14).rotateX(Math.PI / 2).translate(stringX(s, y), y, 0.062));
      }
    }
    for (let s = 0; s < 6; s++) {
      const x = stringX(s, 0);
      metal.push(rbox(0.044, 0.1, 0.05, 0.01).translate(x, 0, 0.066));
      // Bridge to tailpiece.
      metal.push(new CylinderGeometry(GAUGES[s], GAUGES[s], 0.17, 6).rotateX(0.32).translate(x, -0.11, 0.086));

      // Six tuners in a line, each string pulling straight to its post.
      const px = lerp(-0.112, 0.085, s / 5);
      const py = lerp(2.82, 3.32, s / 5);
      metal.push(
        new CylinderGeometry(0.02, 0.02, 0.05, 16).rotateX(Math.PI / 2).translate(px, py, 0.062),
        new CylinderGeometry(0.01, 0.01, 0.16, 10).rotateZ(Math.PI / 2 - 0.12).translate(px - 0.13, py + 0.01, 0.012),
        rbox(0.085, 0.062, 0.03, 0.014).rotateZ(-0.12).translate(px - 0.235, py + 0.024, 0.012),
      );
      const nx = stringX(s, SCALE);
      const run = Math.hypot(px - nx, py - SCALE);
      metal.push(
        new CylinderGeometry(GAUGES[s] * 0.9, GAUGES[s] * 0.9, run, 6)
          .rotateZ(-Math.atan2(px - nx, py - SCALE))
          .translate((px + nx) / 2, (py + SCALE) / 2, 0.085),
      );
    }

    for (const [x, y] of [[0.47, 0.06], [0.5, -0.13]]) {
      moulded.push(
        tint(new CylinderGeometry(0.058, 0.066, 0.05, 32).rotateX(Math.PI / 2).translate(x, y, 0.038), 0x1d1f1e),
        tint(rbox(0.008, 0.05, 0.006, 0.002).translate(x, y + 0.026, 0.064), 0xefe7d2),
      );
    }
    metal.push(
      new CylinderGeometry(0.014, 0.014, 0.07, 12).rotateX(Math.PI / 2 - 0.35).translate(0.43, 0.92, 0.04),
      new CylinderGeometry(0.034, 0.034, 0.012, 20).rotateX(Math.PI / 2).translate(0.5, -0.29, 0.016),
      new CylinderGeometry(0.03, 0.022, 0.05, 20).translate(-0.02, -0.735, -0.075),
    );
    this.group.add(new Mesh(fuse(metal), chrome), new Mesh(fuse(moulded), plastic));
  }

  private addStrings() {
    const wound = new MeshStandardMaterial({ color: 0xd8bf98, metalness: 0.95, roughness: 0.36 });
    const plain = new MeshStandardMaterial({ color: 0xeef0ee, metalness: 1, roughness: 0.22 });
    const haze = new MeshBasicMaterial({
      color: 0xfff6e4,
      transparent: true,
      opacity: 0.34,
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
