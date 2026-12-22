"use client";

import { useEffect, useRef } from "react";
import "./MeshField.css";

/**
 * MeshField — a soft animated mesh gradient behind a page, drawn from the
 * page's own hue.
 *
 * A domain-warped fBm in one small fragment shader: three colour stops (all
 * derived from `--page-hue` at three lightness/chroma points) are mixed
 * through the warp, with a fine per-device-pixel grain on top so the field
 * reads as printed rather than as a smooth CSS gradient.
 *
 * No @react-three/fiber or shadergradient: one WebGL2 canvas, one draw call,
 * a few KB. It drifts at ~10 fps only while a moment is in flight — the
 * entrance's part, a page-hue or theme cross-fade — and then rests on one
 * still frame, so a settled page costs zero rAF. It stops out of view, when
 * the tab is hidden, and under reduced motion (one still frame).
 * Without WebGL2 the CSS fallback (the same three stops as a static gradient)
 * stays visible — no error, no shift.
 */

const VERT = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}`;

const FRAG = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 R;
uniform float T;
uniform float S;
uniform float P;
uniform float G;
uniform vec3 A;
uniform vec3 B;
uniform vec3 C;
uniform vec3 D;

float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(h(i),h(i+vec2(1.0,0.0)),u.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),u.x),u.y);
}
float fb(vec2 p){
  float v=0.0,a=0.5;
  mat2 r=mat2(0.8,0.6,-0.6,0.8);
  for(int i=0;i<3;i++){v+=a*n(p);p=r*p*2.02;a*=0.5;}
  return v;
}

void main(){
  vec2 uv=gl_FragCoord.xy/R.y;
  uv.x+=S*3.7;
  float t=T*0.12;
  vec2 q=vec2(fb(uv*2.0+t),fb(uv*2.0+5.2-t*0.8));
  float f=fb(uv*1.9+2.8*q+t*0.4);

  vec3 col=mix(A,B,smoothstep(0.22,0.78,f));
  col=mix(col,C,smoothstep(0.30,0.86,q.x*0.6+f*0.5));

  float m=smoothstep(1.06,0.12,length((uv-vec2(0.5,0.46))*vec2(1.0,1.15)));
  m*=smoothstep(0.0,0.26,uv.y);
  col=mix(D,col,m*0.92);

  float g=h(gl_FragCoord.xy+S*91.0)-0.5;
  col+=g*G*m;

  O=vec4(clamp(col,0.0,1.0),1.0);
}`;

type Variant =
  | "home" | "about" | "projects" | "explorations" | "writing"
  | "library" | "hobbies" | "profile" | "links";

const SEED: Record<Variant, number> = {
  home: 0.11, about: 0.37, projects: 0.62, explorations: 0.83, writing: 0.24,
  library: 0.51, hobbies: 0.71, profile: 0.44, links: 0.92,
};

const GRAIN = { dark: 0.011, paper: 0.014 };

function parseColor(value: string): [number, number, number] {
  const v = value.trim();
  if (v.startsWith("#")) {
    let x = v.slice(1);
    if (x.length === 3) x = x.replace(/./g, (c) => c + c);
    const n = parseInt(x.slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(/[, ]+/).map((x) => parseFloat(x) / 255);
    return [r, g, b];
  }
  const o = v.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  if (o) return [parseFloat(o[1]), parseFloat(o[2]), parseFloat(o[3])];
  return [0, 0, 0];
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function toOklab([r, g, b]: [number, number, number]): [number, number, number] {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab(L: number, a: number, b: number): [number, number, number] {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [gam(Math.max(0, r)), gam(Math.max(0, g)), gam(Math.max(0, bb))];
}

function stops(hue: [number, number, number], paper: boolean): [number, number, number][] {
  const [, a, b] = toOklab(hue);
  const chroma = Math.hypot(a, b);
  const ang = Math.atan2(b, a);
  const mk = (L: number, c: number) => fromOklab(L, Math.cos(ang) * c, Math.sin(ang) * c);
  // Paper: a warm near-white ground carrying a faint wash of the hue.
  if (paper) {
    const c = Math.min(chroma, 0.06);
    return [mk(0.962, c * 0.7), mk(0.986, c * 0.42), mk(0.936, c * 0.85)];
  }
  // Dark: three low-lightness tints of the hue, sitting a few levels above the
  // near-black canvas so the field is atmosphere, not a glow.
  const c = Math.min(chroma, 0.06);
  return [mk(0.15, c * 1.0), mk(0.195, c * 0.68), mk(0.13, c * 0.9)];
}

export function MeshField({ variant }: { variant: Variant }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hue = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const root = host.current;
    if (!el || !root) return;

    const gl = el.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      el.dataset.off = "1";
      root.dataset.off = "1";
      return;
    }

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      el.dataset.off = "1";
      root.dataset.off = "1";
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uR = U("R"), uT = U("T"), uS = U("S"), uP = U("P"), uG = U("G");
    const uA = U("A"), uB = U("B"), uC = U("C"), uD = U("D");

    let paper = false;
    let ground: [number, number, number] = [0, 0, 0];
    let trip: [number, number, number][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

    const readColors = () => {
      const hostStyle = getComputedStyle(root);
      paper = document.documentElement.dataset.theme === "paper";
      const h = parseColor(hue.current ? getComputedStyle(hue.current).color : hostStyle.getPropertyValue("--page-hue"));
      ground = parseColor(hostStyle.getPropertyValue("--bg-canvas"));
      trip = stops(h, paper);
      gl.uniform3fv(uD, ground);
      gl.uniform3fv(uA, trip[0]);
      gl.uniform3fv(uB, trip[1]);
      gl.uniform3fv(uC, trip[2]);
      gl.uniform1f(uP, paper ? 1 : 0);
      gl.uniform1f(uG, paper ? GRAIN.paper : GRAIN.dark);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(root.clientWidth * dpr));
      const h = Math.max(1, Math.round(root.clientHeight * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uR, w, h);
      gl.uniform1f(uS, SEED[variant]);
    };

    let running = false;
    let raf = 0;
    let timer = 0;
    let start = performance.now();
    let lastTime = 0;

    const draw = (t: number) => {
      lastTime = t;
      gl.uniform1f(uT, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const INTERVAL = 1000 / 10;

    /* The field drifts only while a moment is in flight — the entrance's part,
       a page-hue or theme cross-fade — and always ends: after the drift it
       rests on one still frame, so a settled page costs zero rAF. */
    let until = 0;
    const frame = (now: number) => {
      raf = 0;
      draw((now - start) / 1000);
      if (running && performance.now() < until) {
        timer = window.setTimeout(() => { raf = requestAnimationFrame(frame); }, INTERVAL);
      } else {
        running = false;
      }
    };

    const begin = (driftMs: number) => {
      if (running) {
        until = Math.max(until, performance.now() + driftMs);
        return;
      }
      if (reduce.matches || document.hidden || !visible) {
        draw(lastTime || 0);
        return;
      }
      running = true;
      start = performance.now() - lastTime * 1000;
      until = performance.now() + driftMs;
      frame(performance.now());
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(timer);
      raf = 0;
      timer = 0;
    };

    let visible = true;
    const io = new IntersectionObserver(
      ([e]) => { visible = e.isIntersecting; if (visible) draw(lastTime || 0); else stop(); },
      { threshold: 0 }
    );
    io.observe(root);

    const onVis = () => (document.hidden ? stop() : draw(lastTime || 0));
    document.addEventListener("visibilitychange", onVis);

    const onResize = () => { resize(); readColors(); if (!running) draw(lastTime); };
    window.addEventListener("resize", onResize);

    const settle = () => {
      readColors();
      if (!running) draw(lastTime || 0);
    };
    const theme = new MutationObserver(() => {
      readColors();
      if (!running) draw(lastTime || 0);
      // The page hue is a 240ms transition; re-read across it so the stops
      // follow the arriving page rather than jumping at the attribute change.
      window.setTimeout(settle, 150);
      window.setTimeout(settle, 320);
      if (!reduce.matches) begin(420);
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-page", "class"] });

    const onReduce = () => {
      if (reduce.matches) { stop(); draw(lastTime || 0); } else begin(400);
    };
    reduce.addEventListener("change", onReduce);

    const onLost = (e: Event) => { e.preventDefault(); stop(); el.dataset.off = "1"; root.dataset.off = "1"; };
    el.addEventListener("webglcontextlost", onLost);

    resize();
    readColors();
    draw(0); // one still frame up front, even before motion starts
    root.dataset.ready = "1";
    // The entrance's own moment: the field drifts through the boot's part (and
    // reads as settling on a bootless repeat visit), then rests on stillness.
    begin(2000);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      theme.disconnect();
      reduce.removeEventListener("change", onReduce);
      el.removeEventListener("webglcontextlost", onLost);
    };
  }, [variant]);

  return (
    <div ref={host} className="mesh-field" data-field={variant} data-route-ready aria-hidden="true">
      <div className="mesh-field__fallback" />
      <span ref={hue} className="mesh-field__hue" />
      <canvas ref={canvas} className="mesh-field__canvas" />
    </div>
  );
}
