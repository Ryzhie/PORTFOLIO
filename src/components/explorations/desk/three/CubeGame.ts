import { type Object3D, Raycaster, Spherical, Vector2, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { type Axis, invertTurn, isRotation, parseMove, randomScramble, type Turn } from "../lib/cube-moves";
import { clamp, clamp01, easeInOut, lerp, smooth, TAU } from "../lib/math";
import { CubeSolver } from "../lib/solver";
import { type Cubie, CubeModel } from "./CubeModel";
import { contactShadow, lights, softboxes, Studio } from "./studio";

export interface CubeStatus {
  solved: boolean;
  /** A scramble or an undo is still turning. */
  busy: boolean;
  thinking: boolean;
  moves: number;
  canUndo: boolean;
  /** When your first move after a scramble was made, on the performance clock. */
  startedAt: number | null;
  /** Milliseconds you took, once you've solved a scramble yourself. */
  finishedIn: number | null;
  solution: { moves: string[]; at: number; playing: boolean } | null;
}

type Source = "you" | "scramble" | "undo" | "solver";

interface Job {
  turn: Turn;
  from: number;
  time: number;
  duration: number;
  source: Source;
}

interface Grab {
  cubie: Cubie;
  point: Vector3;
  normal: Vector3;
  start: Vector2;
  /** Known once the drag has gone far enough to tell its direction. */
  turning: { axis: Axis; layer: number; sign: number; along: Vector2; perUnit: number } | null;
  angle: number;
  speed: number;
  last: { angle: number; at: number };
}

const QUARTER = Math.PI / 2;
const AXES: Axis[] = ["x", "y", "z"];
const FRESH: CubeStatus = {
  solved: true,
  busy: false,
  thinking: false,
  moves: 0,
  canUndo: false,
  startedAt: null,
  finishedIn: null,
  solution: null,
};

/** A cube you can turn with a pointer or the keyboard, and that can solve itself. */
export class CubeGame {
  private studio: Studio;
  private model = new CubeModel({ size: 2.1 });
  private solver = new CubeSolver();
  private orbit: OrbitControls;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private shadow = contactShadow(3.6, 3.6, 0.3);

  private queue: Job[] = [];
  private active: Job | null = null;
  private grab: Grab | null = null;
  private history: Turn[] = [];
  private status: CubeStatus = { ...FRESH };
  /** True from a scramble until the cube is next solved. */
  private challenge = false;
  private cheer = 1;
  private wheel = 0;
  private abort = new AbortController();
  private still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    host: HTMLElement,
    private onStatus: (status: CubeStatus) => void,
  ) {
    const studio = (this.studio = new Studio(host, { alpha: true, fov: 24 }));
    const { scene, camera, renderer, canvas } = studio;
    scene.environment = softboxes(renderer);
    scene.environmentIntensity = 0.62;
    const { key, fill } = lights(scene, 3);
    key.color.set(0xfff4e4);
    key.intensity = 2.1;
    key.position.set(-3, 5, 1);
    fill.intensity = 1.15;
    // The light travels with you, so no side is ever left in the dark.
    camera.add(key);
    scene.add(camera, this.model.group, this.shadow);
    this.shadow.position.y = -1.72;

    // Registered before the orbit controls, so grabbing the cube can hold them off.
    this.listen();
    this.orbit = new OrbitControls(camera, canvas);
    Object.assign(this.orbit, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      dampingFactor: 0.07,
      rotateSpeed: 0.75,
      minPolarAngle: 0.2,
      maxPolarAngle: Math.PI - 0.2,
    });
    camera.position.setFromSphericalCoords(10, 1.05, 0.62);
    studio.onResize = () => this.fit();
    studio.onFrame = (dt, time) => this.frame(dt, time);
    this.fit();
    studio.renderOnce();
  }

  private wake() {
    this.studio.start();
  }

  private fit() {
    const { camera, width, height } = this.studio;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const radius = Math.max(3.7 / (2 * tan * 0.74), 3.75 / (2 * tan * (width / height)));
    camera.position.setLength(radius);
    // Sit a little high, clear of the buttons.
    camera.setViewOffset(width, height, 0, height * (width < height ? 0.09 : 0.045), width, height);
  }

  private set(change: Partial<CubeStatus>) {
    this.status = { ...this.status, ...change };
    this.onStatus(this.status);
  }

  private listen() {
    const { canvas } = this.studio;
    const on = { signal: this.abort.signal };
    canvas.addEventListener("pointerdown", (e) => this.press(e), on);
    window.addEventListener("pointermove", (e) => this.drag(e), on);
    const release = () => this.release();
    window.addEventListener("pointerup", release, on);
    window.addEventListener("pointercancel", release, on);
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.scroll(e.deltaY);
      },
      { ...on, passive: false },
    );
  }

  private aim(e: PointerEvent) {
    const box = this.studio.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.raycaster.setFromCamera(this.pointer, this.studio.camera);
  }

  private press(e: PointerEvent) {
    this.wake();
    this.aim(e);
    const meshes: Object3D[] = this.model.cubies.map((c) => c.mesh);
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    this.orbit.enabled = !hit;
    if (!hit || this.status.thinking) return;
    this.settleNow();
    if (this.queue.length) return;

    const point = this.model.group.worldToLocal(hit.point.clone());
    // Whichever coordinate sticks out furthest tells us which side was touched.
    const axis = AXES.reduce((a, b) => (Math.abs(point[b]) > Math.abs(point[a]) ? b : a));
    const normal = new Vector3();
    normal[axis] = Math.sign(point[axis]);
    this.grab = {
      cubie: this.model.cubies.find((c) => c.mesh === hit.object)!,
      point,
      normal,
      start: new Vector2(e.clientX, e.clientY),
      turning: null,
      angle: 0,
      speed: 0,
      last: { angle: 0, at: performance.now() },
    };
    this.studio.canvas.style.cursor = "grabbing";
  }

  private toScreen(local: Vector3) {
    const v = this.model.group.localToWorld(local.clone()).project(this.studio.camera);
    return new Vector2((v.x * this.studio.width) / 2, (-v.y * this.studio.height) / 2);
  }

  private drag(e: PointerEvent) {
    if (this.grab || e.buttons) this.wake();
    const grab = this.grab;
    if (!grab) {
      if (e.target === this.studio.canvas && e.buttons === 0 && e.pointerType === "mouse") {
        this.aim(e);
        const over = this.raycaster.intersectObjects(this.model.cubies.map((c) => c.mesh), false).length > 0;
        this.studio.canvas.style.cursor = over ? "grab" : "";
      }
      return;
    }
    const moved = new Vector2(e.clientX, e.clientY).sub(grab.start);

    if (!grab.turning) {
      if (moved.length() < 7) return;
      // Of the two ways this face can slide, take the one closest to the drag.
      const origin = this.toScreen(grab.point);
      let best = -1;
      for (const axis of AXES) {
        if (grab.normal[axis] !== 0) continue;
        const tangent = new Vector3();
        tangent[axis] = 1;
        const along = this.toScreen(grab.point.clone().add(tangent)).sub(origin);
        const perUnit = along.length();
        along.normalize();
        const match = Math.abs(moved.clone().normalize().dot(along));
        if (match <= best) continue;
        best = match;
        const spin = grab.normal.clone().cross(tangent);
        const about = AXES.find((a) => spin[a] !== 0)!;
        grab.turning = { axis: about, layer: grab.cubie.position[about], sign: spin[about], along, perUnit };
      }
    }

    const { axis, layer, sign, along, perUnit } = grab.turning!;
    grab.angle = clamp((sign * moved.dot(along) * QUARTER) / (perUnit * 1.75), -Math.PI, Math.PI);
    const now = performance.now();
    if (now - grab.last.at > 16) {
      grab.speed = lerp(grab.speed, ((grab.angle - grab.last.angle) / (now - grab.last.at)) * 1000, 0.5);
      grab.last = { angle: grab.angle, at: now };
    }
    this.model.settle({ axis, layers: [layer], quarters: 0 }, grab.angle);
  }

  private release() {
    if (this.grab) this.wake();
    const grab = this.grab;
    this.grab = null;
    this.orbit.enabled = true;
    this.studio.canvas.style.cursor = "";
    if (!grab?.turning) return;
    const { axis, layer } = grab.turning;
    const speed = performance.now() - grab.last.at < 80 ? grab.speed : 0;
    const quarters = clamp(Math.round((grab.angle + clamp(speed * 0.1, -0.8, 0.8)) / QUARTER), -2, 2);
    this.active = {
      turn: { axis, layers: [layer], quarters },
      from: grab.angle,
      time: 0,
      duration: 0.17,
      source: "you",
    };
  }

  /** With a solution showing, scrolling steps through it. Otherwise it turns the cube round. */
  private scroll(delta: number) {
    this.wake();
    if (this.status.solution) {
      this.wheel += delta;
      while (Math.abs(this.wheel) >= 50) {
        this.step(Math.sign(this.wheel) as 1 | -1);
        this.wheel -= Math.sign(this.wheel) * 50;
      }
      return;
    }
    const { camera } = this.studio;
    const at = new Spherical().setFromVector3(camera.position);
    at.theta += delta * 0.0022;
    camera.position.setFromSpherical(at);
  }

  private enqueue(turn: Turn, source: Source, duration: number) {
    this.queue.push({ turn, from: 0, time: 0, duration: this.still ? 0.001 : duration, source });
    this.wake();
  }

  /** Finish whatever is mid-turn straight away. */
  private settleNow() {
    if (this.active) this.commit(this.active);
  }

  private commit({ turn, source }: Job) {
    this.active = null;
    if (turn.quarters % 4 === 0) {
      this.model.settle();
      return;
    }
    this.model.apply(turn);
    this.model.settle();

    if (source === "you") {
      this.history.push(turn);
      const change: Partial<CubeStatus> = { canUndo: true, solution: null, finishedIn: null };
      if (!isRotation(turn)) {
        change.moves = this.status.moves + 1;
        if (this.challenge && this.status.startedAt === null) change.startedAt = performance.now();
      }
      this.set(change);
    }

    const solved = this.model.isSolved();
    if (solved && this.challenge && source !== "scramble") {
      this.challenge = false;
      this.cheer = this.still ? 1 : 0;
      const started = this.status.startedAt;
      const alone = source === "you" && started !== null;
      this.set({ solved, startedAt: null, finishedIn: alone ? performance.now() - started : null });
    } else if (solved !== this.status.solved) {
      this.set({ solved });
    }
    if (!this.queue.length && this.status.busy) this.set({ busy: false });
  }

  /** Turn a layer by name: R, U', F2, M, x… */
  turn(name: string) {
    if (this.grab || this.status.busy || this.status.thinking) return;
    this.enqueue(parseMove(name), "you", 0.2);
  }

  scramble() {
    this.settleNow();
    this.queue = [];
    this.history = [];
    this.challenge = true;
    this.cheer = 1;
    this.set({ ...FRESH, busy: true, solved: false });
    for (const move of randomScramble(22)) this.enqueue(parseMove(move), "scramble", 0.075);
  }

  undo() {
    const last = this.history.pop();
    if (!last || this.grab) return;
    this.settleNow();
    this.enqueue(invertTurn(last), "undo", 0.18);
    this.set({
      canUndo: this.history.length > 0,
      moves: Math.max(0, this.status.moves - (isRotation(last) ? 0 : 1)),
      solution: null,
    });
  }

  solve() {
    if (this.status.solution) {
      this.set({ solution: { ...this.status.solution, playing: !this.status.solution.playing } });
      return;
    }
    if (this.status.solved || this.status.busy) return;
    this.settleNow();
    this.set({ thinking: true, startedAt: null });
    this.wake();
  }

  /** Move one turn forwards or backwards along the solution. */
  step(direction: 1 | -1) {
    const { solution } = this.status;
    if (!solution) return;
    const next = solution.at + direction;
    if (next < 0 || next > solution.moves.length) return;
    this.settleNow();
    const turn = parseMove(solution.moves[Math.min(solution.at, next)]);
    this.enqueue(direction === 1 ? turn : invertTurn(turn), "solver", 0.2);
    this.set({ solution: { ...solution, at: next, playing: false } });
  }

  private frame(dt: number, time: number) {
    void time;
    // Build the solver's tables a few milliseconds at a time.
    const ready = this.solver.prepare(this.status.thinking ? 45 : 4);
    if (this.status.thinking && ready && !this.active && !this.queue.length) {
      const moves = this.solver.solve(this.model.facelets()) ?? [];
      this.challenge = true;
      this.set({ thinking: false, solution: { moves, at: 0, playing: true } });
    }

    const { solution } = this.status;
    if (!this.active && !this.queue.length && solution?.playing) {
      if (solution.at < solution.moves.length) {
        this.enqueue(parseMove(solution.moves[solution.at]), "solver", 0.36);
        this.set({ solution: { ...solution, at: solution.at + 1 } });
      } else {
        this.set({ solution: { ...solution, playing: false } });
      }
    }

    // Spend the frame's time on as many turns as fit, so slow machines keep pace.
    let left = this.grab ? 0 : dt;
    while (left > 0) {
      this.active ??= this.queue.shift() ?? null;
      const job = this.active;
      if (!job) break;
      const spent = Math.min(left, job.duration - job.time);
      job.time += spent;
      left -= spent;
      const t = clamp01(job.time / job.duration);
      this.model.settle(job.turn, lerp(job.from, job.turn.quarters * QUARTER, easeInOut(t)));
      if (t < 1) break;
      this.commit(job);
    }

    // Solving it earns a slow, happy pirouette.
    if (!this.still) this.cheer = Math.min(1, this.cheer + dt / 1.5);
    const { group } = this.model;
    group.rotation.y = this.cheer < 1 ? easeInOut(this.cheer) * TAU : 0;
    group.position.y = Math.sin(Math.PI * this.cheer) * 0.28 * (this.cheer < 1 ? 1 : 0);
    const orbitMoved = this.grab ? false : this.orbit.update();
    // The floor shadow only makes sense from above.
    this.shadow.visible = this.studio.camera.position.y > 0;
    (this.shadow.material as { opacity: number }).opacity = 0.3 * smooth(0.5, 3, this.studio.camera.position.y);

    const active =
      this.grab !== null ||
      this.active !== null ||
      this.queue.length > 0 ||
      this.status.thinking ||
      !!this.status.solution?.playing ||
      this.cheer < 1 ||
      orbitMoved;
    if (!active) this.studio.stop();
  }

  dispose() {
    this.abort.abort();
    this.orbit.dispose();
    this.studio.dispose();
  }
}
