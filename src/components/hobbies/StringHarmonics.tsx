"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { readTokens, watchTheme } from "@/lib/tokens";
import "./string.css";

const MODES = 8;
const ROW = 26; // SVG units per harmonic row
const FUNDAMENTAL = 82.41; // Hz, a low E string
const SLOW = 0.015; // display speed, so an 82 Hz wave can be watched
const RING = 2.4; // seconds of ringing before the string is left at rest
const SAMPLES = 220;

const STRING_LEFT = 3;
const STRING_RIGHT = 317;

/**
 * Modal weights of a string plucked at `position` of its length. The amplitude
 * of harmonic n goes as sin(n·pi·p)/n², which is the whole point of the figure:
 * pluck at the middle and every even harmonic has a node there and vanishes.
 */
function weights(position: number): number[] {
  return Array.from({ length: MODES }, (_, index) => {
    const n = index + 1;
    return Math.sin(Math.PI * n * position) / (n * n);
  });
}

function sample(a: number[], x: number, elapsed: number): number {
  let total = 0;
  for (let index = 0; index < a.length; index += 1) {
    const n = index + 1;
    const phase = 2 * Math.PI * FUNDAMENTAL * SLOW * n * elapsed;
    const decay = Math.exp(-elapsed / (1.6 / n));
    total += a[index] * Math.sin(Math.PI * n * x) * Math.cos(phase) * decay;
  }
  return total;
}

function peakOf(a: number[]): number {
  let peak = 0;
  for (let index = 0; index <= SAMPLES; index += 1) {
    peak = Math.max(peak, Math.abs(sample(a, index / SAMPLES, 0)));
  }
  return peak || 1;
}

/** Draws the string at `elapsed` seconds into a pluck: one canvas, one law. */
function paintString(
  canvas: HTMLCanvasElement,
  modes: number[],
  peak: number,
  elapsed: number,
  position: number
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  const [inline, baseline, ideal] = readTokens(
    ["--page-hue", "--border-rule", "--border-strong"],
    "transparent",
    canvas
  );
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);

  const mid = height / 2;
  const amplitude = height * 0.34;
  const pluck = position;

  context.strokeStyle = baseline;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, mid);
  context.lineTo(width, mid);
  context.stroke();

  // The shape the string was pulled into, behind the ring of eight modes.
  context.strokeStyle = ideal;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, mid);
  context.lineTo(pluck * width, mid - amplitude);
  context.lineTo(width, mid);
  context.stroke();

  context.strokeStyle = inline;
  context.lineWidth = 1.75;
  context.beginPath();
  for (let index = 0; index <= SAMPLES; index += 1) {
    const x = index / SAMPLES;
    const y = mid - (sample(modes, x, elapsed) / peak) * amplitude;
    if (index === 0) context.moveTo(x * width, y);
    else context.lineTo(x * width, y);
  }
  context.stroke();
}

const FRETS = Array.from({ length: 12 }, (_, index) => index + 1);
const fretX = (fret: number) =>
  STRING_LEFT + (1 - Math.pow(2, -fret / 12)) * (STRING_RIGHT - STRING_LEFT);

export function StringHarmonics() {
  const [position, setPosition] = useState(0.5);
  const [interactive, setInteractive] = useState(false);
  const [reduced, setReduced] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pluckedRef = useRef(0);
  const frameRef = useRef(0);

  const a = useMemo(() => weights(position), [position]);
  const peak = useMemo(() => peakOf(a), [a]);
  const strongest = useMemo(() => Math.max(...a.map((value) => Math.abs(value))), [a]);
  const nodes = a.filter((_, index) => Math.abs(Math.sin(Math.PI * (index + 1) * position)) < 1e-6).length;
  const alive = MODES - nodes;

  const stateRef = useRef({ a, peak, position, elapsed: 0 });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setInteractive(fine.matches);
    setReduced(motion.matches);
    const onFine = () => setInteractive(fine.matches);
    const onMotion = () => setReduced(motion.matches);
    fine.addEventListener("change", onFine);
    motion.addEventListener("change", onMotion);
    return () => {
      fine.removeEventListener("change", onFine);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const redraw = () =>
      paintString(
        canvas,
        stateRef.current.a,
        stateRef.current.peak,
        stateRef.current.elapsed,
        stateRef.current.position
      );

    redraw();
    const unwatch = watchTheme(redraw);
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(frameRef.current);
      unwatch();
      observer.disconnect();
    };
  }, []);

  const pluck = (next: number) => {
    const modes = weights(next);
    const peakValue = peakOf(modes);
    stateRef.current = { a: modes, peak: peakValue, position: next, elapsed: 0 };
    pluckedRef.current = performance.now();
    cancelAnimationFrame(frameRef.current);

    const canvas = canvasRef.current;
    if (!canvas) return;
    paintString(canvas, modes, peakValue, 0, next);

    if (reduced) return;

    const tick = () => {
      const elapsed = (performance.now() - pluckedRef.current) / 1000;
      const shown = Math.min(elapsed, RING * 0.55);
      stateRef.current.elapsed = shown;
      paintString(canvas, modes, peakValue, shown, next);
      if (elapsed < RING) frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  stateRef.current.position = position;
  stateRef.current.a = a;
  stateRef.current.peak = peak;
  const markerX = STRING_LEFT + position * (STRING_RIGHT - STRING_LEFT);

  return (
    <div>
      <div className="relative">
        <svg
          viewBox="0 0 320 56"
          role="img"
          aria-label={`A guitar fretboard drawn flat with twelve frets and one string, plucked ${Math.round(
            position * 100
          )} per cent of the way along.`}
          className="block w-full"
        >
          <line
            x1={STRING_LEFT}
            y1="28"
            x2={STRING_RIGHT}
            y2="28"
            className="stroke-ink"
            strokeWidth="0.75"
          />
          <rect x="0" y="14" width="3" height="28" className="fill-rule-strong" />
          <rect x={STRING_RIGHT} y="16" width="3" height="24" className="fill-rule-strong" />
          {FRETS.map((fret) => (
            <g key={fret}>
              <line
                x1={fretX(fret)}
                y1="15"
                x2={fretX(fret)}
                y2="41"
                className="stroke-rule"
                strokeWidth="0.75"
              />
              {[3, 5, 7, 12].includes(fret) ? (
                <text
                  x={fretX(fret)}
                  y="52"
                  textAnchor="middle"
                  className="fill-ink-muted font-mono text-caption"
                >
                  {fret}
                </text>
              ) : null}
            </g>
          ))}
          <line
            x1={markerX}
            y1="8"
            x2={markerX}
            y2="48"
            className="page-stroke"
            strokeWidth="1.5"
          />
        </svg>

        {interactive ? (
          <input
            type="range"
            min={5}
            max={95}
            step={1}
            value={Math.round(position * 100)}
            aria-label="Pluck point along the string"
            aria-valuetext={`${Math.round(position * 100)} per cent of the way along the string`}
            onChange={(event) => {
              const next = Number(event.target.value) / 100;
              setPosition(next);
              pluck(next);
            }}
            className="string-pluck"
          />
        ) : null}
      </div>

      <canvas ref={canvasRef} aria-hidden="true" className="mt-4 block h-32 w-full" />

      <svg viewBox={`0 0 ${320} ${MODES * ROW}`} aria-hidden="true" className="mt-8 block w-full">
        {a.map((value, index) => {
          const n = index + 1;
          const suppressed = Math.abs(Math.sin(Math.PI * n * position)) < 1e-6;
          const height = Math.sqrt(Math.abs(value) / strongest);
          const points: string[] = [];
          for (let step = 0; step <= 48; step += 1) {
            const x = step / 48;
            const y = 13 - Math.sin(Math.PI * n * x) * (value < 0 ? -1 : 1) * height * 10;
            points.push(`${(20 + x * 270).toFixed(2)},${y.toFixed(2)}`);
          }
          return (
            <g key={n} transform={`translate(0 ${index * ROW})`}>
              <line x1="20" y1="13" x2="290" y2="13" className="stroke-rule" strokeWidth="0.75" />
              <polyline
                points={points.join(" ")}
                fill="none"
                strokeWidth="1.25"
                className={suppressed ? "stroke-rule-strong" : "page-stroke"}
                strokeDasharray={suppressed ? "2 2" : undefined}
              />
              <text x="0" y="17" className="fill-ink-muted font-mono text-caption">
                {n}
              </text>
              <text
                x="320"
                y="17"
                textAnchor="end"
                className="fill-ink-muted font-mono text-caption"
              >
                {(Math.abs(value) / strongest).toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>

      <p className="mt-4 text-caption text-ink-muted">
        {alive} of eight harmonics are excited here. A dashed row is a node: the
        pluck point sits at a still point of that harmonic, so it never sounds.
        The faint line on the string is the shape it was pulled into.
      </p>
    </div>
  );
}
