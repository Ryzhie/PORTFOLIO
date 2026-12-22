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
 * The 15.876s Rubik's Cube personal best, as a stopwatch you can race.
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
    <div className="space-y-4 rule-all bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption text-ink-muted">
          Mini 3×3 timer, PB 15.876s
        </span>
        <span
          className={`h-2 w-2 ${running ? "bg-accent" : "bg-rule-strong"}`}
          aria-hidden="true"
        />
      </div>

      <p className="truncate text-caption text-ink-muted" title={SCRAMBLES[scrambleIdx]}>
        {SCRAMBLES[scrambleIdx]}
      </p>

      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="display text-heading text-ink tabular-nums">
          {seconds}
          <span className="text-small text-ink-muted">s</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className={`inline-flex items-center gap-2 rounded-card px-4 py-2 text-small transition-colors ${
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
            className="flex h-8 w-8 items-center justify-center rounded-card rule-all text-ink-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {beatPb && (
        <p className="text-caption text-accent">
          Under 15.876s. Now try a real cube.
        </p>
      )}
    </div>
  );
}
