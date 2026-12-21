"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Square } from "lucide-react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

const SCRAMBLES = [
  "R U R' U' F2 D R' U L2 B2 U' R2",
  "F R U' R' U' R U R' F' R U R'",
  "D2 L2 U F2 U' B2 R2 U R' B L' U",
  "U2 R2 F2 U' R2 D B2 L2 F' D R B",
];

/**
 * A small personal interactive nod to Rishi's 15.876s Rubik's Cube PB.
 */
export function CubeTimer() {
  const { playTick } = useExperienceSettings();
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [scrambleIdx, setScrambleIdx] = useState(0);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      setElapsedMs(performance.now() - startRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const toggle = () => {
    if (running) {
      playTick(420, 0.04);
      setRunning(false);
    } else {
      playTick(760, 0.03);
      startRef.current = performance.now();
      setElapsedMs(0);
      setRunning(true);
    }
  };

  const reset = () => {
    playTick(500, 0.025);
    setRunning(false);
    setElapsedMs(0);
    setScrambleIdx((i) => (i + 1) % SCRAMBLES.length);
  };

  const seconds = (elapsedMs / 1000).toFixed(3);
  const beatPb = !running && elapsedMs > 0 && elapsedMs < 15876;

  return (
    <div className="rule-all bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
          Mini 3×3 Timer · PB 15.876s
        </span>
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            running ? "bg-accent animate-pulse" : "bg-rule-strong"
          }`}
          aria-hidden="true"
        />
      </div>

      <p className="font-mono text-[11px] text-ink-muted truncate" title={SCRAMBLES[scrambleIdx]}>
        {SCRAMBLES[scrambleIdx]}
      </p>

      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="font-mono text-3xl tracking-tight text-ink tabular-nums">
          {seconds}
          <span className="ml-0.5 text-sm text-ink-muted">s</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggle}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
              running
                ? "bg-accent text-canvas"
                : "rule-all bg-surface-elevated text-ink hover:border-accent"
            }`}
          >
            {running ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {running ? "Stop" : "Start"}
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset timer and new scramble"
            className="flex h-8 w-8 items-center justify-center rule-all text-ink-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {beatPb && (
        <p className="font-mono text-[10px] text-accent">
          Under 15.876s — nice tap! (Now try a real cube.)
        </p>
      )}
    </div>
  );
}
