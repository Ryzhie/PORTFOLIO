"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { readTokens, watchTheme } from "@/lib/tokens";
import { afterLoad } from "@/lib/after-paint";
import "./Noise.css";

/**
 * Noise — a still filmic grain laid under the page, from the ReactBits
 * (registry: Noise-JS-CSS) markup and paint path, with these changes and no
 * more.
 *
 * 1. `fps: 0` means no frame loop at all. A still grain has nothing to
 *    schedule, so idle is zero rAF frames rather than one wasted frame per
 *    mount.
 * 2. The dust and scratch tones are read from `--text-ink` and
 *    `--bg-elevated` instead of two hard-coded warm greys, so the specks are
 *    ink on paper and faint lift on near-black, and follow a theme change
 *    (canvas cannot resolve `var(--…)`, so `readTokens` resolves them).
 *    0.3 / 0.7 in favour of the faint tone, which is what the printed register
 *    wants: a few grains that catch light, more that only deepen.
 * 3. No dust canvas is allocated when there is nothing to draw on it. With the
 *    dust and the scratches both at 0 the element is parked at one pixel until
 *    a speck is asked for.
 * 4. The grain field is painted at the device pixel ratio, once, into a
 *    viewport-sized canvas — never as a small 1× tile stretched by the browser.
 *    The registry paints a 256px tile, sets `background-size: 256px` and
 *    `image-rendering: pixelated`; at DPR 2 each source texel is then stretched
 *    across a 2×2 block of device pixels by nearest-neighbour, so the grain
 *    reads as a countable pixel lattice rather than texture. Here every noise
 *    sample is one device pixel (or a `size`-pixel block), the field is the
 *    whole viewport so there is no repeating tile to spot, and no nearest-
 *    neighbour sampling exists anywhere in the chain. The field's mean is the
 *    page colour, so the grain both darkens and lightens around `--bg-canvas`
 *    and the theme change re-paints it.
 * 5. The tint Rishi asked for is a wash on the root: `--text-muted` at a few
 *    percent, which lifts near-black and deepens paper by the same amount in
 *    each theme's own direction without introducing a colour. It is set by the
 *    shell, not here.
 *
 * `scratches` and `flicker` need the loop: at `fps: 0` the scratch list is only
 * aged inside a tick, so there are no scratches to draw. That is the library's
 * behaviour, not a regression here — a still scratch is a hair.
 * 6. The one-shot paint runs in yielded row bands: the walk fills ~8 ms of
 *    device pixels per task (`scheduler.yield`, `setTimeout(0)` elsewhere) and
 *    the reveal copies the finished field a band at a time, so nothing waits
 *    on a full-viewport task. Seed, sample order and every painted pixel are
 *    exactly what the single-task walk produced.
 */

const TAU = Math.PI * 2;
const BLENDS = ["normal", "overlay", "soft-light", "multiply", "screen", "difference"] as const;
/** Absolute guard on the grain backing store (~80 MB at 4 bytes/px). Up to this
 *  the field is painted at the true device pixel ratio so a sample is one device
 *  pixel; only a very large retina viewport (a 4K desktop at DPR 2) is painted
 *  at a slightly lower scale and smoothed rather than blocked — soft, never a
 *  lattice. */
const MAX_GRAIN_PIXELS = 20_000_000;

type BlendMode = (typeof BLENDS)[number];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const generator = (seed: number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Yield between paint bands: `scheduler.yield` keeps the continuation at
 * user-visible priority where the API exists (Chromium); `setTimeout(0)` is
 * the fallback everywhere else, Safari included. Either way every band is its
 * own task, so the paint queues behind nothing and nothing queues behind the
 * paint for more than one band.
 */
const yieldBand = (): Promise<void> => {
  const scheduler = (globalThis as unknown as { scheduler?: { yield?: () => Promise<void> } })
    .scheduler;
  if (typeof scheduler?.yield === "function") return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
};

/**
 * Paint a full-field grain into `canvas`, sized to the CSS box `width`×`height`
 * at the device pixel ratio. Each `size`-pixel block is one noise sample, so at
 * the default 1 a sample is a single device pixel and nothing is ever stretched
 * across more than one. No `image-rendering` hint is set anywhere, so if the
 * scale is ever reduced the browser smooths rather than blocking.
 *
 * The walk itself runs in `noise-grain.worker.ts`: on the main thread it was
 * 0.4–1.1 s of the load task on every route (LoAF, this site), for a texture
 * the visitor never touches. The finished buffer is cached per field, so a
 * theme change or a remount puts the same pixels back without recomputing.
 *
 * A browser without workers falls back to the banded main-thread walk:
 * `WALK_BAND_PIXELS` bounds the per-task compute, `PUT_BAND_PIXELS` the
 * per-task copy (a put is a plain blit, several times cheaper per pixel than
 * the walk). `isCurrent` returns false once a newer paint has taken the canvas
 * or the component has gone; the bands stop at the next boundary, and the
 * finished raster is byte-for-byte what the single-task walk wrote, because
 * the seed and the row-major sample order are unchanged.
 */
const WALK_BAND_PIXELS = 8_192;
const PUT_BAND_PIXELS = 65_536;

const grainCache = new Map<string, Uint8ClampedArray<ArrayBuffer>>();
let grainWorker: Worker | null = null;
let grainWorkerTried = false;
const grainPending = new Map<string, (data: Uint8ClampedArray<ArrayBuffer>) => void>();

type GrainReply = { key: string; width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> };

const grainWorkerFor = () => {
  if (grainWorker || grainWorkerTried) return grainWorker;
  grainWorkerTried = true;
  try {
    grainWorker = new Worker(new URL("./noise-grain.worker.ts", import.meta.url));
    grainWorker.onmessage = (event: MessageEvent<GrainReply>) => {
      const { key, data } = event.data;
      grainCache.set(key, data);
      const resolve = grainPending.get(key);
      grainPending.delete(key);
      resolve?.(data);
    };
    grainWorker.onerror = () => {
      grainWorker = null;
      for (const resolve of grainPending.values()) resolve(new Uint8ClampedArray(0));
      grainPending.clear();
    };
  } catch {
    grainWorker = null;
  }
  return grainWorker;
};

const requestGrain = (key: string, request: Omit<GrainReply, "data"> & { contrast: number; colored: boolean; centre: number; size: number }) =>
  new Promise<Uint8ClampedArray<ArrayBuffer> | null>((resolve) => {
    const worker = grainWorkerFor();
    if (!worker) {
      resolve(null);
      return;
    }
    grainPending.set(key, resolve);
    worker.postMessage({ ...request, key });
  });

/** Put a finished raster in bands, so no single task carries the copy. */
const putBanded = async (
  ctx: CanvasRenderingContext2D,
  image: ImageData,
  W: number,
  H: number,
  isCurrent: () => boolean
) => {
  const putRows = Math.max(1, Math.round(PUT_BAND_PIXELS / W));
  for (let y0 = 0; y0 < H; y0 += putRows) {
    if (!isCurrent()) return;
    const y1 = Math.min(y0 + putRows, H);
    // The dirty rect selects source rows y0..y1 in the buffer; the image's
    // origin sits at (dx, dy), so a source pixel (x, y0) lands on (x, y0).
    ctx.putImageData(image, 0, 0, 0, y0, W, y1 - y0);
    if (y1 < H) await yieldBand();
  }
};

/** The same field on the main thread, for a browser without workers. */
const paintGrainHere = async (
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  contrast: number,
  colored: boolean,
  centre: number,
  size: number,
  isCurrent: () => boolean
) => {
  const image = ctx.createImageData(W, H);
  const data = image.data;
  const random = generator(1013904223);
  const range = 0.5 + contrast * 1.1;
  const sample = () => clamp(centre + (random() + random() - 1) * range, 0, 1) * 255;
  const block = Math.max(1, Math.round(size));
  // Band boundaries sit on block multiples, so a `block`-pixel cell never
  // straddles a yield and the sample order is the single-task order.
  const walkRows = Math.max(block, Math.round(WALK_BAND_PIXELS / W / block) * block);

  for (let y0 = 0; y0 < H; y0 += walkRows) {
    if (!isCurrent()) return;
    const y1 = Math.min(y0 + walkRows, H);
    // Walk the band's `block`-pixel cells and write each whole cell at once.
    // At block = 1 this is a plain per-device-pixel pass over the band.
    if (block === 1) {
      for (let i = y0 * W * 4; i < y1 * W * 4; i += 4) {
        const value = sample();
        data[i] = value;
        data[i + 1] = colored ? sample() : value;
        data[i + 2] = colored ? sample() : value;
        data[i + 3] = 255;
      }
    } else {
      for (let y = y0; y < y1; y += block) {
        for (let x = 0; x < W; x += block) {
          const value = sample();
          const g = colored ? sample() : value;
          const b = colored ? sample() : value;
          const yEnd = Math.min(y + block, H);
          const xEnd = Math.min(x + block, W);
          for (let yy = y; yy < yEnd; yy++) {
            let idx = (yy * W + x) * 4;
            for (let xx = x; xx < xEnd; xx++) {
              data[idx] = value;
              data[idx + 1] = g;
              data[idx + 2] = b;
              data[idx + 3] = 255;
              idx += 4;
            }
          }
        }
      }
    }
    if (y1 < H) await yieldBand();
  }

  await putBanded(ctx, image, W, H, isCurrent);
};

const paintGrainField = async (
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  contrast: number,
  colored: boolean,
  centre: number,
  size: number,
  isCurrent: () => boolean
) => {
  const dpr = window.devicePixelRatio || 1;
  let scale = dpr;
  if (width * height * scale * scale > MAX_GRAIN_PIXELS) {
    scale = Math.sqrt(MAX_GRAIN_PIXELS / (width * height));
  }
  const W = Math.max(1, Math.round(width * scale));
  const H = Math.max(1, Math.round(height * scale));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const key = `${W}x${H}:${contrast}:${colored ? 1 : 0}:${centre}:${size}`;
  const cached = grainCache.get(key);
  if (cached) {
    await putBanded(ctx, new ImageData(cached, W, H), W, H, isCurrent);
    return;
  }
  const data = await requestGrain(key, { key, width: W, height: H, contrast, colored, centre, size });
  if (!isCurrent()) return;
  if (!data || data.length !== W * H * 4) {
    await paintGrainHere(ctx, W, H, contrast, colored, centre, size, isCurrent);
    return;
  }
  await putBanded(ctx, new ImageData(data, W, H), W, H, isCurrent);
};

/** The tile's mean, in the same 0–1 space `paintGrainField` samples in. */
const hexMean = (hex: string) => {
  const raw = hex.replace("#", "").trim();
  const full = raw.length === 3 ? raw.replace(/./g, (c) => c + c) : raw;
  const value = Number.parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(value)) return 0.5;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return (r + g + b) / 3 / 255;
};

/** `--text-ink` arrives as hex; a canvas fill needs components. */
const rgbTriple = (hex: string) => {
  const raw = hex.replace("#", "").trim();
  const full = raw.length === 3 ? raw.replace(/./g, (c) => c + c) : raw;
  const value = Number.parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(value)) return "128, 128, 128";
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

const drawSpeck = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tone: string,
  alpha: number
) => {
  const lobes = 1 + Math.floor(Math.random() * 3);
  for (let k = 0; k < lobes; k++) {
    const ox = x + (Math.random() - 0.5) * radius * 1.4;
    const oy = y + (Math.random() - 0.5) * radius * 1.4;
    const size = radius * (0.55 + Math.random() * 0.5);
    const fill = ctx.createRadialGradient(ox, oy, 0, ox, oy, size);
    fill.addColorStop(0, `rgba(${tone}, ${alpha})`);
    fill.addColorStop(0.55, `rgba(${tone}, ${alpha * 0.85})`);
    fill.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(ox, oy, size, 0, TAU);
    ctx.fill();
  }
};

const drawHair = (ctx: CanvasRenderingContext2D, width: number, height: number, tone: string) => {
  const x = Math.random() * width;
  const y = Math.random() * height;
  const length = 14 + Math.random() * 46;
  const angle = Math.random() * TAU;
  const bend = (Math.random() - 0.5) * length * 0.9;
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;
  const cx = (x + ex) / 2 - Math.sin(angle) * bend;
  const cy = (y + ey) / 2 + Math.cos(angle) * bend;
  ctx.strokeStyle = `rgba(${tone}, ${0.4 + Math.random() * 0.35})`;
  ctx.lineWidth = 0.6 + Math.random() * 0.7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.stroke();
};

export interface NoiseProps {
  /** 0–1. The grain is texture, not a layer. */
  opacity?: number;
  /** Grain coarseness: the noise sample size in device pixels. 1 is finest. */
  size?: number;
  /** 0 paints one frame and stops. */
  fps?: number;
  blendMode?: BlendMode;
  contrast?: number;
  colored?: boolean;
  dust?: number;
  scratches?: number;
  scanlines?: number;
  flicker?: number;
  fixed?: boolean;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

export function Noise({
  opacity = 0.2,
  size = 1,
  fps = 24,
  blendMode = "overlay",
  contrast = 0.6,
  colored = false,
  dust = 0,
  scratches = 0,
  scanlines = 0,
  flicker = 0,
  fixed = false,
  zIndex,
  className = "",
  style,
}: NoiseProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const grainRef = useRef<HTMLCanvasElement | null>(null);
  const dustRef = useRef<HTMLCanvasElement | null>(null);
  const linesRef = useRef<HTMLDivElement | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const settings = {
    opacity: clamp(opacity, 0, 1),
    size: Math.max(0.5, size),
    fps: clamp(fps, 0, 60),
    flicker: clamp(flicker, 0, 1),
    dust: clamp(dust, 0, 1),
    scratches: clamp(scratches, 0, 1),
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const blend: BlendMode = BLENDS.includes(blendMode) ? blendMode : "normal";

  useEffect(() => {
    const root = rootRef.current;
    const grain = grainRef.current;
    const canvas = dustRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !grain || !canvas || !ctx) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const scratchList: { x: number; age: number; life: number; weight: number; light: boolean; phase: number }[] = [];
    let raf = 0;
    let last = 0;
    let roll = 0;
    let visible = true;
    let alive = true;
    let width = 1;
    let height = 1;
    let grainReady = false;
    // One paint owns the canvas at a time: a resize or theme change mid-paint
    // bumps the token, and the superseded bands stop at their next boundary.
    let paintSeq = 0;

    const paintGrain = () => {
      const token = ++paintSeq;
      const [canvasColour] = readTokens(["--bg-canvas"]);
      const s = settingsRef.current;
      void paintGrainField(
        grain,
        Math.max(1, root.clientWidth),
        Math.max(1, root.clientHeight),
        clamp(contrast, 0, 1),
        colored,
        hexMean(canvasColour),
        s.size,
        () => alive && token === paintSeq
      );
    };

    const paintDust = (s: typeof settings, step: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (s.dust <= 0 && s.scratches <= 0 && scratchList.length === 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = (width * height) / 400000;
      const [ink, lift] = readTokens(["--text-ink", "--bg-elevated"]).map(rgbTriple);

      if (s.dust > 0) {
        const specks = Math.round(s.dust * 42 * area * (0.6 + Math.random() * 0.8));
        for (let i = 0; i < specks; i++) {
          const light = Math.random() < 0.3;
          drawSpeck(
            ctx,
            Math.random() * width,
            Math.random() * height,
            0.6 + Math.random() ** 2.5 * 3.4,
            light ? ink : lift,
            0.6 + Math.random() * 0.35
          );
        }
        const hairs = Math.random() < s.dust * 0.7 ? 1 + Math.floor(Math.random() * s.dust * 2.4) : 0;
        for (let i = 0; i < hairs; i++) drawHair(ctx, width, height, ink);
      }

      if (step) {
        if (scratchList.length < 3 && Math.random() < s.scratches * 0.06) {
          scratchList.push({
            x: Math.random() * width,
            age: 0,
            life: 0.6 + Math.random() * 2.6,
            weight: 0.6 + Math.random() * 0.8,
            light: Math.random() < 0.7,
            phase: Math.random() * TAU,
          });
        }
        for (let i = scratchList.length - 1; i >= 0; i--) {
          const scratch = scratchList[i];
          scratch.age += step;
          scratch.x += (Math.random() - 0.5) * 1.2;
          if (scratch.age >= scratch.life) scratchList.splice(i, 1);
        }
      }
      scratchList.forEach((scratch) => {
        const fade = Math.min(1, scratch.age / 0.15, (scratch.life - scratch.age) / 0.3);
        const alpha = (0.25 + Math.random() * 0.35) * fade;
        ctx.strokeStyle = `rgba(${scratch.light ? ink : lift}, ${alpha})`;
        ctx.lineWidth = scratch.weight;
        ctx.beginPath();
        for (let y = 0; y <= height; y += 24) {
          const x = scratch.x + Math.sin(y * 0.012 + scratch.phase) * 1.4;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      if (grainReady) paintGrain();
      const s = settingsRef.current;
      if (s.dust <= 0 && s.scratches <= 0 && scratchList.length === 0) {
        // Nothing to paint: keep the canvas at a single pixel rather than
        // allocating the viewport at device resolution for an empty layer.
        if (canvas.width !== 1 || canvas.height !== 1) {
          canvas.width = 1;
          canvas.height = 1;
        }
        return;
      }
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paintDust(s, 0);
    };

    const tick = (now: number) => {
      raf = 0;
      if (!alive) return;
      const s = settingsRef.current;
      const rate = reduce ? 0 : s.fps;
      if (rate > 0 && now - last >= 1000 / rate) {
        const step = last ? Math.min(0.2, (now - last) / 1000) : 1 / rate;
        last = now;
        grain.style.opacity = String(s.opacity * (1 - s.flicker * Math.random() * 0.7));
        roll = (roll + 1) % 3;
        linesRef.current?.style.setProperty("background-position", `0 ${roll}px`);
        paintDust(s, step);
      }
      if (visible && rate > 0) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      paintDust(settingsRef.current, 0);
      // A still grain has nothing to tick: no frame is scheduled, so idle is
      // genuinely zero rAF frames.
      if (raf || !alive || !visible || reduce || settingsRef.current.fps <= 0) return;
      raf = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    const visibility = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) wake();
    });
    visibility.observe(root);
    resize();
    wake();
    /* The grain is texture, not the page: it is painted once the page is
       interactive, so its field never shares the hydration task. */
    const stopDefer = afterLoad(() => {
      if (!alive) return;
      grainReady = true;
      paintGrain();
    });

    const unwatch = watchTheme(() => {
      if (!alive) return;
      paintGrain();
      paintDust(settingsRef.current, 0);
    });

    return () => {
      alive = false;
      stopDefer();
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      unwatch();
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, [contrast, colored]);

  useEffect(() => {
    wakeRef.current?.();
  });

  return (
    <div
      ref={rootRef}
      className={`noise${fixed ? " noise--fixed" : ""}${className ? ` ${className}` : ""}`}
      style={{ zIndex, ...style }}
      aria-hidden="true"
    >
      <canvas
        ref={grainRef}
        className="noise__grain"
        style={{ opacity: settings.opacity, mixBlendMode: blend }}
      />
      <canvas ref={dustRef} className="noise__dust" />
      {scanlines > 0 && (
        <div
          ref={linesRef}
          className="noise__lines"
          style={{ opacity: clamp(scanlines, 0, 1), mixBlendMode: blend }}
        />
      )}
    </div>
  );
}
