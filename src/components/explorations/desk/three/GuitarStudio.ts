import {
  CircleGeometry,
  Color,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  Raycaster,
  Shape,
  Vector2,
  Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GuitarSound, noteName, TUNING } from "../lib/guitar-sound";
import { clamp, damp } from "../lib/math";
import { readTheme, type ThemeColors, watchTheme } from "../theme";
import { FRETS, fretY, GuitarModel, SCALE, stringX } from "./GuitarModel";
import { lights, softboxes, Studio } from "./studio";

/** Frets from low E to high E. Null means the string isn't played. */
export type Chord = (number | null)[];

export const CHORDS: Record<string, Chord> = {
  G: [3, 2, 0, 0, 0, 3],
  D: [null, null, 0, 2, 3, 2],
  Em: [0, 2, 2, 0, 0, 0],
  C: [null, 3, 2, 0, 1, 0],
  Am: [null, 0, 2, 2, 1, 0],
  F: [1, 3, 3, 2, 1, 1],
  E: [0, 2, 2, 1, 0, 0],
  A: [null, 0, 2, 2, 2, 0],
};

/** A little picking pattern over four chords, as string numbers per eighth note. */
const TUNE: [chord: string, strings: number[]][] = [
  ["Em", [0, 3, 4, 5, 4, 3, 2, 4]],
  ["C", [1, 3, 4, 5, 4, 3, 2, 4]],
  ["G", [0, 3, 4, 5, 4, 3, 2, 4]],
  ["D", [2, 3, 4, 5, 4, 3, 5, 4]],
];

/** Between these distances from the bridge, crossing a string plucks it. */
const STRUM_FROM = -0.04;
const STRUM_TO = 0.9;
const NECK_FROM = fretY(FRETS) - 0.02;

const OPEN: Chord = [0, 0, 0, 0, 0, 0];

export interface GuitarEvents {
  onChord(name: string | null): void;
  onPlaying(playing: boolean): void;
  /** The note under the pointer on the neck, or null. */
  onNote(note: string | null): void;
}

/** The guitar laid out to play: strum the body, hold down the neck. */
export class GuitarStudio {
  private studio: Studio;
  private guitar = new GuitarModel();
  private sound = new GuitarSound();
  private orbit: OrbitControls;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private plane = new Plane();
  private dots: Mesh[] = [];
  private ghost: Mesh;
  private pick: Mesh;
  private upright = false;

  private frets: Chord = OPEN;
  /** Strings being held down by the pointer, which win over the chord. */
  private held: { string: number; fret: number } | null = null;
  private last: { x: number; y: number; at: number } | null = null;
  private over = false;
  private pressed = false;
  private wheel = 0;
  private sweep: { at: number; direction: 1 | -1; strength: number; time: number } | null = null;
  private tune: { beat: number; wait: number } | null = null;
  private pickHome = new Vector3(0.3, 0.45, 0.2);
  private abort = new AbortController();
  private theme: ThemeColors;
  private wall: Mesh;
  private unwatchTheme: () => void;
  private activeUntil = 0;
  private still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    host: HTMLElement,
    private events: GuitarEvents,
  ) {
    const studio = (this.studio = new Studio(host, { fov: 22 }));
    const { scene, camera, renderer, canvas } = studio;
    this.theme = readTheme(host);
    scene.background = new Color(this.theme.canvas);
    scene.environment = softboxes(renderer);
    scene.environmentIntensity = 0.5;
    const { key, fill } = lights(scene, 3.4);
    key.color.set(0xffe3c0);
    key.intensity = 2.3;
    key.position.set(-3.5, 5, 7);
    key.shadow.radius = 5;
    fill.color.set(0xb9cbd0);
    fill.groundColor.set(0x3c423c);
    fill.intensity = 0.55;

    this.wall = new Mesh(
      new PlaneGeometry(40, 30),
      new MeshStandardMaterial({ color: this.theme.elevated, roughness: 1, envMapIntensity: 0.35 }),
    );
    this.wall.position.z = -0.42;
    this.wall.receiveShadow = true;
    scene.add(this.wall, this.guitar.group);

    const seal = new MeshPhysicalMaterial({ color: 0xe2342a, roughness: 0.4, clearcoat: 0.6 });
    for (let s = 0; s < 6; s++) {
      const dot = new Mesh(new CircleGeometry(0.0185, 28), seal);
      dot.visible = false;
      this.dots.push(dot);
      this.guitar.group.add(dot);
    }
    this.ghost = new Mesh(
      new CircleGeometry(0.0185, 28),
      new MeshBasicMaterial({ color: 0xfff6e4, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    this.ghost.visible = false;
    this.pick = new Mesh(pickGeometry(), new MeshPhysicalMaterial({ color: 0xe2342a, roughness: 0.35, clearcoat: 0.8 }));
    this.pick.castShadow = true;
    this.pick.position.copy(this.pickHome);
    this.guitar.group.add(this.ghost, this.pick);

    // Registered first, so playing the strings can hold off the orbit controls.
    this.listen();
    this.orbit = new OrbitControls(camera, canvas);
    Object.assign(this.orbit, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      dampingFactor: 0.07,
      rotateSpeed: 0.4,
      minAzimuthAngle: -0.75,
      maxAzimuthAngle: 0.75,
      minPolarAngle: Math.PI / 2 - 0.6,
      maxPolarAngle: Math.PI / 2 + 0.5,
    });
    studio.onResize = () => this.fit();
    studio.onFrame = (dt) => this.frame(dt);
    this.fit();
    camera.position.setFromSphericalCoords(camera.position.length(), Math.PI / 2 + 0.03, 0.05);
    this.unwatchTheme = watchTheme(host, (colors) => {
      this.theme = colors;
      this.applyTheme();
    });
    studio.renderOnce();
  }

  private applyTheme() {
    this.studio.scene.background = new Color(this.theme.canvas);
    (this.wall.material as MeshStandardMaterial).color.setHex(this.theme.elevated);
    if (!this.studio.running) this.studio.renderOnce();
  }

  private wake(ms = 1500) {
    this.activeUntil = performance.now() + ms;
    this.studio.start();
  }

  /** Neck to the left on a wide screen, neck up on a tall one. */
  private fit() {
    const { camera, width, height } = this.studio;
    this.upright = width < height * 0.95;
    const { group } = this.guitar;
    const middle = 0.98;
    group.rotation.z = this.upright ? 0 : Math.PI / 2;
    group.position.set(this.upright ? 0 : middle, this.upright ? -middle : 0, 0);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const [w, h] = this.upright ? [1.62, 3.66] : [3.72, 1.62];
    const room = this.upright ? 0.66 : 0.68;
    const radius = Math.max(h / (2 * tan * room), w / (2 * tan * (width / height)));
    if (camera.position.lengthSq() < 0.01) camera.position.set(0, 0, 1);
    camera.position.setLength(radius);
    camera.setViewOffset(width, height, 0, height * (this.upright ? 0.115 : 0.07), width, height);
  }

  private listen() {
    const { canvas } = this.studio;
    const on = { signal: this.abort.signal };
    canvas.addEventListener("pointerdown", (e) => this.press(e), on);
    canvas.addEventListener("pointermove", (e) => this.move(e), on);
    canvas.addEventListener("pointerleave", () => {
      this.leave();
      this.wake();
    }, on);
    const release = (e: PointerEvent) => {
      this.wake();
      this.pressed = false;
      this.held = null;
      this.orbit.enabled = true;
      if (e.pointerType === "touch") this.leave();
      this.showFrets();
    };
    window.addEventListener("pointerup", release, on);
    window.addEventListener("pointercancel", release, on);
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.wake();
        this.scroll(e.deltaY);
      },
      { ...on, passive: false },
    );
  }

  /** Where the pointer meets the strings, in the guitar's own coordinates. */
  private touch(e: PointerEvent) {
    const box = this.studio.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    this.raycaster.setFromCamera(this.pointer, this.studio.camera);
    this.plane.set(new Vector3(0, 0, 1), -0.105);
    const hit = this.raycaster.ray.intersectPlane(this.plane, new Vector3());
    return hit && this.guitar.group.worldToLocal(hit);
  }

  /** The string and fret at a point on the neck, if it is one. */
  private spotOnNeck(at: { x: number; y: number }) {
    if (at.y < NECK_FROM || at.y > SCALE + 0.16) return null;
    const gap = stringX(1, at.y) - stringX(0, at.y);
    const string = Math.round(at.x / gap + 2.5);
    if (string < 0 || string > 5 || Math.abs(at.x) > gap * 3.4) return null;
    const fret = at.y >= SCALE ? 0 : Math.min(FRETS, Math.ceil(12 * Math.log2(SCALE / at.y)));
    return { string, fret };
  }

  private press(e: PointerEvent) {
    this.wake(4000);
    const at = this.touch(e);
    if (!at) return;
    const spot = this.spotOnNeck(at);
    const strumming = this.inStrumZone(at);
    this.orbit.enabled = !spot && !strumming;
    this.pressed = true;
    this.last = { x: at.x, y: at.y, at: performance.now() };
    if (spot) {
      this.held = spot;
      this.pluck(spot.string, spot.fret, 0.8);
      this.showFrets();
    } else if (strumming && e.pointerType === "touch") {
      // A tap right on a string should sound it, even without a swipe.
      const gap = stringX(1, at.y) - stringX(0, at.y);
      const string = Math.round(at.x / gap + 2.5);
      if (string >= 0 && string < 6 && Math.abs(at.x - stringX(string, at.y)) < gap * 0.3) this.pluckChord(string, 0.7);
    }
  }

  private inStrumZone = (at: { x: number; y: number }) =>
    at.y > STRUM_FROM && at.y < STRUM_TO && Math.abs(at.x) < 0.3;

  private move(e: PointerEvent) {
    this.wake(1500);
    const at = this.touch(e);
    if (!at) return;
    const now = performance.now();
    const before = this.last;
    this.last = { x: at.x, y: at.y, at: now };
    const dragging = this.pressed && !this.held && this.orbit.enabled;
    const zone = !dragging && this.inStrumZone(at);

    if (this.held) {
      // Sliding along a string, or across to another one, plays each new note.
      const spot = this.spotOnNeck(at);
      if (spot && (spot.string !== this.held.string || spot.fret !== this.held.fret)) {
        this.held = spot;
        this.pluck(spot.string, spot.fret, 0.55);
        this.showFrets();
      }
    } else if (before && zone && (this.pressed || e.pointerType !== "touch")) {
      this.cross(before, at, now - before.at);
    }

    this.over = zone;
    if (zone) this.pickHome.set(at.x, at.y, 0.15);
    const spot = !this.pressed && !zone && e.pointerType !== "touch" ? this.spotOnNeck(at) : null;
    this.ghost.visible = !!spot;
    if (spot) this.ghost.position.copy(this.fretSpot(spot.string, spot.fret));
    this.events.onNote(spot ? noteName(TUNING[spot.string] + spot.fret) : null);
    this.studio.canvas.style.cursor = zone ? "none" : spot || this.held ? "pointer" : "";
  }

  private leave() {
    this.last = null;
    this.over = false;
    this.ghost.visible = false;
    this.events.onNote(null);
  }

  /** Pluck every string between two pointer positions, in the order they were passed. */
  private cross(from: { x: number; y: number }, to: { x: number; y: number }, ms: number) {
    const strength = clamp(0.35 + Math.hypot(to.x - from.x, to.y - from.y) / Math.max(4, ms) * 45, 0.35, 1);
    const passed: { string: number; t: number }[] = [];
    for (let s = 0; s < 6; s++) {
      const a = from.x - stringX(s, from.y);
      const b = to.x - stringX(s, to.y);
      if (a === b || a * b > 0) continue;
      passed.push({ string: s, t: a / (a - b) });
    }
    passed.sort((p, q) => p.t - q.t);
    passed.forEach(({ string }) => this.pluckChord(string, strength));
  }

  private pluckChord(string: number, strength: number) {
    const fret = this.held?.string === string ? this.held.fret : this.frets[string];
    if (fret !== null) this.pluck(string, fret, strength);
  }

  pluck(string: number, fret: number, strength: number) {
    this.wake(4000);
    this.sound.pluck(string, fret, strength);
    this.guitar.strings[string].pluck(strength, fret);
  }

  /** Sound one string by number, with whatever chord is held. */
  playString(string: number) {
    this.pluckChord(string, 0.75);
  }

  setChord(name: string | null) {
    this.wake(4000);
    this.frets = name ? CHORDS[name] : OPEN;
    this.showFrets();
    this.events.onChord(name);
  }

  strum(direction: 1 | -1, strength = 0.8) {
    this.wake(4000);
    this.sweep = { at: direction === 1 ? -1 : 6, direction, strength, time: 0 };
  }

  /** Scrolling drags the pick across the strings. */
  private scroll(delta: number) {
    this.wake(4000);
    this.wheel += delta;
    const each = 22;
    while (Math.abs(this.wheel) >= each) {
      const direction = Math.sign(this.wheel) as 1 | -1;
      this.wheel -= direction * each;
      this.scrollString += direction;
      // Leave a gap after the last string, so it comes across as separate strums.
      if (this.scrollString > 7) this.scrollString = 0;
      if (this.scrollString < -2) this.scrollString = 5;
      const s = this.scrollString;
      if (s < 0 || s > 5) continue;
      this.pluckChord(s, 0.72);
      this.pickHome.set(stringX(s, 0.42) + direction * 0.02, 0.42, 0.15);
    }
  }
  private scrollString = -1;

  setOverdrive(on: boolean) {
    this.sound.setOverdrive(on);
  }

  /** Start or stop the little tune. */
  toggleTune() {
    this.wake(this.tune ? 4000 : 60000);
    this.tune = this.tune ? null : { beat: 0, wait: 0 };
    if (!this.tune) this.setChord(null);
    this.events.onPlaying(!!this.tune);
  }

  private fretSpot(string: number, fret: number) {
    const y = fret === 0 ? SCALE + 0.05 : fretY(fret) + (fretY(fret - 1) - fretY(fret)) * 0.36;
    return new Vector3(stringX(string, y), y, 0.108);
  }

  private showFrets() {
    this.dots.forEach((dot, s) => {
      const fret = this.held?.string === s ? this.held.fret : this.frets[s];
      dot.visible = !!fret;
      if (fret) dot.position.copy(this.fretSpot(s, fret));
    });
  }

  private frame(dt: number) {
    if (this.sweep) {
      const sweep = this.sweep;
      sweep.time += dt;
      while (sweep.time > 0.016) {
        sweep.time -= 0.016;
        sweep.at += sweep.direction;
        if (sweep.at < 0 || sweep.at > 5) {
          this.sweep = null;
          break;
        }
        this.pluckChord(sweep.at, sweep.strength);
        this.pickHome.set(stringX(sweep.at, 0.42) + sweep.direction * 0.03, 0.42, 0.15);
      }
    }

    if (this.tune) {
      this.tune.wait -= dt;
      if (this.tune.wait <= 0) {
        const { beat } = this.tune;
        const [chord, strings] = TUNE[Math.floor(beat / 8) % TUNE.length];
        if (beat % 8 === 0) this.setChord(chord);
        const s = strings[beat % 8];
        this.pluckChord(s, beat % 8 === 0 ? 0.85 : 0.5 + (beat % 2 ? 0 : 0.12));
        this.pickHome.set(stringX(s, 0.4) + 0.02, 0.4, 0.15);
        this.tune = { beat: beat + 1, wait: this.tune.wait + 0.27 };
      }
    }

    const quick = this.over ? 40 : 16;
    if (this.still) {
      this.pick.position.copy(this.pickHome);
    } else {
      this.pick.position.x = damp(this.pick.position.x, this.pickHome.x, quick, dt);
      this.pick.position.y = damp(this.pick.position.y, this.pickHome.y, quick, dt);
      this.pick.position.z = damp(this.pick.position.z, this.pickHome.z, quick, dt);
    }
    this.guitar.update(dt);
    const orbitMoved = this.orbit.update();
    const pickMoving =
      Math.abs(this.pick.position.x - this.pickHome.x) > 0.001 ||
      Math.abs(this.pick.position.y - this.pickHome.y) > 0.001 ||
      Math.abs(this.pick.position.z - this.pickHome.z) > 0.001;
    const active =
      this.sweep !== null ||
      this.tune !== null ||
      this.guitar.strings.some((str) => str.moving) ||
      pickMoving ||
      orbitMoved ||
      performance.now() < this.activeUntil;
    if (!active) this.studio.stop();
  }

  dispose() {
    this.abort.abort();
    this.unwatchTheme();
    this.orbit.dispose();
    this.sound.dispose();
    this.studio.dispose();
  }
}

/** A plectrum, point down towards the strings. */
function pickGeometry() {
  const s = new Shape();
  s.moveTo(0, -0.075);
  s.bezierCurveTo(0.03, -0.07, 0.085, 0.02, 0.08, 0.05);
  s.bezierCurveTo(0.075, 0.09, -0.075, 0.09, -0.08, 0.05);
  s.bezierCurveTo(-0.085, 0.02, -0.03, -0.07, 0, -0.075);
  const geometry = new ExtrudeGeometry(s, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // The point is what follows the pointer; the rest leans back out of the way.
  return geometry.translate(0, 0.075, 0).rotateZ(-Math.PI / 2 + 0.5).rotateY(-0.45).scale(0.95, 0.95, 0.95);
}
