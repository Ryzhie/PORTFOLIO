import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  type Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from "three";
import { parseMoves } from "../lib/cube-moves";
import { damp, lerp } from "../lib/math";
import { CubeModel } from "../three/CubeModel";
import { GuitarModel } from "../three/GuitarModel";
import { HandModel } from "../three/HandModel";
import { disposeTree } from "../three/kit";
import { LaptopModel } from "../three/LaptopModel";
import { Studio } from "../three/studio";
import type { ArtefactId } from "../types";

/** Screen pixels per wallpaper pixel. */
const GRAIN = 3;

/**
 * A live wallpaper in the spirit of Ryoku's own: one object on black, reduced
 * to four tones of bone. Here it's a real 3D model that turns as you scroll.
 * Frames only run while the turn or reveal is settling.
 */
export class DitherWallpaper {
  private studio: Studio;
  private target = new WebGLRenderTarget(4, 4);
  private flat = new Scene();
  private lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private ink: ShaderMaterial;
  private stand = new Group();
  private models = new Map<ArtefactId, { root: Object3D; size: number }>();
  private shown: ArtefactId = "hand";
  private scroll = 0;
  private turn = 0;
  private reveal = 0;

  constructor(
    host: HTMLElement,
    private still: boolean,
  ) {
    const studio = (this.studio = new Studio(host, { fov: 24, pixelRatio: 1, shadows: false }));
    const { scene, renderer, canvas } = studio;
    canvas.style.imageRendering = "pixelated";
    scene.background = new Color(0x000000);
    const key = new DirectionalLight(0xffffff, 3.1);
    key.position.set(-5, 5, 6);
    const rim = new DirectionalLight(0xffffff, 2.6);
    rim.position.set(6, 3, -5);
    scene.add(key, rim, new HemisphereLight(0xffffff, 0x000000, 0.32), this.stand);

    this.ink = new ShaderMaterial({
      uniforms: {
        picture: { value: this.target.texture },
        size: { value: new Vector2(4, 4) },
        bone: { value: new Color(0xf3ede1).convertLinearToSRGB() },
        reveal: { value: 0 },
      },
      depthTest: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D picture;
        uniform vec3 bone;
        uniform float reveal;
        varying vec2 at;
        float bayer2(vec2 p) { p = floor(p); return fract(p.x * 0.5 + p.y * p.y * 0.75); }
        float bayer4(vec2 p) { return bayer2(p * 0.5) * 0.25 + bayer2(p); }
        float bayer8(vec2 p) { return bayer4(p * 0.5) * 0.25 + bayer2(p); }
        void main() {
          vec3 c = texture2D(picture, at).rgb;
          float light = pow(dot(c, vec3(0.3, 0.59, 0.11)), 0.62) * reveal;
          float tone = floor(light * 3.0 + bayer8(gl_FragCoord.xy) * 0.94) / 3.0;
          gl_FragColor = vec4(bone * min(tone, 1.0), 1.0);
        }`,
    });
    this.flat.add(new Mesh(new PlaneGeometry(2, 2), this.ink));

    this.show("hand");
    studio.onResize = () => this.fit();
    this.fit();
    studio.onFrame = (dt) => this.frame(dt);
    studio.render = () => {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, studio.camera);
      renderer.setRenderTarget(null);
      renderer.render(this.flat, this.lens);
    };
    studio.renderOnce();
  }

  private fit() {
    const { renderer, width, height, camera } = this.studio;
    const w = Math.ceil(width / GRAIN);
    const h = Math.ceil(height / GRAIN);
    renderer.setSize(w, h, false);
    this.target.setSize(w, h);
    camera.position.set(0, 0, 9);
    camera.lookAt(0, 0, 0);
  }

  private build(id: ArtefactId) {
    if (id === "cube") {
      const cube = new CubeModel({ size: 2 });
      for (const turn of parseMoves("R U2 F' L D B2 R' U F2")) cube.apply(turn);
      cube.settle();
      cube.group.rotation.set(0.5, 0.3, 0);
      return { root: cube.group, size: 1 };
    }
    if (id === "guitar") {
      const guitar = new GuitarModel();
      const root = new Group().add(guitar.group);
      guitar.group.position.y = -1.25;
      root.rotation.z = -0.42;
      return { root, size: 0.82 };
    }
    if (id === "laptop") {
      const laptop = new LaptopModel();
      laptop.group.position.y = -0.85;
      laptop.group.rotation.x = 0.22;
      return { root: new Group().add(laptop.group), size: 1.05 };
    }
    const hand = new HandModel();
    hand.group.position.set(0, -1.55, -0.35);
    hand.placeTool(0, 1.12, 1.5, -0.34);
    hand.pose(0.42);
    return { root: new Group().add(hand.group), size: 1.12 };
  }

  /** Put a different artefact on the wallpaper. */
  show(id: ArtefactId) {
    if (!this.models.has(id)) {
      const model = this.build(id);
      this.models.set(id, model);
      this.stand.add(model.root);
    }
    if (id !== this.shown) this.reveal = 0;
    this.shown = id;
    for (const [key, { root }] of this.models) root.visible = key === id;
    this.wake();
  }

  /** Workspaces scrolled past, as a fraction: 0 is the first, 1 the second. */
  setScroll(at: number) {
    this.scroll = at;
    this.wake();
  }

  private wake() {
    if (this.still) {
      this.turn = this.scroll;
      this.reveal = 1;
      this.frame(0);
      this.studio.renderOnce();
      return;
    }
    this.studio.start();
  }

  private frame(dt: number) {
    const { width, height, camera } = this.studio;
    const model = this.models.get(this.shown)!;
    this.turn = dt ? damp(this.turn, this.scroll, 7, dt) : this.scroll;
    this.reveal = dt ? damp(this.reveal, 1, 3.2, dt) : 1;
    this.ink.uniforms.reveal.value = this.reveal;

    this.stand.rotation.y = -0.95 + this.turn * 1.9;
    const tall = width < height;
    this.stand.scale.setScalar(model.size * (tall ? 0.72 : 1));
    // Clear of the terminal on the first workspace, and centred by the last.
    const span = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * (width / height);
    const aside = tall ? 0 : lerp(0.62, 0, Math.min(1, this.turn / 2));
    this.stand.position.x = dt ? damp(this.stand.position.x, span * aside, 9, dt) : span * aside;

    if (!this.still && dt && Math.abs(this.turn - this.scroll) < 0.001 && Math.abs(this.reveal - 1) < 0.001) {
      this.studio.stop();
    }
  }

  dispose() {
    this.target.dispose();
    disposeTree(this.flat);
    this.studio.dispose();
  }
}
