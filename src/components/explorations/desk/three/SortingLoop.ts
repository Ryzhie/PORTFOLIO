import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { easeInOut, lerp, smooth } from "../lib/math";
import { fuse, rbox, shadows, taper } from "./kit";
import { HandModel } from "./HandModel";

const RADIUS = 1.72;
const TRAY_FLOOR = 0.045;
/** Where each thing sits, as an angle from straight ahead. Mirrored for the other tray. */
const SLOTS = [0.86, 1.22, 1.58, 1.94];

interface Item {
  object: Object3D;
  width: number;
  /** Height of its centre when resting in a tray. */
  rest: number;
}

/** A shallow tray curved to match the arm's sweep. */
function tray(side: 1 | -1, material: MeshStandardMaterial): Mesh {
  const from = SLOTS[0] - 0.21;
  const to = SLOTS[3] + 0.21;
  const inner = RADIUS - 0.33;
  const outer = RADIUS + 0.33;
  const sector = (grow: number) => {
    const shape = new Shape();
    // Drawn in x/-z so that angle zero is straight ahead once laid flat.
    const a = (angle: number) => angle - Math.PI / 2;
    shape.absarc(0, 0, outer + grow, a(from) - grow / outer, a(to) + grow / outer, false);
    shape.absarc(0, 0, inner - grow, a(to) + grow / inner, a(from) - grow / inner, true);
    shape.closePath();
    return shape;
  };
  const base = new ExtrudeGeometry(sector(0.05), { depth: 0.045, bevelEnabled: false, curveSegments: 48 });
  const rimShape = sector(0.05);
  rimShape.holes.push(sector(0));
  const rim = new ExtrudeGeometry(rimShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 48,
  });
  const geometry = fuse([base, rim]).rotateX(-Math.PI / 2);
  if (side === -1) geometry.scale(-1, 1, 1);
  if (side === -1) geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

function things(): Item[] {
  const gloss = (color: number, roughness = 0.35, metalness = 0) =>
    new MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: metalness ? 0 : 0.4 });

  const block = new Mesh(rbox(0.32, 0.32, 0.32, 0.05, 4), gloss(0xd9a441));
  const ball = new Mesh(new SphereGeometry(0.17, 40, 28), gloss(0xc98d55, 0.5));

  const knob = new Mesh(
    fuse([
      new CylinderGeometry(0.155, 0.165, 0.2, 40),
      new CylinderGeometry(0.12, 0.15, 0.03, 40).translate(0, 0.115, 0),
      ...Array.from({ length: 28 }, (_, i) =>
        new BoxGeometry(0.012, 0.19, 0.012).translate(0.163, 0, 0).rotateY((i / 28) * Math.PI * 2),
      ),
    ]),
    gloss(0xc7a253, 0.28, 1),
  );

  // An Escape key, because every keyboard person has a spare.
  const cap = rbox(0.34, 0.2, 0.34, 0.04, 4);
  taper(cap, (y) => lerp(1, 0.76, (y + 0.1) / 0.2), "xz");
  const key = new Mesh(cap, gloss(0xe2342a, 0.5));

  return [
    { object: block, width: 0.32, rest: 0.16 },
    { object: ball, width: 0.33, rest: 0.17 },
    { object: knob, width: 0.33, rest: 0.1 },
    { object: key, width: 0.3, rest: 0.1 },
  ];
}

/**
 * The hand's day job: move everything from the left tray to the right one,
 * then put it all back. The whole routine is a function of one number, so it
 * can be played, sped up, or run backwards.
 */
export class SortingLoop {
  readonly group = new Group();
  readonly hand: HandModel;

  private items = things();
  private carrier = new Vector3();
  private trayMaterial: MeshStandardMaterial;

  constructor(trayColor = 0x689169, { bare = false }: { bare?: boolean } = {}) {
    this.trayMaterial = new MeshStandardMaterial({ color: trayColor, roughness: 0.75, side: 2 });
    this.hand = new HandModel({ bare: true });
    if (!bare) for (const _ of this.build()) { /* straight through */ }
  }

  /**
   * The arm, the trays and the things, a part at a time.
   *
   * A driver that ignores the yields gets the whole thing in one go, which is
   * what every caller but the desk wants. The desk awaits between parts, so
   * the arm never lands as one long task.
   */
  *build() {
    yield* this.hand.build();
    this.group.add(this.hand.group, tray(1, this.trayMaterial), tray(-1, this.trayMaterial));
    yield;
    for (const { object } of this.items) this.group.add(object);
    shadows(this.group);
    this.update(0);
  }

  setTrayColor(color: number) {
    this.trayMaterial.color.setHex(color);
  }

  update(phase: number) {
    const count = SLOTS.length;
    const cycles = count * 2;
    const at = ((phase % cycles) + cycles) % cycles;
    const cycle = Math.floor(at);
    const t = at - cycle;

    /** Each cycle moves one item, outwards for the first half and back for the second. */
    const jobAt = (c: number) => {
      const n = (c + cycles) % cycles;
      const side = n < count ? -1 : 1;
      return { item: n % count, from: side * SLOTS[n % count], to: -side * SLOTS[n % count] };
    };
    const job = jobAt(cycle);
    const previous = jobAt(cycle - 1);
    const item = this.items[job.item];

    const fetch = easeInOut(smooth(0, 0.25, t));
    const carry = easeInOut(smooth(0.45, 0.76, t));
    const yaw = t < 0.42 ? lerp(previous.to, job.from, fetch) : lerp(job.from, job.to, carry);

    const down =
      smooth(0.2, 0.32, t) - smooth(0.4, 0.52, t) + smooth(0.72, 0.84, t) - smooth(0.9, 1, t);
    const closed = smooth(0.32, 0.39, t) - smooth(0.85, 0.91, t);
    const holding = t > 0.385 && t < 0.855;

    const rest = TRAY_FLOOR + item.rest;
    const swing = Math.sin(Math.PI * (t < 0.42 ? fetch : carry));
    const height = lerp(1.18 + swing * 0.12, rest, down);
    const radius = RADIUS - swing * 0.22;
    const pitch = lerp(-0.2, -Math.PI / 6, down) + swing * 0.1;
    const x = Math.sin(yaw) * radius;
    const z = Math.cos(yaw) * radius;

    this.hand.placeTool(x, height, z, pitch);
    this.hand.pose(item.width + (1 - closed) * 0.24);

    this.items.forEach(({ object, rest: r }, i) => {
      if (i === job.item && holding) {
        this.hand.tool.getWorldPosition(this.carrier);
        object.position.copy(this.group.worldToLocal(this.carrier));
        // Stay level with the jaw, which tips slightly in transit.
        object.rotation.set(-Math.PI / 6 - pitch, yaw, 0, "YXZ");
        return;
      }
      const outbound = cycle < count;
      const moved = i < job.item || (i === job.item && t >= 0.855);
      const angle = SLOTS[i] * (outbound === moved ? 1 : -1);
      object.position.set(Math.sin(angle) * RADIUS, TRAY_FLOOR + r, Math.cos(angle) * RADIUS);
      object.rotation.set(0, angle, 0);
    });
  }
}
