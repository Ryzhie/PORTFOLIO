import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  RingGeometry,
  Group,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { css } from "../css";
import { lerp, seeded, smooth } from "../lib/math";
import { disposeTree, rbox } from "./kit";

export interface StudioOptions {
  fov?: number;
  /** Upper limit on device pixel ratio. */
  pixelRatio?: number;
  alpha?: boolean;
  shadows?: boolean;
}

/** Canvas, renderer, camera and render loop, sized to whatever element it's put in. */
export class Studio {
  readonly canvas = document.createElement("canvas");
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGLRenderer;
  width = 1;
  height = 1;

  onFrame?: (dt: number, time: number) => void;
  onResize?: (width: number, height: number) => void;
  /** Draws the frame. Replace it to add passes of your own. */
  render = () => this.renderer.render(this.scene, this.camera);

  private observer: ResizeObserver;
  /** Whether the driver links programs off the main thread. */
  private readonly parallel: boolean;
  private request = 0;
  private last = 0;
  private time = 0;
  /** How far the picture has been simplified for a slow machine: 0 is full quality. */
  private economy = 0;
  private slowFrames = 0;

  constructor(
    readonly host: HTMLElement,
    private options: StudioOptions = {},
  ) {
    const { fov = 26, alpha = false, shadows = true } = options;
    this.canvas.style.cssText = "display:block;width:100%;height:100%";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.dataset.running = "0";
    host.appendChild(this.canvas);
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, alpha });
    /* three.js reads LINK_STATUS and both shader logs straight after linking
       whenever this is on, and that read blocks until the driver has finished.
       It is the one thing that makes a parallel compile synchronous: with it
       off, `compileAsync` really does compile off the main thread and the
       first frame does not stall on a program. It only ever gated console
       diagnostics — the picture is the same either way. */
    this.renderer.debug.checkShaderErrors = false;
    this.parallel = this.renderer.extensions.has("KHR_parallel_shader_compile");
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = VSMShadowMap;
    this.camera = new PerspectiveCamera(fov, 1, 0.5, 120);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.measure();
  }

  private measure() {
    this.width = Math.max(1, this.host.clientWidth);
    this.height = Math.max(1, this.host.clientHeight);
    const sharp = Math.min(window.devicePixelRatio, this.options.pixelRatio ?? 2);
    this.renderer.setPixelRatio(sharp * [1, 0.8, 0.65, 0.5][this.economy]);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  resize() {
    this.measure();
    this.onResize?.(this.width, this.height);
    // Resizing clears the canvas, so draw again straight away to avoid a flash.
    this.tick(0);
  }

  get running() {
    return this.request !== 0;
  }

  start() {
    if (this.request) return;
    this.canvas.dataset.running = "1";
    this.last = performance.now();
    const loop = (now: number) => {
      this.request = requestAnimationFrame(loop);
      const gap = Math.max(0, (now - this.last) / 1000);
      this.last = now;
      this.keepUp(gap);
      // Long gaps, such as a hidden tab, count as a tenth of a second at most.
      this.tick(Math.min(0.1, gap));
    };
    this.request = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.request);
    this.request = 0;
    this.canvas.dataset.running = "0";
  }

  /** Draw one frame without starting a loop. */
  renderOnce() {
    this.tick(0);
  }

  /**
   * Draw a frame without advancing the scene, to bring the pipeline up.
   *
   * The shadow map's own depth programs are not covered by `compile()` — they
   * are only asked for when the map is first drawn — so the way to get them
   * compiled is to draw. Called while the set is still being assembled, this
   * pays for one piece's programs at a time instead of all of them at once.
   */
  warm() {
    this.render();
  }

  /**
   * Build every shader the scene needs before the first frame asks for it.
   *
   * Where the driver supports parallel compilation the work happens off the
   * main thread and the promise settles when it is done. Where it does not,
   * `compileAsync` still builds every new program in one synchronous call —
   * the longest task of the build — so each material is compiled on its own,
   * a frame given back between the ones that cost time. Either way the
   * picture is the same.
   */
  async compile() {
    if (this.parallel) {
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
        return;
      } catch {
        /* Fall through to building the programs one at a time. */
      }
    }
    await this.compilePaced();
  }

  /**
   * Build the scene's programs one material at a time.
   *
   * Each material is compiled through a stand-in scene that mirrors the real
   * one's environment, rotation and fog, with the real scene as the lighting
   * target, so the program is the exact one the first draw will ask for. The
   * frame is handed back once a compile has cost enough to be felt, so a
   * piece never lands as more than one program in one task.
   */
  private async compilePaced() {
    const batch = new Scene();
    batch.environment = this.scene.environment;
    batch.environmentRotation = this.scene.environmentRotation;
    batch.fog = this.scene.fog;
    const jobs: { geometry: BufferGeometry; material: Material; instanced?: InstancedMesh }[] = [];
    const seen = new Set<string>();
    this.scene.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const instanced = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh) : undefined;
      for (const material of materials) {
        const key = `${material.uuid}:${mesh.geometry.uuid}`;
        if (seen.has(key)) continue;
        seen.add(key);
        jobs.push({ geometry: mesh.geometry, material, instanced });
      }
    });
    let since = performance.now();
    for (const { geometry, material, instanced } of jobs) {
      if (performance.now() - since > 24) {
        await yieldToBrowser();
        since = performance.now();
      }
      const proxy = instanced
        ? Object.assign(new InstancedMesh(geometry, material, instanced.count), {
            instanceColor: instanced.instanceColor,
          })
        : new Mesh(geometry, material);
      batch.add(proxy);
      this.renderer.compile(batch, this.camera, this.scene);
      batch.remove(proxy);
    }
  }

  /**
   * Wait until every program the scene has asked for is linked.
   *
   * `compileAsync` covers the materials it can see; the shadow map's own depth
   * programs are only asked for when the map is first drawn. This is the same
   * non-blocking check it uses, over the whole cache, so the frame that is
   * revealed is drawn with every program ready rather than half of them.
   */
  async settle() {
    // `info.programs` holds three.js's own program wrappers, which carry the
    // non-blocking readiness check; the published type names the WebGL object.
    const programs = (this.renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
    for (let i = 0; i < 400; i++) {
      if (programs.every((program) => program.isReady())) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /** Trade some sharpness for smoothness if frames keep arriving late. */
  private keepUp(gap: number) {
    this.slowFrames = gap > 0.036 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 45 || this.economy === 3) return;
    this.slowFrames = 0;
    this.economy++;
    this.scene.traverse((o) => {
      const { shadow } = o as DirectionalLight;
      if (!shadow) return;
      shadow.mapSize.multiplyScalar(0.7).floor();
      shadow.radius *= 0.7;
      shadow.map?.dispose();
      shadow.map = null;
    });
    this.resize();
  }

  private tick(dt: number) {
    this.time += dt;
    this.onFrame?.(dt, this.time);
    this.render();
  }

  dispose() {
    this.stop();
    this.observer.disconnect();
    this.scene.environment?.dispose();
    disposeTree(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

/**
 * Hand the frame back to the browser. A slice of work ends here, so the page
 * can paint and answer input before the next one starts.
 *
 * The rAF is what makes it a real break — a bare `setTimeout` still runs
 * before the next paint. The timer is the fallback for a hidden tab, where
 * rAF never fires and the build would otherwise never finish.
 */
export const yieldToBrowser = () =>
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

/** Reflections from a room lit by big softboxes: overhead, a window side and a fill side. */
export function softboxes(renderer: WebGLRenderer): Texture {
  const room = new Scene();
  const wall = new SphereGeometry(24, 32, 20);
  const shade = new Float32Array(wall.attributes.position.count * 3);
  const low = new Color(0x77766a);
  const high = new Color(0xd5dcd3);
  const mixed = new Color();
  for (let i = 0; i < wall.attributes.position.count; i++) {
    mixed.lerpColors(low, high, smooth(-14, 14, wall.attributes.position.getY(i))).toArray(shade, i * 3);
  }
  wall.setAttribute("color", new BufferAttribute(shade, 3));
  room.add(new Mesh(wall, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));

  const panel = (w: number, h: number, at: [number, number, number], power: number, color = 0xfff8ec) => {
    const mesh = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(13, 8, [1, 13, 3], 6);
  panel(6, 11, [-15, 5, 5], 5, 0xfff3df);
  panel(4, 9, [15, 4, 2], 2, 0xe9f1ff);
  panel(16, 1.6, [0, 5, 17], 2);

  const generator = new PMREMGenerator(renderer);
  const texture = generator.fromScene(room, 0.035).texture;
  generator.dispose();
  disposeTree(room);
  return texture;
}

/** The two lights every set uses: a soft key with shadows, and light bounced from all around. */
export function lights(scene: Scene, reach = 8) {
  const key = new DirectionalLight(0xfff1dc, 2.6);
  key.position.set(-6, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const frame = key.shadow.camera;
  frame.left = -reach;
  frame.right = reach;
  frame.top = reach * 0.8;
  frame.bottom = -reach * 0.7;
  frame.near = 1;
  frame.far = 34;
  const fill = new HemisphereLight(0xe4ece4, 0x9a9478, 0.9);
  scene.add(key, key.target, fill);
  return { key, fill };
}

/** A photographer's paper sweep: floor, curve and wall in one seamless piece. */
export function paperSweep(color: ColorRepresentation, { floor = 0, wall = -5.4, height = 17, width = 80, front = 22 } = {}) {
  const radius = 1.9;
  const profile: [z: number, y: number][] = [];
  for (let i = 0; i <= 26; i++) profile.push([lerp(front, wall + radius, i / 26), 0]);
  for (let i = 1; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2);
    profile.push([wall + radius - Math.sin(a) * radius, radius - Math.cos(a) * radius]);
  }
  for (let i = 1; i <= 12; i++) profile.push([wall, lerp(radius, height, i / 12)]);

  const columns = 48;
  const positions: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  profile.forEach(([z, y], row) => {
    for (let c = 0; c <= columns; c++) {
      const x = lerp(-width / 2, width / 2, c / columns);
      positions.push(x, y + floor, z);
      // Light falls off towards the edges of the set.
      const v = 1 - 0.42 * smooth(6, 24, Math.hypot(x * 0.8, z * 0.7, Math.max(0, y - 3) * 1.5));
      colors.push(v, v, v);
      if (row && c) {
        const i = row * (columns + 1) + c;
        index.push(i - columns - 2, i - columns - 1, i - 1, i - columns - 1, i, i - 1);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({ color, roughness: 1, vertexColors: true, envMapIntensity: 0.45 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

function drawn(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export interface BoardColors {
  face: number;
  edgeA: number;
  edgeB: number;
  grainDark: number;
  grainLight: number;
  disc: number;
  discSide: number;
  gap: number;
}

function grain(base: number, seed: number, dark: number, light: number, w = 2048, h = 1024) {
  return drawn(w, h, (ctx) => {
    const random = seeded(seed);
    ctx.fillStyle = css(base);
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = random() * h;
      const drift = (random() - 0.5) * 60;
      const wave = 4 + random() * 22;
      ctx.strokeStyle = css(random() < 0.72 ? dark : light, 0.03 + random() * 0.09);
      ctx.lineWidth = 0.7 + random() * 3.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 64) {
        ctx.lineTo(x, y + drift * (x / w) + Math.sin(x / 260 + i * 0.7) * wave * 0.4);
      }
      ctx.stroke();
    }
  });
}

/** A thick sheet of board, with its layers showing at the edge. */
export function plywood(width: number, depth: number, colors: BoardColors, thickness = 0.3) {
  const layers = drawn(8, 128, (ctx) => {
    const count = 11;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = css(i % 2 ? colors.edgeA : colors.edgeB);
      ctx.fillRect(0, (i * 128) / count, 8, 128 / count + 1);
    }
  });
  layers.wrapS = RepeatWrapping;
  const edge = new MeshStandardMaterial({ map: layers, roughness: 0.8 });
  const face = new MeshStandardMaterial({
    map: grain(colors.face, 3, colors.grainDark, colors.grainLight),
    roughness: 0.62,
  });
  const mesh = new Mesh(rbox(width, thickness, depth, 0.035, 3), [edge, edge, face, face, edge, edge]);
  mesh.position.y = -thickness / 2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/** The grain every turntable disc wears. One recipe, so it is drawn once. */
export const discGrain = (colors: BoardColors) =>
  grain(colors.disc, 5, colors.grainDark, colors.grainLight, 1024, 1024);

/** A disc let into the board, for things that turn. */
export function turntable(radius: number, colors: BoardColors, discMap = discGrain(colors)) {
  const group = new Group();
  const disc = new Mesh(
    new CylinderGeometry(radius, radius, 0.03, 72),
    [
      new MeshStandardMaterial({ color: colors.discSide, roughness: 0.7 }),
      new MeshStandardMaterial({ map: discMap, roughness: 0.55 }),
      new MeshStandardMaterial({ color: colors.discSide }),
    ],
  );
  const gap = new Mesh(
    new RingGeometry(radius, radius + 0.03, 72).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: colors.gap, roughness: 1 }),
  );
  gap.position.y = 0.002;
  disc.receiveShadow = gap.receiveShadow = true;
  group.add(disc, gap);
  return group;
}

/** The dark, blurred patch where something meets the surface it's on. */
export function contactShadow(width: number, depth: number, opacity = 0.4) {
  const texture = drawn(256, 256, (ctx) => {
    const fade = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, css(0x000000, 1));
    fade.addColorStop(0.45, css(0x000000, 0.62));
    fade.addColorStop(0.75, css(0x000000, 0.18));
    fade.addColorStop(1, css(0x000000, 0));
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 256, 256);
  });
  const mesh = new Mesh(
    new CircleGeometry(0.5, 40).rotateX(-Math.PI / 2).scale(width, 1, depth),
    new MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  mesh.position.y = 0.022;
  mesh.renderOrder = 1;
  return mesh;
}

/** The soft shadow a slab casts on the floor all the way round it. */
export function underShadow(width: number, depth: number, drop: number) {
  const spread = 1.5;
  const scale = 48;
  const w = Math.round((width + spread * 2) * scale);
  const h = Math.round((depth + spread * 2) * scale);
  const texture = drawn(w, h, (ctx) => {
    // Draw the slab off-canvas and keep only its blurred shadow.
    ctx.shadowColor = css(0x000000, 0.62);
    ctx.shadowBlur = spread * scale * 0.72;
    ctx.shadowOffsetX = w * 2;
    ctx.fillRect(spread * scale - w * 2, spread * scale, width * scale, depth * scale);
  });
  const mesh = new Mesh(
    new PlaneGeometry(width + spread * 2, depth + spread * 2).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  );
  // Its parent is centred on the slab, half a thickness above the floor.
  mesh.position.set(0.08, -drop / 2 + 0.004, 0.1);
  mesh.renderOrder = 1;
  return mesh;
}
