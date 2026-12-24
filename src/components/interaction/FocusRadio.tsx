"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { create, type FocusMusic, type StationName } from "@/lib/focus-music";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { setPrefs, useMedia, usePrefs } from "./prefs";
import { setDuck, setEnabled, unlock, cue } from "./sound";
import { SquishSwitch } from "./SquishSwitch";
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

type PanelState = "closed" | "open" | "closing";

/**
 * The focus radio, collapsed to a small dock on the floor of every route.
 *
 * At rest it is a mini-player the width of its two keys: transport, the
 * station it is holding, and one affordance that opens the panel. The panel —
 * the tuner, the five stations, the volume and the interface preferences
 * (theme, motion, sound, keyboard shortcuts) — mounts only while it is open
 * and closes back to the pill, so the dock earns presence only when it is
 * asked for. On a phone the pill folds into one 44px icon in the bottom-right
 * thumb zone; the panel is the same one, full width above it.
 *
 * It shares the site's single mute: `prefs.sound` gates both this and the
 * site's cue engine, so the panel's Sounds switch and this player can never
 * disagree. Tuning while sound is off turns it on, because that is a
 * deliberate request for audio. Nothing touches Web Audio until the visitor
 * presses play, tunes the dial or picks a station: `create()` registers a
 * gesture listener and makes no context, and the engine itself refuses sound
 * before a gesture. There is no rAF loop at all, so an idle dock costs
 * nothing.
 *
 * The music level is `prefs.music` — 35 by default, because a bed under a page
 * is not a track over it — and it is held apart from the interface-cue level,
 * which is fixed and quiet. The ruling between the two controls:
 * `prefs.sound` is the site's one mute and silences everything; `prefs.music`
 * is the radio's own trim inside it. The knob therefore never arms or clears
 * the mute — at a muted site it moves the stored trim and nothing sounds, and
 * the lamp stays dark. Only playing or tuning the radio turns the sound on,
 * which is the gesture that already did.
 *
 * The panel is a non-modal popover with a focus trap: it takes focus on open,
 * Tab cycles inside it, Escape and a pointer outside close it, and focus
 * returns to the trigger. A route change closes it without moving focus —
 * the navigation itself already did.
 */
export function FocusRadio() {
  const prefs = usePrefs();
  const { theme, setTheme } = useExperienceSettings();
  const pathname = usePathname();
  const engine = useRef<FocusMusic | null>(null);
  const root = useRef<HTMLElement | null>(null);
  const dial = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const level = useRef(prefs.music);
  const grab = useRef<{ y: number; v: number; moved: boolean } | null>(null);
  const restore = useRef(false);
  const reduce = useRef(false);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dock, setDock] = useState<PanelState>("closed");
  const [turning, setTurning] = useState(false);

  const soundOn = prefs.sound && !prefs.calm;
  const reduced = useMedia("(prefers-reduced-motion: reduce)");

  level.current = prefs.music > 0 ? prefs.music : level.current;

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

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

  /* While the radio plays, the interface cues dip under it; when it stops
     they come back. The duck lives on the cue bus, never on the music. */
  useEffect(() => {
    setDuck(playing);
  }, [playing]);

  /* The panel belongs to the page it was opened on. */
  useEffect(() => {
    setDock("closed");
  }, [pathname]);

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

  /* ── the panel ────────────────────────────────────────────────────────── */

  const openPanel = useCallback(() => {
    cue("open");
    setDock("open");
  }, []);

  /** Escape asks for focus back; a pointer outside does not. */
  const closePanel = useCallback(() => {
    cue("close");
    setDock((state) => {
      if (state !== "open") return state;
      if (reduce.current) {
        if (restore.current) trigger.current?.focus();
        restore.current = false;
        return "closed";
      }
      return "closing";
    });
  }, []);

  /* On open, focus lands on the panel itself, so the screen reader announces
     what opened and Tab walks the controls from the top. */
  useEffect(() => {
    if (dock !== "open") return;
    panel.current?.focus({ preventScroll: true });
  }, [dock]);

  /* The exit is one short fade so the panel does not snap shut; under reduced
     motion it is shorter still. */
  useEffect(() => {
    if (dock !== "closing") return;
    const node = panel.current;
    node?.animate(
      reduce.current
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 8px" }],
      { duration: reduce.current ? 80 : 130, easing: "ease-in", fill: "forwards" }
    );
    const timer = window.setTimeout(() => {
      setDock("closed");
      if (restore.current) {
        trigger.current?.focus();
        restore.current = false;
      }
    }, reduce.current ? 80 : 130);
    return () => window.clearTimeout(timer);
  }, [dock]);

  useEffect(() => {
    if (dock !== "open") return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      restore.current = true;
      closePanel();
    };
    const onPointerDown = (event: PointerEvent) => {
      const host = root.current;
      const target = event.target;
      if (!host || !(target instanceof Node) || host.contains(target)) return;
      closePanel();
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [dock, closePanel]);

  /** The panel holds Tab: it cycles inside and never falls through to the page. */
  const trapTab = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const host = panel.current;
    if (!host) return;
    const rows = Array.from(
      host.querySelectorAll<HTMLElement>(
        "button:not([disabled]), [role='slider'], [href], input, select, [tabindex]:not([tabindex='-1'])"
      )
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!rows.length) return;
    const first = rows[0];
    const last = rows[rows.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === host)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === host)) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  const index = nearest(pos);
  const selected = index >= 0 ? STATIONS[index] : null;
  const name = selected ? NAMES[selected] : "Static";
  const lampOn = playing && prefs.music > 0;

  /* /socials is the card: what an NFC tap opens in about eight seconds. It
     mounts no dock and no chrome at all — that is a route-level fact, so the
     component itself stands down rather than hiding behind a stylesheet.
     /links is the card's old address, kept standing down for the redirects
     and anything still pointing at it. */
  if (pathname === "/socials" || pathname === "/links") return null;

  const playAria = playing
    ? "Pause radio"
    : selected
      ? `Play ${name}`
      : "Play radio";

  return (
    <aside
      ref={root}
      className="radio-dock"
      aria-label="Focus radio"
      data-playing={playing ? "true" : "false"}
    >
      <div className="radio-dock__pill">
        <button
          type="button"
          className="radio-dock__play"
          onClick={togglePlay}
          disabled={prefs.calm}
          aria-label={playAria}
        >
          {playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>

        {/* A status readout, not a control: what the dock is holding. The
            tuner's own valuetext announces changes to a screen reader. */}
        <span className="radio-dock__name text-small">{name}</span>

        <button
          ref={trigger}
          type="button"
          className="radio-dock__open"
          data-silent=""
          onClick={() => {
            if (dock === "open") {
              restore.current = false;
              closePanel();
            } else {
              openPanel();
            }
          }}
          aria-expanded={dock === "open"}
          aria-controls="radio-dock-panel"
          aria-label={dock === "open" ? "Close music player" : "Open music player"}
        >
          {/* Three unequal bars: the music glyph, animating only while the radio
              is actually playing. An upward caret here read as "back to top" on
              a control that opens a player, so the icon now says what it plays
              and whether it is playing. */}
          <span
            className="radio-dock__bars"
            data-playing={lampOn ? "true" : undefined}
            aria-hidden="true"
          >
            <span className="radio-dock__bar" />
            <span className="radio-dock__bar" />
            <span className="radio-dock__bar" />
          </span>
          <span
            className="radio-dock__dot"
            aria-hidden="true"
            data-on={lampOn ? "true" : undefined}
          />
        </button>
      </div>

      {dock !== "closed" && (
        <div
          ref={panel}
          id="radio-dock-panel"
          role="dialog"
          aria-label="Focus radio"
          tabIndex={-1}
          className="radio-dock__panel"
          onKeyDown={trapTab}
        >
          <div className="radio-dock__transport">
            <button
              type="button"
              className="radio-dock__play"
              onClick={togglePlay}
              disabled={prefs.calm}
              aria-label={playAria}
            >
              {playing ? (
                <Pause size={16} aria-hidden="true" />
              ) : (
                <Play size={16} aria-hidden="true" />
              )}
            </button>
            <span className="radio-dock__transport-name text-small">{name}</span>
            <span
              className="radio-dock__led"
              data-on={lampOn ? "true" : undefined}
              aria-hidden="true"
            />
          </div>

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

          <div className="radio-dock__level">
            <span className="text-caption text-ink-muted">Volume</span>
            <span
              className="radio-dock__led"
              data-on={lampOn ? "true" : undefined}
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

          {/* The site's preferences live here, and only here: the dock is the
              one control cluster, so the footer keeps its links and its record
              and nothing else. */}
          <div className="radio-dock__prefs">
            <div className="radio-dock__row">
              <span className="text-caption text-ink-muted">Theme</span>
              <SquishSwitch
                checked={theme === "paper"}
                onChange={(paper) => setTheme(paper ? "paper" : "dark")}
                label="Paper theme"
              />
            </div>
            <div className="radio-dock__row">
              <span className="text-caption text-ink-muted">
                {reduced ? "Motion (set by your system)" : "Motion"}
              </span>
              <SquishSwitch
                checked={!prefs.calm && !reduced}
                disabled={reduced}
                onChange={(next) => {
                  setPrefs({ calm: !next });
                  /* Motion coming back on un-mutes the engine here, inside
                     the gesture, so the switch's own cue is heard; motion
                     going off lets its cue finish before the bridge suspends. */
                  if (next && prefs.sound) {
                    setEnabled(true);
                    void unlock();
                  }
                }}
                label={reduced ? "Motion reduced by your system setting" : "Interface motion"}
              />
            </div>
            <div className="radio-dock__row">
              <span className="text-caption text-ink-muted">Sounds</span>
              <SquishSwitch
                checked={prefs.sound}
                onChange={(next) => {
                  setPrefs({ sound: next, decided: true });
                  /* The switch's own toggle cue must hear the new state:
                     arming here, inside the gesture, is what makes turning
                     sound on answer itself. */
                  if (next) {
                    setEnabled(true);
                    void unlock();
                  }
                }}
                label="Interface sound"
              />
            </div>
            <div className="radio-dock__row">
              <span className="text-caption text-ink-muted">Keyboard shortcuts</span>
              <SquishSwitch
                checked={prefs.keys}
                onChange={(next) => setPrefs({ keys: next })}
                label="Keyboard shortcuts"
              />
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
