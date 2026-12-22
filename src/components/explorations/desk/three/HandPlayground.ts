import { Body, Box as BoxShape, Plane as PlaneShape, SAPBroadphase, Vec3, World } from "cannon-es";
import {
  Color,
  type BufferGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  Quaternion,
  Raycaster,
  RingGeometry,
  Spherical,
  Vector2,
  Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clamp, clamp01, damp, lerp, smooth } from "../lib/math";
import { readTheme, type ThemeColors, watchTheme } from "../theme";
import { GESTURES, type Gesture, HandModel } from "./HandModel";
import { disposeTree, rbox } from "./kit";
import { type BoardColors, contactShadow, lights, paperSweep, plywood, softboxes, Studio, underShadow } from "./studio";

export interface HandStatus {
  /** Height of the tallest stack, in centimetres. */
  height: number;
  doing: "stacking" | "tidying" | null;
  holding: boolean;
}

interface Block {
  mesh: Mesh;
  body: Body;
  half: Vector3;
  home: [x: number, z: number];
}

/** One leg of a movement: go here with the fingers this far apart, then do something. */
interface Leg {
  to: () => [x: number, y: number, z: number];
  grip: number;
  near?: number;
  hold?: number;
  done?: () => void;
}

interface Held {
  block: Block;
  /** Orientation relative to the arm, snapped square to the fingers. */
  square: Quaternion;
  half: Vector3;
  rotation: Quaternion;
}

const BASE = new Vector3(0, 0, -1.3);
const UP = new Vector3(0, 1, 0);
const REACH = { min: 1.02, max: 2.16, angle: 2.05 };
const OPEN = 0.52;
const PITCH = -Math.PI / 6;
const SIDE = 0.34;
/** Where the hand builds its tower: straight ahead of the base. */
const TOWER: [number, number] = [0, BASE.z + 1.62];

const boardColors = (theme: ThemeColors): BoardColors => ({
  face: theme.elevated,
  edgeA: theme.ruleStrong,
  edgeB: theme.surface,
  grainDark: theme.rule,
  grainLight: theme.inkMuted,
  disc: theme.surface,
  discSide: theme.rule,
  gap: theme.ruleStrong,
});

/** Position to the base's polar coordinates, kept to where the arm can go. */
function polar(x: number, z: number) {
  const dx = x - BASE.x;
  const dz = z - BASE.z;
  return {
    angle: clamp(Math.atan2(dx, dz), -REACH.angle, REACH.angle),
    radius: clamp(Math.hypot(dx, dz), REACH.min, REACH.max),
  };
}
const planar = (angle: number, radius: number): [number, number] => [
  BASE.x + Math.sin(angle) * radius,
  BASE.z + Math.cos(angle) * radius,
];

/** The hand under your control, on a table of blocks that fall over like real ones. */
export class HandPlayground {
  private studio: Studio;
  private hand = new HandModel();
  private world = new World({ gravity: new Vec3(0, -13, 0), allowSleep: true });
  private blocks: Block[] = [];
  private orbit: OrbitControls;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private table = new Plane(UP, 0);
  private ghost: Mesh<BufferGeometry, MeshBasicMaterial>;
  private ring: Mesh;

  /** Where the hand is now, in the base's polar coordinates. */
  private tool = { angle: 0.5, radius: 1.5, y: 1.1, grip: OPEN };
  private plan: Leg[] = [];
  private waited = 0;
  private held: Held | null = null;
  private wanted: Block | null = null;
  /** Where the pointer says a held block should go. */
  private landing: [number, number] | null = null;
  private dropping = false;
  private errands: { block: Block; to: [number, number] }[] = [];
  private press: { x: number; y: number; moved: boolean; block: Block | null } | null = null;
  private hovering: [number, number] | null = null;
  private show: { name: Gesture; time: number } | null = null;
  private posing = 0;
  private pose: Gesture = "wave";

  private status: HandStatus = { height: 0, doing: null, holding: false };
  private abort = new AbortController();
  private scratch = new Vector3();
  private turn = new Quaternion();
  private theme: ThemeColors;
  private colors: BoardColors;
  private sweep: Mesh;
  private board: Mesh;
  private plankMaterials: MeshPhysicalMaterial[] = [];
  private unwatchTheme: () => void;
  private activeUntil = 0;
  private still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    host: HTMLElement,
    private onStatus: (status: HandStatus) => void,
  ) {
    const studio = (this.studio = new Studio(host));
    const { scene, camera, renderer, canvas } = studio;
    this.theme = readTheme(host);
    this.colors = boardColors(this.theme);
    scene.background = new Color(this.theme.canvas);
    scene.environment = softboxes(renderer);
    scene.environmentIntensity = 0.52;
    const { key, fill } = lights(scene, 4.2);
    key.color.set(0xfff4e4);
    key.intensity = 2.35;
    key.position.set(-4, 9, 6);
    key.shadow.radius = 5;
    fill.color.set(0xe6eeec);
    fill.intensity = 1.05;

    this.sweep = paperSweep(this.theme.canvas, { floor: -0.3, wall: -6 });
    this.board = plywood(5.9, 4.1, this.colors);
    this.board.position.z = -0.45;
    this.board.add(underShadow(5.9, 4.1, 0.3));
    this.hand.group.position.copy(BASE);
    const contact = contactShadow(1.9, 1.9, 0.4);
    contact.position.set(BASE.x, 0.012, BASE.z);
    scene.add(this.sweep, this.board, contact, this.hand.group);

    this.addPhysics();
    this.addBlocks();

    this.ghost = new Mesh(
      this.blocks[0].mesh.geometry,
      new MeshBasicMaterial({ color: this.theme.pageHue, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.ring = new Mesh(
      new RingGeometry(0.2, 0.225, 40).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ color: this.theme.ink, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    this.ghost.visible = this.ring.visible = false;
    scene.add(this.ghost, this.ring);

    // Registered first, so grabbing a block can hold off the orbit controls.
    this.listen();
    this.orbit = new OrbitControls(camera, canvas);
    Object.assign(this.orbit, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      dampingFactor: 0.07,
      rotateSpeed: 0.5,
      minPolarAngle: 0.35,
      maxPolarAngle: 1.5,
      minAzimuthAngle: -1.3,
      maxAzimuthAngle: 1.3,
    });
    this.orbit.target.set(0, 0.62, -0.3);
    camera.position.setFromSphericalCoords(10, 1.14, 0.3).add(this.orbit.target);
    studio.onResize = () => this.fit();
    studio.onFrame = (dt, time) => this.frame(dt, time);
    this.fit();
    this.unwatchTheme = watchTheme(host, (colors) => {
      this.theme = colors;
      this.colors = boardColors(colors);
      this.applyTheme();
    });
    studio.renderOnce();
  }

  private applyTheme() {
    this.studio.scene.background = new Color(this.theme.canvas);
    (this.sweep.material as MeshStandardMaterial).color.setHex(this.theme.canvas);
    (this.ghost.material as MeshBasicMaterial).color.setHex(this.theme.pageHue);
    (this.ring.material as MeshBasicMaterial).color.setHex(this.theme.ink);
    for (const material of this.plankMaterials) material.color.setHex(this.theme.pageHue);
    this.studio.scene.remove(this.board);
    disposeTree(this.board);
    this.board = plywood(5.9, 4.1, this.colors);
    this.board.position.z = -0.45;
    this.board.add(underShadow(5.9, 4.1, 0.3));
    this.studio.scene.add(this.board);
    if (!this.studio.running) this.studio.renderOnce();
  }

  private wake(ms = 1500) {
    this.activeUntil = performance.now() + ms;
    this.studio.start();
  }

  private addPhysics() {
    this.world.broadphase = new SAPBroadphase(this.world);
    this.world.defaultContactMaterial.friction = 0.6;
    this.world.defaultContactMaterial.restitution = 0.02;
    (this.world.solver as unknown as { iterations: number }).iterations = 24;
    const ground = new Body({ mass: 0, shape: new PlaneShape() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
  }

  private addBlocks() {
    const cube: [number, number, number] = [SIDE, SIDE, SIDE];
    const plank: [number, number, number] = [0.8, 0.17, SIDE];
    const pieces: [size: [number, number, number], color: number, angle: number, radius: number][] = [
      [cube, 0xe2342a, -0.72, 1.86],
      [cube, 0xf5f4ee, -1.02, 1.72],
      [cube, 0x1c9a50, -1.34, 1.78],
      [cube, 0xf7cf23, 0.7, 1.9],
      [cube, 0x1d59bd, 1.0, 1.72],
      [cube, 0xf27c1c, 1.32, 1.8],
      [plank, this.theme.pageHue, -1.18, 1.16],
      [plank, this.theme.pageHue, 1.16, 1.16],
    ];
    for (const [size, color, angle, radius] of pieces) {
      const half = new Vector3(...size).multiplyScalar(0.5);
      const material = new MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 });
      if (size[0] > 0.5) this.plankMaterials.push(material);
      const mesh = new Mesh(rbox(...size, 0.03, 4), material);
      mesh.castShadow = mesh.receiveShadow = true;
      const [x, z] = planar(angle, radius);
      const body = new Body({
        mass: size[0] > 0.5 ? 1.1 : 1,
        shape: new BoxShape(new Vec3(half.x, half.y, half.z)),
        position: new Vec3(x, half.y, z),
        sleepSpeedLimit: 0.14,
        sleepTimeLimit: 0.4,
        linearDamping: 0.04,
        angularDamping: 0.12,
      });
      body.quaternion.setFromAxisAngle(new Vec3(0, 1, 0), angle);
      this.world.addBody(body);
      this.studio.scene.add(mesh);
      this.blocks.push({ mesh, body, half, home: [x, z] });
    }
  }

  private fit() {
    const { camera, width, height } = this.studio;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const tall = width < height * 0.9;
    const radius = Math.max(3.5 / (2 * tan * 0.76), (tall ? 4.5 : 5.5) / (2 * tan * (width / height)));
    const offset = camera.position.clone().sub(this.orbit.target).setLength(radius);
    camera.position.copy(this.orbit.target).add(offset);
    camera.setViewOffset(width, height, 0, height * (tall ? 0.09 : 0.055), width, height);
  }

  private set(change: Partial<HandStatus>) {
    const next = { ...this.status, ...change };
    if (Object.entries(next).every(([k, v]) => this.status[k as keyof HandStatus] === v)) return;
    this.status = next;
    this.onStatus(next);
  }

  private listen() {
    const { canvas } = this.studio;
    const on = { signal: this.abort.signal };
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.wake();
      const found = this.point(e);
      const busy = this.errands.length > 0 || this.status.doing !== null;
      const block = busy ? null : found.block;
      this.press = { x: e.clientX, y: e.clientY, moved: false, block };
      // With something in hand, a press anywhere on the table means "put it there".
      const aiming = !busy && (this.held !== null || this.wanted !== null);
      this.orbit.enabled = !block && !(aiming && e.pointerType !== "touch");
      if (block && !this.held && !this.wanted) this.fetch(block);
    }, on);
    window.addEventListener("pointermove", (e) => {
      if (this.press && Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) > 6) this.press.moved = true;
      if (e.target !== canvas) return;
      this.wake();
      const turning = this.press && !this.press.block && this.orbit.enabled;
      if (turning) return;
      const { at, block } = this.point(e);
      if (at) {
        if (this.held || this.wanted) this.landing = at;
        if (e.pointerType !== "touch") this.hovering = at;
      }
      canvas.style.cursor = this.held || this.press?.block ? "grabbing" : block ? "grab" : "";
    }, on);
    window.addEventListener("pointerup", (e) => {
      this.wake();
      const press = this.press;
      this.press = null;
      this.orbit.enabled = true;
      if (!press || e.target !== canvas) return;
      const carrying = this.held !== null || this.wanted !== null;
      if (press.block && press.moved && carrying) this.dropping = true;
      else if (!press.moved && this.held) {
        const { at } = this.point(e);
        if (at) this.landing = at;
        this.dropping = true;
      }
    }, on);
    window.addEventListener("pointercancel", () => {
      if (this.press?.block) this.dropping = true;
      this.press = null;
      this.orbit.enabled = true;
    }, on);
    canvas.addEventListener("pointerleave", () => {
      this.hovering = null;
      this.wake();
    }, on);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.wake();
      const offset = this.studio.camera.position.clone().sub(this.orbit.target);
      const at = new Spherical().setFromVector3(offset);
      at.theta = clamp(at.theta + e.deltaY * 0.0014, -1.3, 1.3);
      this.studio.camera.position.copy(this.orbit.target).add(offset.setFromSpherical(at));
    }, { ...on, passive: false });
  }

  /** What's under the pointer: a block, and the place on the table or stack it's over. */
  private point(e: PointerEvent): { block: Block | null; at: [number, number] | null } {
    const box = this.studio.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.raycaster.setFromCamera(this.pointer, this.studio.camera);
    const loose = this.blocks.filter((b) => b !== this.held?.block);
    const hit = this.raycaster.intersectObjects(loose.map((b) => b.mesh), false)[0];
    if (hit) {
      const block = loose.find((b) => b.mesh === hit.object)!;
      // Pull towards the middle of whatever is underneath, so stacks come out straight.
      const { x, z } = block.body.position;
      return { block, at: [lerp(x, hit.point.x, 0.2), lerp(z, hit.point.z, 0.2)] };
    }
    const spot = this.raycaster.ray.intersectPlane(this.table, this.scratch);
    if (!spot) return { block: null, at: null };
    const { angle, radius } = polar(spot.x, spot.z);
    return { block: null, at: planar(angle, radius) };
  }

  /** How a block would sit in the fingers: turned square to them, thin side across. */
  private squareUp(block: Block, angle: number) {
    const { x, y, z, w } = block.body.quaternion;
    const relative = new Quaternion().setFromAxisAngle(UP, -angle).multiply(new Quaternion(x, y, z, w));
    const m = new Matrix4().makeRotationFromQuaternion(relative);
    // Snap to the nearest right-angled orientation, strongest axis first.
    const columns = [0, 1, 2].map((c) => new Vector3().setFromMatrixColumn(m, c));
    const snap = (v: Vector3, taken: number[]) => {
      const free = [0, 1, 2].filter((i) => !taken.includes(i));
      const i = free.reduce((a, b) => (Math.abs(v.getComponent(b)) > Math.abs(v.getComponent(a)) ? b : a));
      const sign = Math.sign(v.getComponent(i)) || 1;
      return { index: i, axis: new Vector3().setComponent(i, sign) };
    };
    const first = snap(columns[0], []);
    const second = snap(columns[1], [first.index]);
    const third = first.axis.clone().cross(second.axis);
    const square = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(first.axis, second.axis, third));
    const size = (q: Quaternion) => {
      const v = block.half.clone().applyQuaternion(q);
      return new Vector3(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
    };
    let half = size(square);
    if (half.z * 2 > 0.5) {
      square.premultiply(new Quaternion().setFromAxisAngle(UP, Math.PI / 2));
      half = size(square);
    }
    return { square, half };
  }

  /** Height of whatever is directly under a footprint. */
  private groundAt(x: number, z: number, reach: number, ignore?: Block): number {
    let top = 0;
    for (const block of this.blocks) {
      if (block === ignore) continue;
      block.body.updateAABB();
      const { lowerBound: low, upperBound: high } = block.body.aabb;
      const near = 0.03;
      if (x + reach - near < low.x || x - reach + near > high.x) continue;
      if (z + reach - near < low.z || z - reach + near > high.z) continue;
      top = Math.max(top, high.y);
    }
    return top;
  }

  private fetch(block: Block, to?: [number, number]) {
    this.wake(60000);
    this.show = null;
    this.wanted = block;
    this.landing = to ?? null;
    this.dropping = !!to;
    this.waited = 0;
    const centre = (lift = 0) => (): [number, number, number] => {
      const { x, y, z } = block.body.position;
      return [x, y + lift, z];
    };
    const width = () => this.squareUp(block, polar(block.body.position.x, block.body.position.z).angle).half.z * 2;
    const wide = width() + 0.24;
    this.plan = [
      { to: centre(0.36), grip: wide, near: 0.09 },
      { to: centre(), grip: wide, near: 0.022 },
      { to: centre(), grip: width(), near: 0.03, hold: 0.12, done: () => this.take(block) },
    ];
  }

  private take(block: Block) {
    const { square, half } = this.squareUp(block, this.tool.angle);
    const { x, y, z, w } = block.body.quaternion;
    block.body.type = Body.KINEMATIC;
    block.body.velocity.setZero();
    block.body.angularVelocity.setZero();
    this.held = { block, square, half, rotation: new Quaternion(x, y, z, w) };
    this.wanted = null;
    this.ghost.geometry = block.mesh.geometry;
    this.set({ holding: true });
  }

  private place([x, z]: [number, number]) {
    this.wake(60000);
    const { half, block } = this.held!;
    const width = half.z * 2;
    const rest = () => this.groundAt(x, z, Math.max(half.x, half.z) * 0.92, block) + half.y;
    this.dropping = false;
    this.waited = 0;
    this.plan = [
      { to: () => [x, rest() + 0.3, z], grip: width, near: 0.07 },
      { to: () => [x, rest() + 0.004, z], grip: width, near: 0.014, hold: 0.08, done: () => this.letGo() },
      { to: () => [x, rest() + 0.004, z], grip: width + 0.22, near: 0.05, hold: 0.1 },
      { to: () => [x, this.groundAt(x, z, 0.2) + 0.46, z], grip: OPEN, near: 0.14 },
    ];
  }

  private letGo() {
    this.wake(60000);
    const { body } = this.held!.block;
    body.type = Body.DYNAMIC;
    body.velocity.setZero();
    body.angularVelocity.setZero();
    body.wakeUp();
    this.held = null;
    this.landing = null;
    this.set({ holding: false });
  }

  /** Have the hand build a tower on its own. */
  stack() {
    if (this.status.doing || this.held || this.wanted) return;
    this.wake(60000);
    const [x, z] = TOWER;
    const inTheWay = this.blocks.filter(({ body, home }) => {
      const near = Math.hypot(body.position.x - x, body.position.z - z) < 0.6;
      return near && Math.hypot(home[0] - x, home[1] - z) > 0.6;
    });
    const cubes = this.blocks.slice(0, 6);
    const highestFirst = (a: Block, b: Block) => b.body.position.y - a.body.position.y;
    this.errands = [
      ...inTheWay.sort(highestFirst).map((block) => ({ block, to: block.home })),
      ...cubes.map((block) => ({ block, to: TOWER })),
    ];
    this.show = null;
    this.set({ doing: "stacking" });
  }

  /** Have the hand put every block back where it started. */
  tidy() {
    if (this.status.doing || this.held || this.wanted) return;
    this.wake(60000);
    this.errands = this.blocks
      .filter(({ body, home }) => Math.hypot(body.position.x - home[0], body.position.z - home[1]) > 0.09 || body.position.y > 0.3)
      .sort((a, b) => b.body.position.y - a.body.position.y)
      .map((block) => ({ block, to: block.home }));
    this.show = null;
    if (this.errands.length) this.set({ doing: "tidying" });
  }

  /** Finish what it's holding, then leave the rest. */
  halt() {
    this.errands = [];
  }

  gesture(name: Gesture) {
    if (this.held || this.wanted || this.status.doing) return;
    this.pose = name;
    this.show = { name, time: 0 };
    this.wake(4000);
  }

  /** The tallest thing the hand would pass over on its way somewhere. */
  private clearance(angle: number, ignore?: Block) {
    const from = Math.min(this.tool.angle, angle) - 0.26;
    const to = Math.max(this.tool.angle, angle) + 0.26;
    let top = 0;
    for (const block of this.blocks) {
      if (block === ignore || block === this.wanted) continue;
      const at = Math.atan2(block.body.position.x - BASE.x, block.body.position.z - BASE.z);
      if (at < from || at > to) continue;
      block.body.updateAABB();
      top = Math.max(top, block.body.aabb.upperBound.y);
    }
    return top;
  }

  private steer(dt: number) {
    if (!this.plan.length) {
      if (this.held && this.dropping) this.place(this.landing ?? planar(this.tool.angle, this.tool.radius));
      else if (!this.held && !this.wanted) {
        const errand = this.errands.shift();
        if (errand) this.fetch(errand.block, errand.to);
        else if (this.status.doing) this.set({ doing: null });
      }
    }

    // Where to go: the current leg, or wherever the pointer is.
    let [x, z] = planar(0.42, 1.55);
    let y = 1.05;
    let grip = OPEN;
    const leg = this.plan[0];
    if (leg) {
      [x, y, z] = leg.to();
      grip = leg.grip;
    } else if (this.held) {
      [x, z] = this.landing ?? planar(this.tool.angle, this.tool.radius);
      const { half, block } = this.held;
      y = this.groundAt(x, z, Math.max(half.x, half.z), block) + half.y + 0.42;
      grip = half.z * 2;
    } else if (this.hovering && !this.show) {
      [x, z] = this.hovering;
      y = this.groundAt(x, z, 0.12) + 0.62;
    }

    const target = polar(x, z);
    const aside = Math.abs(target.angle - this.tool.angle) * target.radius + Math.abs(target.radius - this.tool.radius);
    if (aside > 0.1) {
      // Go up and over, not through.
      const drop = this.held ? this.held.half.y : 0.12;
      const over = this.clearance(target.angle, this.held?.block) + drop + 0.16;
      y = Math.max(y, over);
      if (this.tool.y < over - 0.12) {
        target.angle = lerp(this.tool.angle, target.angle, 0.04);
        target.radius = this.tool.radius;
      }
    }
    const ease = (from: number, to: number, rate: number, limit: number) =>
      from + clamp(damp(from, to, rate, dt) - from, -limit * dt, limit * dt);
    this.tool.angle = ease(this.tool.angle, target.angle, 8, 2.7);
    this.tool.radius = ease(this.tool.radius, target.radius, 8, 2.6);
    this.tool.y = ease(this.tool.y, y, 9, 2.9);
    this.tool.grip = ease(this.tool.grip, grip, 16, 2.4);

    if (leg) {
      const off = Math.hypot(
        (target.angle - this.tool.angle) * target.radius,
        target.radius - this.tool.radius,
        y - this.tool.y,
      );
      const ready = off < (leg.near ?? 0.05) && (!leg.hold || Math.abs(this.tool.grip - leg.grip) < 0.03);
      if (ready) this.waited += dt;
      if (ready && this.waited >= (leg.hold ?? 0)) {
        this.waited = 0;
        this.plan.shift();
        leg.done?.();
      }
    }
  }

  private frame(dt: number, time: number) {
    if (dt > 0) {
      this.steer(dt);
      this.carry(dt);
      this.world.step(1 / 120, dt, 8);
    }
    for (const { mesh, body } of this.blocks) {
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
      // Anything that falls off the board comes home.
      if (Math.abs(body.position.x) > 3.4 || body.position.z > 2 || body.position.z < -2.9) this.sendHome(mesh);
    }
    this.moveHand(dt, time);
    this.showLanding();
    const orbitMoved = this.orbit.update();

    const settled = this.blocks.filter((b) => b !== this.held?.block && b.body.velocity.lengthSquared() < 0.02);
    const top = settled.reduce((most, { body }) => {
      body.updateAABB();
      return Math.max(most, body.aabb.upperBound.y);
    }, 0);
    this.set({ height: Math.round(top * 10 * 2) / 2 });

    const moving = this.world.bodies.some(
      (b) =>
        b.type === Body.DYNAMIC &&
        (b.velocity.lengthSquared() > 0.001 || b.angularVelocity.lengthSquared() > 0.001 || b.sleepState !== Body.SLEEPING),
    );
    const active =
      this.plan.length > 0 ||
      this.errands.length > 0 ||
      this.held !== null ||
      this.wanted !== null ||
      this.show !== null ||
      this.posing > 0.001 ||
      this.dropping ||
      moving ||
      orbitMoved ||
      performance.now() < this.activeUntil;
    if (!active) this.studio.stop();
  }

  private sendHome(mesh: Mesh) {
    const { body, home, half } = this.blocks.find((b) => b.mesh === mesh)!;
    body.position.set(home[0], half.y + 0.4, home[1]);
    body.quaternion.set(0, 0, 0, 1);
    body.velocity.setZero();
    body.angularVelocity.setZero();
  }

  /** Keep a held block between the fingers. */
  private carry(dt: number) {
    if (!this.held) return;
    const { block, square, rotation } = this.held;
    const [x, z] = planar(this.tool.angle, this.tool.radius);
    const target = this.turn.setFromAxisAngle(UP, this.tool.angle).multiply(square);
    rotation.slerp(target, 1 - Math.exp(-dt * 22));
    const { body } = block;
    body.velocity.set((x - body.position.x) / dt, (this.tool.y - body.position.y) / dt, (z - body.position.z) / dt);
    body.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  private moveHand(dt: number, time: number) {
    const [x, z] = planar(this.tool.angle, this.tool.radius);
    const pitch = lerp(PITCH, PITCH + 0.22, smooth(0.5, 1.2, this.tool.y) * (this.held || this.plan.length ? 0 : 1));
    const work = HandModel.wristFor(x - BASE.x, this.tool.y, z - BASE.z, pitch);

    if (this.show) {
      this.show.time += dt;
      if (this.show.time > 3) this.show = null;
    }
    this.posing = this.still ? (this.show ? 1 : 0) : damp(this.posing, this.show ? 1 : 0, 6, dt);
    const k = smooth(0, 1, this.posing);
    if (k < 0.001) {
      this.hand.placeWrist(...work, pitch);
      this.hand.pose(this.tool.grip);
      return;
    }

    // Gestures are aimed at whoever is watching.
    const eye = this.studio.camera.position;
    const facing = Math.atan2(eye.x - BASE.x, eye.z - BASE.z);
    const t = this.still ? 0 : (this.show?.time ?? 3);
    let out = 0.75;
    let height = 1.55;
    let upright = Math.PI / 2 - 0.12;
    let roll = 0;
    let sway = 0;
    if (this.pose === "wave") {
      sway = Math.sin(t * 7.5) * 0.17;
      roll = Math.sin(t * 7.5) * 0.3;
    } else if (this.pose === "fist") {
      upright = 0.12;
      height = 1.25;
      const punch = Math.exp(-Math.pow((t - 1.25) / 0.28, 2));
      out = 0.85 + punch * 0.62;
    } else {
      sway = this.still ? 0 : Math.sin(time * 1.7) * 0.03;
    }
    const angle = facing + sway / out;
    const lifted: [number, number, number] = [Math.sin(angle) * out, height, Math.cos(angle) * out];
    this.hand.placeWrist(
      lerp(work[0], lifted[0], k),
      lerp(work[1], lifted[1], k),
      lerp(work[2], lifted[2], k),
      lerp(pitch, upright, k),
      roll * k,
    );
    this.hand.pose(this.tool.grip, GESTURES[this.pose], clamp01(k * 1.1));
  }

  /** Preview where a held block will land, and where a free hand is hovering. */
  private showLanding() {
    const held = this.held;
    const aiming = held !== null && this.landing !== null && this.plan.length === 0 && !this.dropping;
    this.ghost.visible = aiming;
    if (held && aiming) {
      const [x, z] = this.landing!;
      const { half, block, square } = held;
      const y = this.groundAt(x, z, Math.max(half.x, half.z) * 0.92, block) + half.y;
      this.ghost.position.set(x, y + 0.002, z);
      this.ghost.quaternion.setFromAxisAngle(UP, polar(x, z).angle).multiply(square);
    }
    const free = !held && !this.wanted && !this.status.doing && this.hovering !== null && !this.show;
    this.ring.visible = free;
    if (free) {
      const [x, z] = this.hovering!;
      this.ring.position.set(x, this.groundAt(x, z, 0.02) + 0.006, z);
    }
  }

  dispose() {
    this.abort.abort();
    this.unwatchTheme();
    this.orbit.dispose();
    this.studio.dispose();
  }
}
