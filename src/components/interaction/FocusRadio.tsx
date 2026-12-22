"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SlidersHorizontal } from "lucide-react";
import { create, type FocusMusic, type StationName } from "@/lib/focus-music";
import { setPrefs, usePrefs } from "./prefs";
import { setEnabled, unlock } from "./sound";
import "./RadioDock.css";

const STATIONS: StationName[] = ["warm", "blue", "keys", "drift", "night"];

const NAMES: Record<StationName, string> = {
  warm: "Warm",
  blue: "Blue",
  keys: "Keys",
  drift: "Drift",
  night: "Night",
};

const TICKS = Array.from({ length: 41 }, (_, i) => i);

/** The well insets the scale from the dial's edge, in JS here and in CSS there. */
const PAD = 8;
/** A knob has detents; 5% is one. */
const STEP = 5;
/** Vertical travel for a full sweep, in px — a step on the spacing scale. */
const THROW = 128;

const clampLevel = (v: number) => Math.min(100, Math.max(0, Math.round(v / STEP) * STEP));

/**
 * The focus radio, pinned to the bottom of every route as the site's one
 * player. Five generative stations on a dial, static between them.
 *
 * It shares the site's single mute: `prefs.sound` gates both this and the site's
 * cue engine, so the header toggle and this dial can never disagree. Tuning while
 * sound is off turns it on, because that is a deliberate request for audio.
 * Nothing touches Web Audio until the visitor presses play, tunes the dial or
 * picks a station: `create()` registers a gesture listener and makes no
 * context, and the engine itself refuses sound before a gesture. There is no
 * rAF loop at all, so an idle dock costs nothing.
 *
 * The music level is `prefs.music` — 35 by default, because a bed under a page
 * is not a track over it — and it is held apart from the interface-cue level
 * in the header, so turning the music down never turns the keyboard off.
 *
 * The ruling between the two controls: `prefs.sound` is the site's one mute and
 * silences everything; `prefs.music` is the radio's own trim inside it. The
 * knob therefore never arms or clears the mute — at a muted site it moves the
 * stored trim and nothing sounds, and the lamp stays dark. Only playing or
 * tuning the radio turns the sound on, which is the gesture that already did.
 */
export function FocusRadio() {
  const prefs = usePrefs();
  const engine = useRef<FocusMusic | null>(null);
  const dial = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const level = useRef(prefs.music);
  const grab = useRef<{ y: number; v: number; moved: boolean } | null>(null);
  const [pos, setPos] = useState(0);
  const [auto, setAuto] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [turning, setTurning] = useState(false);

  const soundOn = prefs.sound && !prefs.calm;

  level.current = prefs.music > 0 ? prefs.music : level.current;

  useEffect(() => {
    const music = create({ volume: level.current / 100 });
    engine.current = music;
    const off = music.onEnded(() => setPlaying(false));
    return () => {
      off();
      music.destroy();
      engine.current = null;
    };
  }, []);

  /* Stored prefs land after this component's first effect (the provider
     hydrates the listener after its children mount), so the level is re-applied
     here as soon as it is known. */
  useEffect(() => {
    engine.current?.setVolume(prefs.music / 100);
  }, [prefs.music]);

  /** One mute: turning the radio on turns the interface cues on with it. */
  const arm = useCallback(() => {
    if (prefs.calm || prefs.sound) return;
    setPrefs({ sound: true, decided: true });
    setEnabled(true);
    void unlock();
  }, [prefs.calm, prefs.sound]);

  /** The knob: a vertical drag with 5% detents, a tap to mute. */
  const setMusic = useCallback(
    (next: number) => {
      if (prefs.calm) return;
      const v = clampLevel(next);
      if (v === prefs.music) return;
      setPrefs({ music: v });
    },
    [prefs.calm, prefs.music]
  );

  const toggleMute = useCallback(() => {
    setMusic(prefs.music > 0 ? 0 : level.current);
  }, [prefs.music, setMusic]);

  const onKnobDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (prefs.calm) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      grab.current = { y: event.clientY, v: prefs.music, moved: false };
      setTurning(true);
    },
    [prefs.calm, prefs.music]
  );

  const onKnobMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const held = grab.current;
      if (!held || !event.buttons) return;
      const dy = held.y - event.clientY;
      if (Math.abs(dy) > 2) held.moved = true;
      if (held.moved) setMusic(held.v + (dy / THROW) * 100);
    },
    [setMusic]
  );

  const onKnobUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const held = grab.current;
      grab.current = null;
      setTurning(false);
      if (held && !held.moved && event.type === "pointerup") toggleMute();
    },
    [toggleMute]
  );

  const onKnobKey = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? STEP * 2 : STEP;
      if (event.key === "ArrowUp" || event.key === "ArrowRight") setMusic(prefs.music + step);
      else if (event.key === "ArrowDown" || event.key === "ArrowLeft") setMusic(prefs.music - step);
      else if (event.key === "Home") setMusic(0);
      else if (event.key === "End") setMusic(100);
      else if (event.key === "Enter" || event.key === " ") toggleMute();
      else return;
      event.preventDefault();
    },
    [prefs.music, setMusic, toggleMute]
  );

  useEffect(() => {
    if (soundOn) return;
    const music = engine.current;
    if (!music) return;
    music.setAuto(false);
    music.stop();
    setAuto(false);
    setPlaying(false);
  }, [soundOn]);

  const nearest = useCallback((p: number) => {
    const x = p * (STATIONS.length - 1);
    const i = Math.round(x);
    return Math.abs(x - i) < 0.15 ? i : -1;
  }, []);

  const tune = useCallback(
    (p: number) => {
      const next = Math.min(1, Math.max(0, p));
      setPos(next);
      if (prefs.calm) return;
      arm();
      const music = engine.current;
      if (!music) return;
      music.setAuto(false);
      setAuto(false);
      music.tune(next);
      setPlaying(music.playing);
    },
    [arm, prefs.calm]
  );

  const jump = useCallback(
    (i: number) => tune(i / (STATIONS.length - 1)),
    [tune]
  );

  const onPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const node = dial.current;
      if (!node) return;
      const box = node.getBoundingClientRect();
      const span = node.clientWidth - PAD * 2;
      if (span <= 0) return;
      tune((event.clientX - box.left - node.clientLeft - PAD) / span);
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

  const togglePlay = useCallback(() => {
    const music = engine.current;
    if (!music) return;
    if (music.playing) {
      music.setAuto(false);
      setAuto(false);
      music.stop();
      setPlaying(false);
      return;
    }
    /* A press on a muted radio is a request to hear it, so it brings the knob
       back to where the visitor left it rather than playing into silence. */
    if (prefs.music === 0) setMusic(level.current);
    const i = nearest(pos);
    const next =
      i >= 0 ? pos : Math.round(pos * (STATIONS.length - 1)) / (STATIONS.length - 1);
    tune(next);
  }, [nearest, pos, prefs.music, setMusic, tune]);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setExpanded(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const index = nearest(pos);
  const selected = index >= 0 ? STATIONS[index] : null;
  const name = selected ? NAMES[selected] : "Static";

  return (
    <aside
      className="radio-dock"
      aria-label="Focus radio"
      data-expanded={expanded ? "true" : "false"}
      data-playing={playing ? "true" : "false"}
      data-auto={auto ? "true" : undefined}
    >
      <div className="radio-dock__bar">
        <button
          type="button"
          className="radio-dock__play"
          onClick={togglePlay}
          disabled={prefs.calm}
          aria-label={playing ? "Pause radio" : selected ? `Play ${name}` : "Play radio"}
        >
          {playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>

        <div className="radio-dock__station">
          <span className="radio-dock__name text-small" aria-live="polite">
            {name}
          </span>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="radio-dock__toggle"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-controls="radio-dock-panel"
          aria-label={expanded ? "Hide radio dial" : "Show radio dial"}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
        </button>

        <div id="radio-dock-panel" className="radio-dock__panel">
          <div
            ref={dial}
            role="slider"
            tabIndex={0}
            aria-label="Tune the dial"
            aria-valuemin={0}
            aria-valuemax={1000}
            aria-valuenow={Math.round(pos * 1000)}
            aria-valuetext={name}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              onPointer(event);
            }}
            onPointerMove={(event) => {
              if (event.buttons) onPointer(event);
            }}
            onKeyDown={onKey}
            className="radio-dock__dial"
          >
            <div className="radio-dock__ticks" aria-hidden="true">
              {TICKS.map((i) => (
                <span
                  key={i}
                  className="radio-dock__tick"
                  data-major={i % 10 === 0 ? "true" : undefined}
                />
              ))}
            </div>
            <div
              className="radio-dock__cursor"
              aria-hidden="true"
              style={{ "--dock-pos": pos } as React.CSSProperties}
            />
          </div>

          <div className="radio-dock__stations">
            {STATIONS.map((id, i) => (
              <button
                key={id}
                type="button"
                onClick={() => jump(i)}
                aria-pressed={i === index}
                data-active={i === index ? "true" : undefined}
                className="radio-dock__station-btn text-caption tracking-wide uppercase"
              >
                {NAMES[id]}
              </button>
            ))}
          </div>

          <div className="radio-dock__knob-group">
            <span
              className="radio-dock__led"
              data-on={playing && prefs.music > 0 ? "true" : undefined}
              aria-hidden="true"
            />
            <div
              role="slider"
              tabIndex={0}
              aria-label="Music volume"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={prefs.music}
              aria-valuetext={prefs.music === 0 ? "Muted" : `${prefs.music}%`}
              aria-disabled={prefs.calm || undefined}
              data-turning={turning ? "true" : undefined}
              data-muted={prefs.music === 0 ? "true" : undefined}
              className="radio-dock__knob"
              title={prefs.music === 0 ? "Muted — tap to restore" : `Volume ${prefs.music}%`}
              onPointerDown={onKnobDown}
              onPointerMove={onKnobMove}
              onPointerUp={onKnobUp}
              onPointerCancel={onKnobUp}
              onKeyDown={onKnobKey}
              style={{ "--dock-level": prefs.music / 100 } as React.CSSProperties}
            >
              <span className="radio-dock__knob-mark" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
