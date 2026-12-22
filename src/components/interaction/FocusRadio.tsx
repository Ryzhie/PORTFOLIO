"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { create, type FocusMusic, type StationName } from "@/lib/focus-music";
import { setPrefs, usePrefs } from "./prefs";
import { setEnabled, unlock } from "./sound";

const NAMES: Record<StationName, string> = {
  warm: "Warm",
  blue: "Blue",
  keys: "Keys",
  drift: "Drift",
  night: "Night",
};

const BEDS: Record<StationName, string> = {
  warm: "rain",
  blue: "fire",
  keys: "forest",
  drift: "wind",
  night: "rain",
};

const TICKS = Array.from({ length: 41 }, (_, i) => i);

/**
 * The focus radio. Five generative stations on one dial, static between them.
 *
 * It shares the site's single mute: `prefs.sound` gates both this and the site's
 * cue engine, so the header toggle and this dial can never disagree. Tuning while
 * sound is off turns it on, because that is a deliberate request for audio.
 * Nothing is created until the visitor tunes, and the engine refuses to make
 * sound before a gesture, so this cannot autoplay.
 */
export function FocusRadio({ className = "" }: { className?: string }) {
  const prefs = usePrefs();
  const engine = useRef<FocusMusic | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const dial = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState(0);
  const [station, setStation] = useState<StationName | null>(null);
  const [auto, setAuto] = useState(false);
  const [vol, setVol] = useState(0.7);
  const [playing, setPlaying] = useState(false);

  const soundOn = prefs.sound && !prefs.calm;
  const stations = engine.current?.stations ?? (["warm", "blue", "keys", "drift", "night"] as StationName[]);

  useEffect(() => {
    const music = create({ volume: 0.7 });
    engine.current = music;
    const off = music.onEnded(() => {
      setStation(null);
      setPlaying(false);
    });
    return () => {
      off();
      music.destroy();
      engine.current = null;
    };
  }, []);

  /** One mute: turning the radio on turns the interface cues on with it. */
  const arm = useCallback(() => {
    if (prefs.sound && !prefs.calm) return;
    setPrefs({ sound: true, decided: true });
    setEnabled(true);
    void unlock();
  }, [prefs.sound, prefs.calm]);

  useEffect(() => {
    if (soundOn) return;
    engine.current?.setAuto(false);
    engine.current?.stop();
    setAuto(false);
    setPlaying(false);
    setStation(null);
  }, [soundOn]);

  const nearest = useCallback(
    (p: number) => {
      const x = p * (stations.length - 1);
      const i = Math.round(x);
      return Math.abs(x - i) < 0.15 ? i : -1;
    },
    [stations.length]
  );

  const tune = useCallback(
    (p: number) => {
      arm();
      const next = Math.min(1, Math.max(0, p));
      setPos(next);
      const music = engine.current;
      if (!music) return;
      music.setAuto(false);
      setAuto(false);
      music.tune(next);
      setPlaying(music.playing);
      setStation(music.current);
    },
    [arm]
  );

  const jump = useCallback(
    (i: number) => tune(i / (stations.length - 1)),
    [stations.length, tune]
  );

  const onPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const box = dial.current?.getBoundingClientRect();
      if (!box) return;
      tune((event.clientX - box.left) / box.width);
    },
    [tune]
  );

  const onKey = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 0.1 : 0.02;
      if (event.key === "ArrowRight" || event.key === "ArrowUp") tune(pos + step);
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") tune(pos - step);
      else if (event.key === "Home") tune(0);
      else if (event.key === "End") tune(1);
      else return;
      event.preventDefault();
    },
    [pos, tune]
  );

  const scan = useCallback(() => {
    arm();
    const music = engine.current;
    if (!music) return;
    const on = !music.auto;
    if (on && !music.playing) jump(Math.max(0, nearest(pos)));
    music.setAuto(on, { dwell: 24 });
    setAuto(on);
    setPlaying(music.playing);
  }, [arm, jump, nearest, pos]);

  const stop = useCallback(() => {
    engine.current?.setAuto(false);
    engine.current?.stop();
    setAuto(false);
    setPlaying(false);
    setStation(null);
  }, []);

  useEffect(() => {
    let raf = 0;
    const bins = new Uint8Array(512);
    const draw = () => {
      raf = 0;
      const music = engine.current;
      if (music?.auto) {
        const want = music.position;
        setPos((p) => (Math.abs(want - p) > 0.002 ? want : p));
        setStation(music.current);
      }
      const el = canvas.current;
      const analyser = music?.analyser;
      if (!el || !analyser || !music?.playing) {
        if (el) el.getContext("2d")?.clearRect(0, 0, el.width, el.height);
        // A silent, untuned radio has nothing to draw. Scanning still moves the
        // dial, so only a stopped radio parks the loop.
        if (music?.auto) raf = requestAnimationFrame(draw);
        return;
      }
      const g = el.getContext("2d");
      if (!g) return;
      // Read through the canvas, not the root: the page's hue is inherited
      // from the route wrapper, and this is the element that sits inside it.
      const accent = getComputedStyle(el).getPropertyValue("--page-hue").trim();
      analyser.getByteFrequencyData(bins);
      g.clearRect(0, 0, el.width, el.height);
      const n = 96;
      const bw = el.width / n;
      for (let i = 0; i < n; i++) {
        const bin = Math.max(1, Math.round(Math.pow(80, i / n)));
        const v = Math.pow(bins[bin] / 255, 2);
        const bh = Math.max(1, v * el.height);
        g.fillStyle = accent;
        g.globalAlpha = 0.25 + v * 0.75;
        g.fillRect(i * bw, el.height - bh, Math.max(1, bw - 2), bh);
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [playing, auto]);

  const index = nearest(pos);

  return (
    <div className={`border border-rule bg-surface rounded-card ${className}`}>
      <div className="flex items-baseline justify-between gap-4 border-b border-rule px-4 py-2">
        <div className="font-mono text-heading text-ink">
          {(93 + pos * 20).toFixed(1)}
          <span className="ml-2 text-caption tracking-wide text-ink-muted">FM</span>
        </div>
        <div className="text-right text-caption text-ink-muted">
          <b className="block text-small font-medium text-ink">
            {index >= 0 ? NAMES[stations[index]] : "—"}
          </b>
          <span className="text-data">{index >= 0 ? BEDS[stations[index]] : "static"}</span>
        </div>
      </div>

      <div className="px-4">
        <div
          ref={dial}
          role="slider"
          tabIndex={0}
          aria-label="Tune the dial"
          aria-valuemin={0}
          aria-valuemax={1000}
          aria-valuenow={Math.round(pos * 1000)}
          aria-valuetext={index >= 0 ? NAMES[stations[index]] : "between stations"}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            onPointer(event);
          }}
          onPointerMove={(event) => {
            if (event.buttons) onPointer(event);
          }}
          onKeyDown={onKey}
          className="relative h-8 cursor-ew-resize touch-none border-b border-rule focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent"
        >
          <div className="pointer-events-none absolute inset-0 flex items-center justify-between">
            {TICKS.map((i) => (
              <span
                key={i}
                className={`block w-px ${i % 10 === 0 ? "h-4 bg-rule-strong" : "h-2 bg-rule"}`}
              />
            ))}
          </div>
          <div
            className="page-mark pointer-events-none absolute inset-y-0 w-px"
            style={{ left: `${pos * 100}%` }}
          />
        </div>
      </div>

      <div className="flex justify-between px-4 py-2">
        {stations.map((id, i) => (
          <button
            key={id}
            type="button"
            onClick={() => jump(i)}
            aria-pressed={i === index}
            className={`tap text-caption tracking-wide uppercase transition-colors ${
              i === index ? "page-ink" : "text-ink-muted hover:text-ink"
            }`}
          >
            {NAMES[id]}
          </button>
        ))}
      </div>

      {!soundOn && (
        <p className="px-4 pb-2 text-caption text-ink-muted">
          Sound is off. Tuning turns it on, and the header toggle turns it off again.
        </p>
      )}

      <canvas ref={canvas} width={1400} height={64} aria-hidden="true" className="block h-8 w-full" />

      <div className="flex flex-wrap items-center gap-4 border-t border-rule px-4 py-2">
        <button
          type="button"
          onClick={scan}
          aria-pressed={auto}
          className={`border border-rule rounded-card px-4 py-2 text-small transition-colors ${
            auto ? "page-edge page-ink" : "text-ink hover:bg-hover"
          }`}
        >
          Scan
        </button>
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <span className="text-caption text-ink-muted">Vol</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={vol}
            aria-label="Volume"
            onChange={(event) => {
              const v = Number(event.target.value);
              setVol(v);
              engine.current?.setVolume(v);
            }}
            className="page-accent h-8 min-w-0 flex-1 cursor-pointer"
          />
          <span className="min-w-8 text-right font-mono text-caption text-ink-muted">
            {Math.round(vol * 100)}
          </span>
        </label>
        <button
          type="button"
          onClick={stop}
          disabled={!playing}
          className="border border-rule rounded-card px-4 py-2 text-small text-ink transition-colors hover:bg-hover disabled:text-ink-muted"
        >
          Stop
        </button>
      </div>
    </div>
  );
}
