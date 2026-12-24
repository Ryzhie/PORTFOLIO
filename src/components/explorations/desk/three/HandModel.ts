import {
  type BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { clamp, lerp } from "../lib/math";
import { fuse, rbox, shadows, taper, tint } from "./kit";

const SHELL = 0xe7e2d5;
const JOINT = 0x2b2f2d;
const RUBBER = 0x3b413e;
const ACCENT = 0xe2342a;

const UPPER = 1.24;
const FORE = 1.12;
const SHOULDER = 0.96;
const KNUCKLES = 0.46;

/** Where things are held, in the hand's own frame: along the fingers (y) and out of the palm (z). */
const GRIP = { y: 0.54, z: 0.47 };
/** Angle between the palm and the direction the fingers close in. */
const JAW = Math.PI / 3;
const PAD = 0.05;

/** Spread (or thumb swing) followed by the three joint angles. */
export type DigitPose = [number, number, number, number];
export interface HandPose {
  fingers: [DigitPose, DigitPose, DigitPose, DigitPose];
  thumb: DigitPose;
}

const CURLED: DigitPose = [0, 1.42, 1.62, 0.95];
const TUCKED: DigitPose = [-0.42, 1.12, -0.7, -0.6];
const straight = (spread: number): DigitPose => [spread, 0.02, 0.07, 0.05];

export const GESTURES = {
  wave: {
    fingers: [straight(-0.2), straight(-0.06), straight(0.08), straight(0.22)],
    thumb: [1.3, 0.8, -0.18, -0.1],
  },
  peace: { fingers: [straight(-0.17), straight(0.12), CURLED, CURLED], thumb: TUCKED },
  rock: { fingers: [straight(-0.1), CURLED, CURLED, straight(0.14)], thumb: TUCKED },
  fist: { fingers: [CURLED, CURLED, CURLED, CURLED], thumb: TUCKED },
} satisfies Record<string, HandPose>;
export type Gesture = keyof typeof GESTURES;

const FINGERS = [
  { x: 0.187, lengths: [0.235, 0.15, 0.125] },
  { x: 0.063, lengths: [0.258, 0.17, 0.13] },
  { x: -0.063, lengths: [0.24, 0.16, 0.125] },
  { x: -0.187, lengths: [0.195, 0.125, 0.11] },
];
const THUMB = { x: 0.2, y: 0.13, z: 0.05, lengths: [0.25, 0.21, 0.165] };

/** A cylinder lying along x, for joints. */
const axle = (radius: number, length: number, segments = 28) =>
  new CylinderGeometry(radius, radius, length, segments).rotateZ(Math.PI / 2);

function segment(length: number, width: number, tip: boolean): BufferGeometry {
  const parts = [tint(axle(width * 0.47, width * 1.04, 20), JOINT)];
  if (tip) {
    parts.push(
      tint(rbox(width * 0.88, length, width * 0.86, width * 0.4).translate(0, length / 2, 0), RUBBER),
      tint(rbox(width * 0.7, length * 0.62, width * 0.3, width * 0.12).translate(0, length * 0.5, -width * 0.36), SHELL),
    );
  } else {
    const body = length - width * 0.5;
    parts.push(
      tint(rbox(width, body, width * 0.94, width * 0.34).translate(0, length / 2, 0), SHELL),
    );
  }
  return fuse(parts);
}

/** Joint angles that put a digit's tip at (y, z) from its base. `side` picks which way it bends. */
function reachTip(lengths: number[], y: number, z: number, tipBend: number, side: 1 | -1) {
  const [a, middle, end] = lengths;
  const ly = middle + end * Math.cos(tipBend);
  const lz = end * Math.sin(tipBend);
  const b = Math.hypot(ly, lz);
  const distance = clamp(Math.hypot(y, z), Math.abs(a - b) + 0.01, a + b - 0.001);
  const aim = Math.atan2(z, y);
  const bend = Math.acos(clamp((a * a + distance * distance - b * b) / (2 * a * distance), -1, 1));
  const first = aim + side * bend;
  const ty = distance * Math.cos(aim) - a * Math.cos(first);
  const tz = distance * Math.sin(aim) - a * Math.sin(first);
  return [first, Math.atan2(tz, ty) - first - Math.atan2(lz, ly), tipBend] as const;
}

/**
 * A small robot arm with a five-fingered hand. The arm is solved analytically,
 * so you say where the hand should be and everything behind it follows.
 */
export class HandModel {
  readonly group = new Group();
  /** Sits between thumb and fingers. Parent something to it to carry it. */
  readonly tool = new Object3D();
  /** How far from the base the hand can comfortably work. */
  static readonly REACH = { min: 1.0, max: 2.2 };

  private turret = new Group();
  private shoulder = new Group();
  private elbow = new Group();
  private wrist = new Group();
  private hand = new Group();
  private fingers: Group[][] = [];
  private thumb: Group[] = [];

  constructor({ bare = false }: { bare?: boolean } = {}) {
    if (!bare) for (const _ of this.build()) { /* straight through */ }
  }

  /**
   * Build the arm a part at a time, yielding between parts.
   *
   * A driver that ignores the yields gets the whole arm in one go, which is
   * what every caller but the desk wants. The desk awaits between parts, so
   * the arm never lands as one long task.
   */
  *build() {
    const material = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.46,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    });
    const part = (parent: Object3D, ...geometry: BufferGeometry[]) =>
      parent.add(new Mesh(fuse(geometry), material));

    part(
      this.group,
      tint(new CylinderGeometry(0.55, 0.6, 0.13, 56).translate(0, 0.065, 0), JOINT),
      tint(new CylinderGeometry(0.5, 0.5, 0.03, 56).translate(0, 0.145, 0), ACCENT),
    );
    yield;

    this.group.add(this.turret);
    part(
      this.turret,
      tint(new CylinderGeometry(0.4, 0.47, 0.34, 56).translate(0, 0.33, 0), SHELL),
      tint(new CylinderGeometry(0.33, 0.4, 0.05, 56).translate(0, 0.525, 0), JOINT),
      tint(rbox(0.1, 0.72, 0.4, 0.05).translate(-0.23, 0.78, 0), SHELL),
      tint(rbox(0.1, 0.72, 0.4, 0.05).translate(0.23, 0.78, 0), SHELL),
    );
    yield;

    this.shoulder.position.y = SHOULDER;
    this.turret.add(this.shoulder);
    const cable = new CatmullRomCurve3([
      new Vector3(0.06, 0.18, -0.13),
      new Vector3(0.06, 0.45, -0.24),
      new Vector3(0.06, 0.85, -0.25),
      new Vector3(0.06, 1.12, -0.13),
    ]);
    part(
      this.shoulder,
      tint(axle(0.17, 0.34), JOINT),
      tint(axle(0.1, 0.6), JOINT),
      tint(axle(0.065, 0.63), ACCENT),
      tint(rbox(0.3, UPPER - 0.2, 0.3, 0.12, 4).translate(0, UPPER / 2, 0), SHELL),
      tint(rbox(0.32, UPPER - 0.62, 0.1, 0.04).translate(0, UPPER / 2, 0.02), JOINT),
      tint(new TubeGeometry(cable, 24, 0.022, 8), JOINT),
    );
    yield;

    this.elbow.position.y = UPPER;
    this.shoulder.add(this.elbow);
    const forearm = rbox(0.27, FORE - 0.24, 0.27, 0.1, 4);
    taper(forearm, (y) => lerp(1.08, 0.78, y / (FORE - 0.24) + 0.5), "xz");
    part(
      this.elbow,
      tint(axle(0.19, 0.4), JOINT),
      tint(axle(0.075, 0.43), ACCENT),
      tint(forearm.translate(0, FORE / 2 + 0.02, 0), SHELL),
      tint(rbox(0.235, 0.3, 0.12, 0.04).translate(0, FORE * 0.42, -0.1), JOINT),
    );
    yield;

    this.wrist.position.y = FORE;
    this.elbow.add(this.wrist);
    this.wrist.add(this.hand);
    part(
      this.wrist,
      tint(new SphereGeometry(0.115, 28, 20), JOINT),
      tint(axle(0.045, 0.245), ACCENT),
    );
    part(
      this.hand,
      tint(new CylinderGeometry(0.15, 0.11, 0.09, 32).translate(0, 0.075, 0), JOINT),
      tint(rbox(0.49, 0.36, 0.165, 0.07, 4).translate(0, 0.28, 0), SHELL),
      tint(rbox(0.3, 0.2, 0.04, 0.02).translate(0, 0.27, -0.085), JOINT),
      tint(rbox(0.2, 0.032, 0.05, 0.012).translate(0, 0.27, -0.09), ACCENT),
      tint(rbox(0.38, 0.24, 0.04, 0.02).translate(0, 0.28, 0.076), RUBBER),
      tint(axle(0.052, 0.47).translate(0, KNUCKLES, 0), JOINT),
    );
    yield;

    for (const { x, lengths } of FINGERS) {
      this.fingers.push(this.buildDigit(material, [x, KNUCKLES, 0], lengths, 0.108, "ZXY"));
      yield;
    }
    this.thumb = this.buildDigit(material, [THUMB.x, THUMB.y, THUMB.z], THUMB.lengths, 0.128, "YXZ");
    yield;

    this.tool.position.set(0, GRIP.y, GRIP.z);
    // Line the tool up with the closing fingers, so held things hang straight down.
    this.tool.rotation.x = JAW;
    this.hand.add(this.tool);

    shadows(this.group);
    this.pose(0.5);
    this.placeTool(0, 1.2, 1.7, -0.3);
  }

  private buildDigit(
    material: MeshPhysicalMaterial,
    at: [number, number, number],
    lengths: number[],
    width: number,
    order: "ZXY" | "YXZ",
  ): Group[] {
    const joints: Group[] = [];
    let parent: Object3D = this.hand;
    lengths.forEach((length, i) => {
      const joint = new Group();
      if (i === 0) {
        joint.position.set(...at);
        joint.rotation.order = order;
      } else {
        joint.position.y = lengths[i - 1];
      }
      joint.add(new Mesh(segment(length, width, i === lengths.length - 1), material));
      parent.add(joint);
      joints.push(joint);
      parent = joint;
    });
    return joints;
  }

  /**
   * Close the hand around something `width` across, optionally blending
   * towards a gesture.
   */
  pose(width: number, gesture?: HandPose, amount = 0) {
    const half = width / 2 + PAD;
    const mix = (from: number, to: number) => (gesture ? lerp(from, to, amount) : from);

    // Fingers reach the far side of the object…
    const fy = GRIP.y + Math.sin(JAW) * half + Math.cos(JAW) * 0.05 - KNUCKLES;
    const fz = GRIP.z - Math.cos(JAW) * half + Math.sin(JAW) * 0.05;
    this.fingers.forEach((joints, i) => {
      const [a, b, c] = reachTip(FINGERS[i].lengths, fy, fz, 0.16, -1);
      const to = gesture?.fingers[i] ?? [0, 0, 0, 0];
      // …drawing together a little, the way fingertips do.
      const gather = FINGERS[i].x * 0.34;
      joints[0].rotation.x = mix(a, to[1]);
      joints[0].rotation.z = mix(gather, to[0]);
      joints[1].rotation.x = mix(b, to[2]);
      joints[2].rotation.x = mix(c, to[3]);
    });

    // …and the thumb comes round to meet them.
    const ty = GRIP.y - Math.sin(JAW) * half - THUMB.y;
    const tz = GRIP.z + Math.cos(JAW) * half - THUMB.z;
    const tx = 0.03 - THUMB.x;
    const [a, b, c] = reachTip(THUMB.lengths, ty, Math.hypot(tx, tz), -0.2, 1);
    const to = gesture?.thumb ?? [0, 0, 0, 0];
    this.thumb[0].rotation.y = mix(Math.atan2(tx, tz), to[0]);
    this.thumb[0].rotation.x = mix(a, to[1]);
    this.thumb[1].rotation.x = mix(b, to[2]);
    this.thumb[2].rotation.x = mix(c, to[3]);
  }

  /** Where the wrist has to be for the grip point to be at (x, y, z). */
  static wristFor(x: number, y: number, z: number, pitch: number): [number, number, number] {
    const out = GRIP.y * Math.cos(pitch) + GRIP.z * Math.sin(pitch);
    const up = GRIP.y * Math.sin(pitch) - GRIP.z * Math.cos(pitch);
    const reach = Math.hypot(x, z);
    const k = (reach - out) / reach;
    return [x * k, y - up, z * k];
  }

  /** Put the grip point at a position relative to the base, with the palm at `pitch`. */
  placeTool(x: number, y: number, z: number, pitch: number, roll = 0) {
    this.placeWrist(...HandModel.wristFor(x, y, z, pitch), pitch, roll);
  }

  /** Put the wrist at a position relative to the base. A pitch of 90° points the hand up. */
  placeWrist(x: number, y: number, z: number, pitch: number, roll = 0) {
    this.placeArm(Math.atan2(x, z), Math.hypot(x, z), y, pitch, roll);
  }

  private placeArm(yaw: number, out: number, y: number, pitch: number, roll: number) {
    const rise = y - SHOULDER;
    const distance = clamp(Math.hypot(out, rise), 0.4, UPPER + FORE - 0.01);
    const aim = Math.atan2(rise, out);
    const cos = (UPPER * UPPER + distance * distance - FORE * FORE) / (2 * UPPER * distance);
    const upper = aim + Math.acos(clamp(cos, -1, 1));
    const fore = Math.atan2(
      distance * Math.sin(aim) - UPPER * Math.sin(upper),
      distance * Math.cos(aim) - UPPER * Math.cos(upper),
    );
    this.turret.rotation.y = yaw;
    this.shoulder.rotation.x = Math.PI / 2 - upper;
    this.elbow.rotation.x = upper - fore;
    this.wrist.rotation.x = fore - pitch;
    this.hand.rotation.y = roll;
  }
}
