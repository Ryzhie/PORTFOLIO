import {
  Box3,
  BoxGeometry,
  type CanvasTexture,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { clamp, clamp01, damp, lerp, smooth } from "../lib/math";
import { invertTurn, parseMoves } from "../lib/cube-moves";
import { readTheme, type ThemeColors, watchTheme } from "../theme";
import type { ArtefactId, ScreenRect } from "../types";
import { CubeModel, WHITE_FRONT } from "./CubeModel";
import { GuitarModel } from "./GuitarModel";
import { disposeTree, fuse, shadows } from "./kit";
import { LaptopModel } from "./LaptopModel";
import { SortingLoop } from "./SortingLoop";
import {
  type BoardColors,
  contactShadow,
  discGrain,
  lights,
  paperSweep,
  plywood,
  softboxes,
  Studio,
  turntable,
  underShadow,
} from "./studio";

/** Overview, one stop per artefact, then the overview again at the end of the day. */
export const STOPS: (ArtefactId | null)[] = [null, "cube", "hand", "guitar", "laptop", null];
const LAST = STOPS.length - 1;
const IDS: ArtefactId[] = ["cube", "hand", "guitar", "laptop"];

/** A real solution, found by the solver in this project for a 24-move scramble. */
const SOLUTION = parseMoves(
  "U' R F' B2 D' B2 U2 F B R B' U' B2 U2 L2 U2 R2 U' R2 F2 L2 F2",
);

interface Shot {
  /** What the camera looks at. */
  at: [number, number, number];
  theta: number;
  phi: number;
  /** Width and height that must stay in view… */
  frame: [number, number];
  /** …inside this fraction of the viewport, */
  safe: [number, number];
  /** with the picture nudged right and up by this much to leave room for words. */
  shift: [number, number];
}

interface Layout {
  board: [width: number, depth: number, z: number];
  places: Record<ArtefactId, [x: number, z: number]>;
  shots: Shot[];
}

const WIDE: Layout = {
  board: [13.8, 5.1, 0],
  places: { cube: [-5.05, 0.75], hand: [-1.75, -0.35], guitar: [1.9, -0.7], laptop: [4.75, 0.35] },
  shots: [
    { at: [0, 1.35, -0.2], theta: 0, phi: 1.36, frame: [14.2, 5.7], safe: [0.98, 0.94], shift: [0, 0.052] },
    { at: [-5.05, 1.05, 0.75], theta: -0.34, phi: 1.2, frame: [2.5, 2.7], safe: [0.55, 0.82], shift: [0.15, 0.02] },
    { at: [-1.75, 0.95, 0], theta: 0.16, phi: 1.2, frame: [5.1, 3.4], safe: [0.62, 0.86], shift: [0.15, 0.02] },
    { at: [1.9, 1.95, -0.7], theta: 0.16, phi: 1.42, frame: [2.6, 4.5], safe: [0.55, 0.9], shift: [0.13, 0] },
    { at: [4.75, 0.82, 0.1], theta: 0.1, phi: 1.24, frame: [3.4, 2.9], safe: [0.56, 0.84], shift: [0.15, 0.02] },
    { at: [0, 1.25, -0.2], theta: -0.2, phi: 1.3, frame: [13.8, 5.8], safe: [0.98, 0.94], shift: [0, 0.04] },
  ],
};

const TALL: Layout = {
  board: [6.9, 7.6, 0.4],
  places: { cube: [-1.95, 2.55], hand: [0.95, -0.05], guitar: [-2.05, -2.15], laptop: [1.45, 2.65] },
  shots: [
    { at: [0, 1.0, 0.2], theta: 0, phi: 1.08, frame: [6.7, 9.2], safe: [0.98, 0.8], shift: [0, 0.075] },
    { at: [-1.95, 1.05, 2.55], theta: -0.3, phi: 1.16, frame: [2.3, 2.5], safe: [0.86, 0.56], shift: [0, 0.14] },
    { at: [0.95, 0.95, 0.2], theta: 0.14, phi: 1.12, frame: [4.7, 3.4], safe: [0.98, 0.56], shift: [0, 0.14] },
    { at: [-2.05, 1.95, -2.15], theta: 0.14, phi: 1.36, frame: [2.4, 4.4], safe: [0.9, 0.6], shift: [0, 0.14] },
    { at: [1.45, 0.82, 2.4], theta: 0.08, phi: 1.2, frame: [3.1, 2.8], safe: [0.94, 0.56], shift: [0, 0.14] },
    { at: [0, 1.0, 0.2], theta: -0.16, phi: 1.04, frame: [6.7, 9.2], safe: [0.98, 0.84], shift: [0, 0.06] },
  ],
};

interface Mood {
  key: number;
  power: number;
  from: [number, number, number];
  sky: number;
  ground: number;
  fill: number;
  room: number;
  spill: number;
}

/** The light at each stop, morning through to evening. */
const DAY: Mood[] = [
  { key: 0xffead0, power: 2.25, from: [-8, 9, 8], sky: 0xe2ebe8, ground: 0xa49c88, fill: 1.0, room: 0.5, spill: 0 },
  { key: 0xfff2e0, power: 2.4, from: [-6, 11, 7.5], sky: 0xe6eeec, ground: 0xa49c88, fill: 1.05, room: 0.52, spill: 0 },
  { key: 0xfffaf1, power: 2.4, from: [-1.5, 12.5, 7], sky: 0xe8efee, ground: 0xa49c88, fill: 1.05, room: 0.52, spill: 0.1 },
  { key: 0xffd2a4, power: 2.35, from: [7.5, 8, 8], sky: 0xe9e3dc, ground: 0x9a8a70, fill: 0.82, room: 0.46, spill: 0.4 },
  { key: 0x8ba2cf, power: 0.55, from: [8, 9, 5], sky: 0x6d82a8, ground: 0x33373c, fill: 0.62, room: 0.17, spill: 1 },
  { key: 0x93a9d2, power: 0.85, from: [6, 10, 7], sky: 0x7f94b8, ground: 0x3d4146, fill: 0.72, room: 0.2, spill: 1 },
];

export interface StageOptions {
  still: boolean;
  onOpen(id: ArtefactId, from: ScreenRect): void;
  onHover?: (id: ArtefactId | null) => void;
  onReady?: () => void;
}

interface Target {
  id: ArtefactId;
  pivot: Group;
  /** What counts as touching it. */
  hits: Object3D[];
  /** Used for where its box opens from. */
  bounds: Box3;
  lift: number;
  disc: number;
  turntable?: Group;
}

/** Hold still around each stop, and glide between them. */
const glide = (t: number) => {
  const u = clamp01((t - 0.16) / 0.68);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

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

export class Stage {
  private studio: Studio;
  private lit!: ReturnType<typeof lights>;
  private spill = new PointLight(0xf3ede1, 0, 5, 1.6);
  private sweep!: Mesh;
  /** The grain on every turntable disc: one texture, shared by all of them. */
  private discMap?: CanvasTexture;
  /** False until the set is standing; theme changes before that are no-ops. */
  private ready = false;

  /* Built in slices by `build()`, not in the constructor: the whole set used
     to stand up inside one task, and that task was the page's long task. */
  private cube!: CubeModel;
  private sorting!: SortingLoop;
  private guitar!: GuitarModel;
  private laptop!: LaptopModel;
  private targets = {} as Record<ArtefactId, Target>;
  private board?: Mesh;
  private colors: BoardColors;
  private layout: Layout = WIDE;
  private theme: ThemeColors;

  private orbit: OrbitControls;
  private orbitCamera = new PerspectiveCamera();
  private raycaster = new Raycaster();
  private pointer = new Vector2(9, 9);
  private lean = new Vector2();
  private pressed: { x: number; y: number; at: number } | null = null;
  private dragging = false;
  private hovered: ArtefactId | null = null;
  private opened: ArtefactId | null = null;
  private lastOpened: ArtefactId | null = null;
  private approach = 0;

  private scroll = 0;
  private scrollTarget = 0;
  private stop = 0;
  /** Pointer distance, in pixels, that counts towards solving the cube. */
  private travel = 0;
  private cubeAt = 0;
  private cubeGoal = 0;
  private phase = 0.15;

  private mobile = false;
  private visible = true;
  private paused = false;
  private abort = new AbortController();
  private unwatchTheme: () => void;

  private look = new Vector3();
  private scratch = new Vector3();
  private colorA = new Color();
  private colorB = new Color();

  constructor(
    private host: HTMLElement,
    private options: StageOptions,
  ) {
    this.theme = readTheme(host);
    this.colors = boardColors(this.theme);
    const studio = (this.studio = new Studio(host));
    /* The set is built in slices, so the canvas would otherwise show a
       half-furnished desk between them. It stays hidden until the first
       complete frame is drawn, and then appears all at once — the same
       picture the visitor got before, a few frames later. */
    studio.canvas.style.visibility = "hidden";

    this.orbitCamera.position.set(0, 0, 1);
    this.orbit = new OrbitControls(this.orbitCamera, studio.canvas);
    Object.assign(this.orbit, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      dampingFactor: 0.06,
      rotateSpeed: 0.55,
      minAzimuthAngle: -1.15,
      maxAzimuthAngle: 1.15,
      minPolarAngle: Math.PI / 2 - 0.75,
      maxPolarAngle: Math.PI / 2 + 0.3,
    });
    // Swiping up and down should still scroll the page the scene is embedded in.
    studio.canvas.style.touchAction = "pan-y";
    studio.canvas.setAttribute("aria-hidden", "true");

    this.listen();
    studio.onResize = () => {
      this.arrange();
      this.wake();
    };
    studio.onFrame = (dt, time) => this.frame(dt, time);
    this.unwatchTheme = watchTheme(host, (colors) => {
      this.theme = colors;
      this.colors = boardColors(colors);
      this.applyTheme();
    });
    studio.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  }

  /** Stand the set up, then hand it back ready to draw. */
  static async create(host: HTMLElement, options: StageOptions) {
    const stage = new Stage(host, options);
    await stage.build();
    return stage;
  }

  /**
   * The set, one slice at a time.
   *
   * Every piece here used to run inside the constructor, which meant the whole
   * desk — environment map, board, cube, arm, guitar, laptop, shaders — stood
   * up inside a single task, and that task was the longest on the site. The
   * work is the same; it is only cut into slices with a frame between them, so
   * the page keeps answering input and painting while the desk is furnished.
   */
  private async build() {
    const { scene, renderer } = this.studio;
    let since = performance.now();
    const breathe = async () => {
      await yieldToBrowser();
      since = performance.now();
    };
    /* Break the task only once it has run long enough to be felt. A step that
       is already cheap does not cost a frame just for being a step. */
    const slice = async () => {
      if (performance.now() - since < 24) return;
      await breathe();
    };

    await breathe();
    scene.environment = softboxes(renderer);

    await breathe();
    scene.background = new Color(this.theme.canvas);
    this.sweep = paperSweep(this.theme.canvas, { floor: -0.3 });
    scene.add(this.sweep, this.spill);
    this.lit = lights(scene, 8.6);
    /* Draw once with nothing on the desk yet: this is where the shadow map's
       blur programs come up, on their own. */
    this.studio.warm();

    await breathe();
    this.cube = new CubeModel({ size: 1.3, colors: WHITE_FRONT, bare: true });
    for (const _ of this.cube.build()) await slice();
    // Start scrambled by running the solution backwards.
    for (const turn of [...SOLUTION].reverse()) this.cube.apply(invertTurn(turn));
    this.cube.settle();

    await breathe();
    this.sorting = new SortingLoop(this.theme.pageHue, { bare: true });
    for (const _ of this.sorting.build()) await slice();
    this.sorting.update(this.phase);

    await breathe();
    /* The guitar goes into the scene while it is built, so each part's
       materials are compiled as that part lands instead of all at once. */
    this.guitar = new GuitarModel({ bare: true });
    scene.add(this.guitar.group);
    for (const _ of this.guitar.build()) {
      await slice();
      await this.studio.compile();
    }

    await breathe();
    this.laptop = new LaptopModel();

    /* Each piece brings its own materials, so each is compiled as it lands,
       and the shadow map is drawn as each lands too. The map's own programs
       are not covered by compile() — they are only asked for when the map is
       first drawn — so drawing it once per piece is what keeps them from all
       arriving in one task. */
    await breathe();
    this.addCube();
    await this.studio.compile();
    this.studio.warm();
    await breathe();
    this.addHand();
    await this.studio.compile();
    this.studio.warm();
    await breathe();
    this.addGuitar();
    await this.studio.compile();
    this.studio.warm();
    await breathe();
    this.addLaptop();
    await this.studio.compile();
    this.studio.warm();

    await breathe();
    this.arrange();
    await this.studio.compile();
    this.studio.warm();

    await breathe();
    await this.studio.settle();

    await breathe();
    this.ready = true;
    // Draw the finished set before it is shown: the canvas is revealed with a
    // complete picture on it, never a blank one.
    this.studio.renderOnce();
    this.studio.canvas.style.visibility = "";
    this.renderNow();
    this.options.onReady?.();
  }

  private applyTheme() {
    // Before the set is standing there is nothing to repaint, and `build()`
    // reads the theme itself when it lays each piece down.
    if (!this.ready) return;
    this.studio.scene.background = new Color(this.theme.canvas);
    (this.sweep.material as MeshStandardMaterial).color.setHex(this.theme.canvas);
    this.rebuildBoard();
    this.sorting.setTrayColor(this.theme.pageHue);
    // The discs go with the turntables they are mapped onto.
    this.discMap = undefined;
    for (const id of IDS) {
      const target = this.targets[id];
      if (!target.disc) continue;
      if (target.turntable) {
        target.pivot.remove(target.turntable);
        disposeTree(target.turntable);
      }
      const disc = turntable(target.disc, this.colors, this.discTexture());
      target.turntable = disc;
      target.pivot.add(disc);
    }
    this.renderNow();
  }

  /** Put one artefact on the desk, on its turntable, with its hit box. */
  private place(id: ArtefactId, disc: number, content: Object3D, size: [number, number, number], y: number) {
    const pivot = new Group();
    let table: Group | undefined;
    if (disc) {
      table = turntable(disc, this.colors, this.discTexture());
      pivot.add(table);
    }
    pivot.add(content);
    this.studio.scene.add(pivot);
    const bounds = new Box3(
      new Vector3(-size[0] / 2, y - size[1] / 2, -size[2] / 2),
      new Vector3(size[0] / 2, y + size[1] / 2, size[2] / 2),
    );
    const proxy = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ visible: false }));
    proxy.position.y = y;
    pivot.add(proxy);
    this.targets[id] = { id, pivot, hits: [proxy], bounds, lift: 0, disc, turntable: table };
    return pivot;
  }

  /** Every disc on the desk is the same disc, so its grain is drawn once. */
  private discTexture() {
    this.discMap ??= discGrain(this.colors);
    return this.discMap;
  }

  private addCube() {
    const cube = this.place("cube", 0.86, this.cube.group, [1.5, 1.6, 1.5], 1.12);
    cube.add(contactShadow(2, 2, 0.32));
  }

  private addHand() {
    const hand = this.place("hand", 0, this.sorting.group, [4.2, 2.6, 2.4], 1.1);
    hand.add(contactShadow(1.9, 1.9, 0.4));
    // The arm covers a lot of ground, so only its solid parts respond.
    this.targets.hand.hits = [this.sorting.group];
  }

  private addGuitar() {
    const stand = new Group();
    const size = 0.9;
    this.guitar.group.scale.setScalar(size);
    this.guitar.group.position.set(0, 0.93, 0.05);
    this.guitar.group.rotation.x = -0.13;
    stand.add(this.guitar.group, guitarStand());
    const guitar = this.place("guitar", 1.02, stand, [1.5, 4.0, 0.9], 2.05);
    guitar.add(contactShadow(1.7, 1.5, 0.34));
  }

  private addLaptop() {
    this.laptop.group.position.y = 0.02;
    const laptop = this.place("laptop", 1.78, this.laptop.group, [2.8, 1.9, 2.3], 0.9);
    laptop.add(contactShadow(3.5, 2.6, 0.5));
  }

  /** Pick the arrangement that suits the shape of the viewport. */
  private arrange() {
    // A resize can arrive while the set is still being placed.
    if (!this.targets.cube) return;
    this.mobile = this.studio.width < 768;
    const layout = this.mobile || this.studio.width / this.studio.height < 0.9 ? TALL : WIDE;
    if (this.board && layout === this.layout) return;
    this.layout = layout;
    for (const id of IDS) {
      const [x, z] = layout.places[id];
      this.targets[id].pivot.position.set(x, 0, z);
    }
    this.rebuildBoard();
  }

  private rebuildBoard() {
    if (this.board) {
      this.studio.scene.remove(this.board);
      disposeTree(this.board);
    }
    const [width, depth, z] = this.layout.board;
    this.board = plywood(width, depth, this.colors);
    this.board.add(underShadow(width, depth, 0.3));
    this.board.position.z = z;
    this.studio.scene.add(this.board);
  }

  private listen() {
    const { canvas } = this.studio;
    const on = { signal: this.abort.signal };
    let last: PointerEvent | null = null;

    canvas.addEventListener("pointermove", (e) => {
      if (this.paused) return;
      if (last && e.pointerType !== "touch") {
        this.travel = Math.min(TRAVEL, this.travel + Math.hypot(e.clientX - last.clientX, e.clientY - last.clientY));
      }
      last = e;
      this.aim(e);
      if (this.pressed && Math.hypot(e.clientX - this.pressed.x, e.clientY - this.pressed.y) > 6) this.dragging = true;
      if (e.pointerType !== "touch") this.setHovered(this.dragging ? null : this.pick());
      this.wake();
    }, on);
    canvas.addEventListener("pointerleave", () => {
      last = null;
      this.pointer.set(9, 9);
      this.setHovered(null);
      this.wake();
    }, on);
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.pressed = { x: e.clientX, y: e.clientY, at: performance.now() };
      this.dragging = false;
      this.wake();
    }, on);
    window.addEventListener("pointerup", (e) => {
      const press = this.pressed;
      this.pressed = null;
      const moved = this.dragging;
      this.dragging = false;
      if (!press || moved || e.target !== canvas || performance.now() - press.at > 700) return;
      this.aim(e);
      const id = this.pick();
      if (id) this.options.onOpen(id, this.rectOf(id));
    }, on);
    window.addEventListener("pointercancel", () => {
      this.pressed = null;
      this.dragging = false;
    }, on);
  }

  private aim(e: PointerEvent) {
    const box = this.studio.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
  }

  private pick(): ArtefactId | null {
    this.raycaster.setFromCamera(this.pointer, this.studio.camera);
    let nearest = Infinity;
    let found: ArtefactId | null = null;
    for (const id of IDS) {
      const hit = this.raycaster.intersectObjects(this.targets[id].hits, true)[0];
      if (hit && hit.distance < nearest) {
        nearest = hit.distance;
        found = id;
      }
    }
    return found;
  }

  private setHovered(id: ArtefactId | null) {
    if (id === this.hovered) return;
    this.hovered = id;
    this.studio.canvas.style.cursor = id ? "pointer" : "";
    if (id === "guitar") this.guitar.strings.forEach((s) => s.pluck(0.55));
    this.options.onHover?.(id);
    this.wake();
  }

  /** Where an artefact is on screen right now. */
  rectOf(id: ArtefactId): ScreenRect {
    const { bounds, pivot } = this.targets[id];
    const { width, height, canvas, camera } = this.studio;
    const origin = canvas.getBoundingClientRect();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      this.scratch.set(
        i & 1 ? bounds.max.x : bounds.min.x,
        i & 2 ? bounds.max.y : bounds.min.y,
        i & 4 ? bounds.max.z : bounds.min.z,
      );
      pivot.localToWorld(this.scratch).project(camera);
      const x = ((this.scratch.x + 1) / 2) * width;
      const y = ((1 - this.scratch.y) / 2) * height;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    return { x: origin.left + x0, y: origin.top + y0, width: x1 - x0, height: y1 - y0 };
  }

  /** How far through the section the page is, from 0 to 1. */
  setScroll(progress: number) {
    if (this.mobile || this.options.still) return;
    this.scrollTarget = Number.isFinite(progress) ? clamp01(progress) : 0;
    const stop = Math.round(this.scrollTarget * LAST);
    if (stop !== this.stop) this.stop = stop;
    this.wake();
  }

  /** Lean in towards something while its box opens, or back out as it closes. */
  setOpened(id: ArtefactId | null) {
    this.opened = id;
    if (id) this.setHovered(null);
    this.wake();
  }

  setPaused(on: boolean) {
    this.paused = on;
    if (on) this.studio.stop();
    else this.renderNow();
  }

  setRunning(on: boolean) {
    this.visible = on;
    if (on) this.renderNow();
    else this.studio.stop();
  }

  private renderNow() {
    if (!this.visible || this.paused) return;
    if (this.options.still) this.studio.renderOnce();
    else this.studio.start();
  }

  wake() {
    if (!this.visible || this.paused || this.options.still) return;
    this.studio.start();
  }

  private frame(dt: number, time: number) {
    /* The set is furnished across several frames now, so a resize can land
       before there is anything to move. Nothing here is safe until it is. */
    if (!this.ready || this.paused || !this.visible) return;
    if (!Number.isFinite(this.scroll) || !Number.isFinite(this.scrollTarget)) {
      this.scroll = 0;
      this.scrollTarget = 0;
    }
    const before = this.scroll;
    this.scroll = dt ? damp(this.scroll, this.scrollTarget, 6.5, dt) : this.scrollTarget;
    const moved = this.scroll - before;

    this.animate(dt, time, moved);
    this.light();
    const orbitMoved = this.shoot(dt, moved);

    const active =
      Math.abs(this.scroll - this.scrollTarget) > 0.0005 ||
      Math.abs(this.cubeAt - this.cubeGoal) > 0.002 ||
      this.guitar.strings.some((s) => s.moving) ||
      Math.abs(this.approach - (this.opened ? 1 : 0)) > 0.001 ||
      Math.abs(this.lean.x - this.leanTargetX) > 0.001 ||
      Math.abs(this.lean.y - this.leanTargetY) > 0.001 ||
      IDS.some((id) => Math.abs(this.targets[id].lift - (this.hovered === id ? 1 : 0)) > 0.001) ||
      this.dragging ||
      this.pressed !== null ||
      orbitMoved;

    if (!this.options.still && active) this.studio.start();
    else if (!active) this.studio.stop();
  }

  private animate(dt: number, time: number, moved: number) {
    const still = this.options.still;
    const p = this.scroll;

    // The cube solves as you scroll past it, and as your pointer moves.
    const scrolled = clamp01((p - 0.01) / 0.225);
    const waved = this.travel / TRAVEL;
    const goal = SOLUTION.length * (1 - (1 - scrolled) * (1 - waved));
    this.cubeGoal = goal;
    const step = damp(this.cubeAt, goal, 5, dt || 1) - this.cubeAt;
    this.cubeAt += clamp(step, -dt * 14, dt * 14);
    if (Math.abs(goal - this.cubeAt) < 0.002) this.cubeAt = goal;
    this.cube.seek(SOLUTION, this.cubeAt);
    this.cube.group.position.y = 1.14;
    this.cube.group.rotation.set(0.05, 0, 0);

    // Scrolling winds the hand forwards or back.
    if (moved !== 0) {
      this.phase += moved * 7;
      this.sorting.update(this.phase);
    }

    const shimmer = Math.abs(moved) * 34;
    if (shimmer > 0.05) this.guitar.strings.forEach((s, i) => s.pluck(Math.min(0.7, shimmer * (0.6 + i * 0.08))));
    if (dt) this.guitar.update(dt);

    // Everything on a turntable turns to face you as you reach it.
    this.targets.cube.pivot.rotation.y = lerp(-0.55, -0.16, smooth(0, 0.24, p)) + smooth(0.3, 1, p) * 0.2;
    this.targets.guitar.pivot.rotation.y = lerp(-0.62, 0.36, smooth(0.3, 0.86, p));
    this.targets.laptop.pivot.rotation.y = lerp(-0.52, -0.02, smooth(0.42, 0.82, p)) - smooth(0.86, 1, p) * 0.34;
    this.laptop.setLid(lerp(96, 112, smooth(0.5, 0.78, p)));
    this.laptop.screen.paint(p < 0.5 ? 1 : p > 0.9 ? 1 : lerp(0.05, 1, clamp01((p - 0.7) / 0.13)));

    for (const id of IDS) {
      const target = this.targets[id];
      target.lift = dt ? damp(target.lift, this.hovered === id ? 1 : 0, 9, dt) : 0;
      if (id !== "hand") target.pivot.position.y = target.lift * 0.07;
    }
    void still;
    void time;
  }

  private leanTargetX = 0;
  private leanTargetY = 0;

  private light() {
    const raw = this.mobile ? 0 : this.scroll * LAST;
    const at = Number.isFinite(raw) ? clamp(raw, 0, LAST) : 0;
    const i = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
    const t = glide(at - i);
    const a = DAY[i];
    const b = DAY[i + 1];
    const { key, fill } = this.lit;
    key.color.copy(this.colorA.setHex(a.key).lerp(this.colorB.setHex(b.key), t));
    key.intensity = lerp(a.power, b.power, t);
    key.position.set(lerp(a.from[0], b.from[0], t), lerp(a.from[1], b.from[1], t), lerp(a.from[2], b.from[2], t));
    fill.color.copy(this.colorA.setHex(a.sky).lerp(this.colorB.setHex(b.sky), t));
    fill.groundColor.copy(this.colorA.setHex(a.ground).lerp(this.colorB.setHex(b.ground), t));
    fill.intensity = lerp(a.fill, b.fill, t);
    this.studio.scene.environmentIntensity = lerp(a.room, b.room, t);
    this.spill.intensity = lerp(a.spill, b.spill, t) * 2.2;
    this.spill.position.set(0, 0.95, 0.1);
    this.targets.laptop.pivot.localToWorld(this.spill.position);
  }

  private shoot(dt: number, moved: number) {
    const { camera, width, height } = this.studio;
    const { shots } = this.layout;

    // Scrolling on settles any orbiting back to the framed shot.
    const orbitMoved = this.orbit.update();
    if (!this.dragging && Math.abs(moved) > 1e-5) {
      const ease = Math.exp(-Math.abs(moved) * 22);
      const angle = this.orbit.getAzimuthalAngle() * ease;
      const tilt = Math.PI / 2 + (this.orbit.getPolarAngle() - Math.PI / 2) * ease;
      this.orbitCamera.position.setFromSphericalCoords(1, tilt, angle);
    }

    const near = Math.abs(this.pointer.x) <= 1 && !this.options.still;
    this.leanTargetX = near ? this.pointer.x : 0;
    this.leanTargetY = near ? this.pointer.y : 0;
    this.lean.x = dt ? damp(this.lean.x, this.leanTargetX, 2.5, dt) : this.leanTargetX;
    this.lean.y = dt ? damp(this.lean.y, this.leanTargetY, 2.5, dt) : this.leanTargetY;

    const raw = this.mobile ? 0 : this.scroll * LAST;
    const at = Number.isFinite(raw) ? clamp(raw, 0, LAST) : 0;
    const i = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
    const t = this.mobile ? 0 : glide(at - i);
    const mix = (pick: (shot: Shot) => number) => {
      if (this.mobile) return pick(shots[0]);
      return lerp(pick(shots[i]), pick(shots[i + 1]), t);
    };

    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const distance = (shot: Shot) =>
      Math.max(
        shot.frame[1] / (2 * tan * shot.safe[1]),
        shot.frame[0] / (2 * tan * (width / height) * shot.safe[0]),
      );
    let radius = Math.exp(mix((s) => Math.log(distance(s))));

    this.look.set(mix((s) => s.at[0]), mix((s) => s.at[1]), mix((s) => s.at[2]));
    this.approach = dt ? damp(this.approach, this.opened ? 1 : 0, this.opened ? 4 : 6, dt) : this.opened ? 1 : 0;
    if (this.approach > 0.001 && (this.opened || this.lastOpened)) {
      const { bounds, pivot } = this.targets[this.opened ?? this.lastOpened!];
      bounds.getCenter(this.scratch);
      pivot.localToWorld(this.scratch);
      this.look.lerp(this.scratch, this.approach * 0.85);
      radius *= 1 - this.approach * 0.32;
    }
    if (this.opened) this.lastOpened = this.opened;

    const theta = mix((s) => s.theta) + this.orbit.getAzimuthalAngle() + this.lean.x * 0.035;
    const phi = clamp(
      mix((s) => s.phi) + this.orbit.getPolarAngle() - Math.PI / 2 + this.lean.y * 0.02,
      0.5,
      1.52,
    );
    camera.position.setFromSphericalCoords(radius, phi, theta).add(this.look);
    camera.lookAt(this.look);
    const clear = 1 - this.approach;
    camera.setViewOffset(
      width,
      height,
      -mix((s) => s.shift[0]) * width * clear,
      mix((s) => s.shift[1]) * height * clear,
      width,
      height,
    );
    camera.updateMatrixWorld();
    return orbitMoved;
  }

  dispose() {
    this.abort.abort();
    this.unwatchTheme();
    this.orbit.dispose();
    this.studio.dispose();
  }
}

/** Pixels of pointer movement that would take the cube from scrambled to solved. */
const TRAVEL = 5200;

/**
 * Hand the frame back to the browser. A slice of the build ends here, so the
 * page can paint and answer input before the next one starts.
 *
 * The rAF is what makes it a real break — a bare `setTimeout` still runs before
 * the next paint. The timer is the fallback for a hidden tab, where rAF never
 * fires and the desk would otherwise never finish standing up.
 */
const yieldToBrowser = () =>
  new Promise<void>((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      resolve();
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 120);
  });

function guitarStand() {
  const metal = new MeshStandardMaterial({ color: 0x232725, metalness: 0.5, roughness: 0.45 });
  const pad = new MeshStandardMaterial({ color: 0x3b413e, roughness: 0.95 });
  const tube = (points: [number, number, number][], radius = 0.026) =>
    new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "catmullrom", 0.12), 40, radius, 10);
  const frame = new Mesh(
    fuse([
      tube([[0, 0.05, -0.62], [0, 0.6, -0.55], [0, 1.5, -0.43], [0, 2.34, -0.33]]),
      tube([[-0.6, 0.05, 0.42], [-0.2, 0.05, -0.38], [0, 0.05, -0.62], [0.2, 0.05, -0.38], [0.6, 0.05, 0.42]]),
      tube([[-0.36, 0.34, 0.16], [-0.36, 0.25, 0.12], [-0.34, 0.25, -0.2], [0, 0.3, -0.58], [0.34, 0.25, -0.2], [0.36, 0.25, 0.12], [0.36, 0.34, 0.16]]),
      tube([[-0.2, 2.4, -0.13], [-0.19, 2.36, -0.28], [0, 2.34, -0.33], [0.19, 2.36, -0.28], [0.2, 2.4, -0.13]], 0.022),
    ]),
    metal,
  );
  const pads = new Mesh(
    fuse([
      tube([[-0.36, 0.38, 0.17], [-0.36, 0.25, 0.12], [-0.345, 0.25, -0.08]], 0.042),
      tube([[0.36, 0.38, 0.17], [0.36, 0.25, 0.12], [0.345, 0.25, -0.08]], 0.042),
    ]),
    pad,
  );
  return shadows(new Group().add(frame, pads));
}
