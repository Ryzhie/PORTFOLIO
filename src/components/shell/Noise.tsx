"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { readTokens, watchTheme } from "@/lib/tokens";
import "./Noise.css";

/**
 * Noise — ReactBits (registry: Noise-JS-CSS), the library's own markup and
 * paint path, with three changes and no more.
 *
 * 1. `fps: 0` means no frame loop at all. The registry still schedules one
 *    frame from `wake()` and repositions the tile inside it; here a still
 *    grain has nothing to schedule, so idle is zero rAF frames rather than one
 *    wasted frame per mount.
 * 2. The dust and scratch tones are read from `--text-ink` and
 *    `--bg-elevated` instead of two hard-coded warm greys, so the specks are
 *    ink on paper and faint lift on near-black, and follow a theme change
 *    (canvas cannot resolve `var(--…)`, so `readTokens` resolves them).
 *    0.3 / 0.7 in favour of the faint tone, which is what the printed register
 *    wants: a few grains that catch light, more that only deepen.
 * 3. No dust canvas is allocated when there is nothing to draw on it. The
 *    registry sizes a full-viewport canvas on every mount regardless; with the
 *    dust and the scratches both at 0 that is five megabytes of transparent
 *    bitmap per page, so the element is parked at one pixel until a speck is
 *    asked for.
 * 4. The tile's mean is the page colour, not mid-grey. The registry paints
 *    around 0.5, which is right for a grain laid over a photograph and wrong
 *    over a near-black canvas: every speck composites as a lift, and the page
 *    turns to charcoal. Centring the distribution on `--bg-canvas` keeps the
 *    page's own value while leaving the spread intact, so the grain both
 *    darkens and lightens around it, and the theme change re-paints the tile.
 * 5. The tint Rishi asked for is a wash on the root: `--text-muted` at a few
 *    percent, which lifts near-black and deepens paper by the same amount in
 *    each theme's own direction without introducing a colour. It is set by the
 *    shell, not here.
 *
 * `scratches` and `flicker` need the loop: at `fps: 0` the scratch list is only
 * aged inside a tick, so there are no scratches to draw. That is the library's
 * behaviour, not a regression here — a still scratch is a hair.
 */

const TILE = 256;
const TAU = Math.PI * 2;
const BLENDS = ["normal", "overlay", "soft-light", "multiply", "screen", "difference"] as const;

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

const paintTile = (contrast: number, colored: boolean, centre: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(TILE, TILE);
  const data = image.data;
  const random = generator(1013904223);
  const range = 0.5 + contrast * 1.1;
  const sample = () => clamp(centre + (random() + random() - 1) * range, 0, 1) * 255;
  for (let i = 0; i < data.length; i += 4) {
    const value = sample();
    data[i] = value;
    data[i + 1] = colored ? sample() : value;
    data[i + 2] = colored ? sample() : value;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
};

/** The tile's mean, in the same 0–1 space `paintTile` samples in. */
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
  /** Multiplier on the 256px tile. */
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
  const grainRef = useRef<HTMLDivElement | null>(null);
  const dustRef = useRef<HTMLCanvasElement | null>(null);
  const linesRef = useRef<HTMLDivElement | null>(null);
  const urlRef = useRef("");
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
    const grain = grainRef.current;
    if (!grain) return undefined;
    let alive = true;
    // `toBlob` is asynchronous, so a repaint can land after the one that
    // replaced it — a theme toggle could leave the grain on the old page
    // colour. Only the newest request is allowed to publish its tile.
    let generation = 0;

    const paintGrain = () => {
      const mine = ++generation;
      const [canvasColour] = readTokens(["--bg-canvas"]);
      const tile = paintTile(clamp(contrast, 0, 1), colored, hexMean(canvasColour));
      tile?.toBlob((blob) => {
        if (!alive || mine !== generation || !blob) return;
        const previous = urlRef.current;
        urlRef.current = URL.createObjectURL(blob);
        grain.style.backgroundImage = `url("${urlRef.current}")`;
        if (previous) URL.revokeObjectURL(previous);
      });
    };

    paintGrain();
    const unwatch = watchTheme(paintGrain);

    return () => {
      alive = false;
      unwatch();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    };
  }, [contrast, colored]);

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
        const span = TILE * s.size;
        grain.style.backgroundPosition = `${(Math.random() * span).toFixed(1)}px ${(Math.random() * span).toFixed(1)}px`;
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

    const unwatch = watchTheme(() => {
      if (alive) paintDust(settingsRef.current, 0);
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      unwatch();
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, []);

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
      <div
        ref={grainRef}
        className="noise__grain"
        style={{
          opacity: settings.opacity,
          mixBlendMode: blend,
          backgroundSize: `${TILE * settings.size}px ${TILE * settings.size}px`,
        }}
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
