"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMedia, usePrefs } from "@/components/interaction/prefs";
import "./mai.css";

/** Reading stillness: how long a visitor who has not moved is left in peace
 *  before the pulse rests. The clock-constraints review proposes 45–90 s and
 *  calls the number Rishi's to pick — 45 s is the quiet end, so the pulse
 *  never reads as dead while someone is still reading. One constant to
 *  change when he does. */
const STILL_MS = 45_000;

/** The cycle floor: acceleration may quicken the pulse, never below this.
 *  Enforced here as well as documented, so a bad dial cannot break the
 *  guardrail. */
const FLOOR_MS = 900;
const BASE_CYCLE_MS = 2400;

/**
 * The one epoch, captured at the clock's first client render — on the
 * document timeline, not the wall clock: every animation in the site
 * advances on the timeline, and under main-thread jank the timeline falls
 * behind `performance.now()`, so an epoch (or an anchor) taken from the wall
 * clock bakes that gap in and surfaces drift against each other. Beat-
 * reading surfaces (the loader's burst, the seam's press) read the phase
 * through `maiPhase`, not the wall clock.
 */
let epoch: number | null = null;

/** The site's one time source: the document timeline the animations run on. */
function timelineNow(): number {
  const time = document.timeline?.currentTime;
  return typeof time === "number" ? time : performance.now();
}

export function maiPhase(cycleMs: number): number {
  if (epoch === null) return 0;
  const cycle = Math.max(FLOOR_MS, cycleMs);
  return ((timelineNow() - epoch) % cycle) / cycle;
}

/** `--mai-cycle` is the tempo's one control; read it from where it is set. */
function cycleMs(root: HTMLElement): number {
  const raw = getComputedStyle(root).getPropertyValue("--mai-cycle").trim();
  const match = /^([\d.]+)(ms|s)?$/.exec(raw);
  if (!match) return BASE_CYCLE_MS;
  const value = parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1);
  return Math.max(FLOOR_MS, value);
}

/* ── the tempo's inputs ────────────────────────────────────────────────────
   One holder, one source, retuned on state changes only (never per frame).
   The first input is the base 2400 ms. The second is the dock's music: while
   a station with a beat plays, the breath takes a two-beat period so it sits
   on the music instead of fighting it, and releasing hands the tempo back.
   The 900 ms floor is clamped HERE so no caller can break the guardrail. */
type Tempo = { cycleMs: number; source: string };
let tempo: Tempo = { cycleMs: BASE_CYCLE_MS, source: "base" };

function writeTempo(root: HTMLElement, next: Tempo) {
  tempo = { cycleMs: Math.round(next.cycleMs), source: next.source };
  root.style.setProperty("--mai-cycle", `${tempo.cycleMs}ms`);
}

export function maiRetune(cycle: number, source: string): void {
  const next = { cycleMs: Math.max(FLOOR_MS, cycle), source };
  if (epoch === null) {
    tempo = next;
    return;
  }
  const root = document.documentElement;
  writeTempo(root, next);
  reanchor(root, next.cycleMs);
  /* A retune is a new tempo, so a clock-driven surface is re-driven with it
     (its duration was baked at creation). */
  redriveFlagged(root, next.cycleMs);
}

/** The music driver: the dock reports the station it is playing and its own
 *  beat (PIECE_TEMPO in focus-music); a two-beat breath rides it. `null`
 *  releases the driver back to the base cycle. Verification standard, for
 *  when the sound batch lands: sampled audio-envelope peaks against the
 *  animation's peak frames, within one frame. */
export function maiMusicTempo(bpm: number | null, label: string): void {
  if (!bpm || bpm <= 0) {
    if (tempo.source.startsWith("music")) maiRetune(BASE_CYCLE_MS, "base");
    return;
  }
  maiRetune((2 * 60_000) / bpm, `music:${label}`);
}

/**
 * Re-anchor the site's phase to this instant: one negative delay on `<html>`,
 * which every pulse surface reads as its `animation-delay`. Writing it while
 * animations are running shifts them all by the same amount, so sync across
 * surfaces survives; the one-frame re-anchor is invisible at this amplitude.
 * Element-level overrides (mid-route mounts the observer caught) are cleared,
 * so the whole site reads the one variable again.
 */
function reanchor(root: HTMLElement, cycle: number) {
  if (epoch === null) return;
  const phase = `-${Math.round((((timelineNow() - epoch) % cycle) + cycle) % cycle)}ms`;
  root.style.setProperty("--mai-phase", phase);
  for (const el of document.querySelectorAll<HTMLElement>("[data-mai-pulse]")) {
    if (el.style.getPropertyValue("--mai-phase") !== "") {
      el.style.removeProperty("--mai-phase");
    }
  }
}

/** Put one element back on the clock. Used when an element mounts mid-route:
 *  its animation does not exist yet, so the negative delay is written on the
 *  element and read at the animation's creation. */
function phaseFor(cycle: number, now: number): string {
  if (epoch === null) return "0ms";
  return `-${Math.round((((now - epoch) % cycle) + cycle) % cycle)}ms`;
}

/** Is this element's animation on the shared phase right now? Real progress
 *  is (currentTime − delay) mod cycle; a running animation agrees when that
 *  lands within a frame of the shared phase. A pending or replaced object
 *  does not. */
function inPhase(el: Element, cycle: number, now: number): boolean {
  if (epoch === null) return true;
  const target = (((timelineNow() - epoch) % cycle) + cycle) % cycle;
  const animations = el.getAnimations({ subtree: true });
  if (animations.length === 0) return true; /* nothing to correct yet */
  return animations.every((animation) => {
    const delay = Number(animation.effect?.getTiming().delay ?? 0);
    const current = Number(animation.currentTime ?? 0);
    const phase = ((((current - delay) % cycle) + cycle) % cycle);
    const drift = Math.abs(phase - target);
    return Math.min(drift, cycle - drift) <= 48;
  });
}

/* ── the clock-driven surfaces ─────────────────────────────────────────────
   A surface that came back from a hidden retained page cannot be trusted to
   the stylesheet's animation timing: the engine re-anchors it on its own and
   no delay predicts when. For those — and only those — the clock takes the
   surface over: the stylesheet breath is suppressed (`data-mai-resync`) and
   an equivalent Web Animations API animation is created with an exact
   negative delay, which starts deterministically. The clock then pauses,
   cancels and re-drives these itself on the state transitions, since the
   stylesheet's pause and still rules cannot reach a JS-owned animation. */
const driven = new WeakMap<HTMLElement, Animation[]>();

function driveElement(el: HTMLElement, cycle: number) {
  if (epoch === null) return;
  const pulse = el.getAttribute("data-mai-pulse") ?? "";
  const pseudo = pulse === "seam" ? "::after" : undefined;
  const cs = getComputedStyle(el, pseudo ?? undefined);
  const minRaw = parseFloat(cs.getPropertyValue("--mai-min"));
  const maxRaw = parseFloat(cs.getPropertyValue("--mai-max"));
  const min = Number.isNaN(minRaw) ? 0 : minRaw;
  const max = Number.isNaN(maxRaw) ? 1 : maxRaw;
  const target = (((timelineNow() - epoch) % cycle) + cycle) % cycle;
  const keyframes =
    pulse === "dock"
      ? [
          { transform: `scaleY(${min})` },
          { transform: `scaleY(${max})` },
          { transform: `scaleY(${min})` },
        ]
      : [
          { opacity: String(min) },
          { opacity: String(max) },
          { opacity: String(min) },
        ];
  for (const animation of el.getAnimations({ subtree: true })) animation.cancel();
  el.setAttribute("data-mai-resync", "");
  const animation = el.animate(keyframes, {
    duration: cycle,
    delay: -target,
    iterations: Infinity,
    easing: "ease-in-out",
    ...(pseudo ? { pseudoElement: pseudo as "::after" } : {}),
  });
  /* Pin the start to a known timeline instant and re-derive the delay from
     that same instant: el.animate() starts at the next frame's timestamp,
     and under jank that gap was a visible slice of the cycle. With both
     pinned, the phase is exact by construction. */
  const started = document.timeline.currentTime as number;
  const pinned = (((started - epoch) % cycle) + cycle) % cycle;
  animation.effect?.updateTiming({ delay: -pinned });
  animation.startTime = started;
  driven.set(el, [animation]);
}

function quiesceDriven(mode: "pause" | "cancel") {
  for (const el of document.querySelectorAll<HTMLElement>("[data-mai-resync]")) {
    for (const animation of driven.get(el) ?? []) {
      try {
        if (mode === "pause") animation.pause();
        else animation.cancel();
      } catch {
        /* a cancelled animation staying cancelled is fine */
      }
    }
    if (mode === "cancel") driven.delete(el);
  }
}

function redriveFlagged(root: HTMLElement, cycle: number) {
  for (const el of document.querySelectorAll<HTMLElement>("[data-mai-resync]")) {
    driveElement(el, cycle);
  }
}

/**
 * The site's one tempo, in the mount layer. Renders nothing.
 *
 * A surface joins the pulse by carrying `data-mai-pulse` and nothing else —
 * no hook, no listener, no timer of its own. This component owns the state
 * on `<html>`: `on` (the breath runs), `paused` (tab hidden or the visitor
 * reading still for a while — frozen, zero running animations) and `still`
 * (reduced motion, system or the site's own calm switch — no animation at
 * all, the line present and static).
 *
 * Events only, never a loop: one MutationObserver catches surfaces that
 * mount after the clock (the loader, a portalled line) and re-anchors just
 * them before their first painted frame; visibility and input listeners
 * drive the pauses; preference changes re-resolve the state. With JavaScript
 * off nothing animates: every pulse rule is gated on `data-mai="on"`, so a
 * no-JS visit holds a static line — the idle rule holds before hydration and
 * without scripts.
 *
 * The effect body is what lands inside InteractionProvider once the fence on
 * the mount wrapper lifts (clock-constraints.md §1); this component is the
 * prototype's vehicle, not the final home.
 */
export function MaiClock() {
  const prefs = usePrefs();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const pathname = usePathname();
  const still = useRef(false);
  const hidden = useRef(false);
  const timer = useRef(0);

  const apply = useCallback(() => {
    const root = document.documentElement;
    if (epoch === null) epoch = timelineNow();
    const calm = reduced || prefs.calm;
    const paused = !calm && (hidden.current || still.current);
    const next = calm ? "still" : paused ? "paused" : "on";
    if (root.dataset.mai !== next) {
      root.dataset.mai = next;
      if (next === "on") {
        /* A retune that landed before the clock mounted (music already
           playing) is written now, with the re-anchor in the same pass. */
        if (tempo.source !== "base") writeTempo(root, tempo);
        reanchor(root, cycleMs(root));
        redriveFlagged(root, cycleMs(root));
      } else if (next === "paused") {
        quiesceDriven("pause");
      } else {
        quiesceDriven("cancel");
      }
    }
  }, [reduced, prefs.calm]);

  /* Layout effect: the state and the phase land before the browser paints,
     so the first frame a visitor sees already carries the clock's decision.
     A route change re-anchors the phase even when the state did not move:
     this Next keeps the outgoing page mounted hidden (React Activity), and
     a page returning from that hidden state restarts its animations at
     display time — they must read the shared phase, not a stale one. The
     one-frame re-anchor is invisible at this amplitude, and it keeps every
     surface on one anchor rather than one per mount. */
  useLayoutEffect(() => {
    apply();
    const root = document.documentElement;
    if (root.dataset.mai === "on") reanchor(root, cycleMs(root));
  }, [apply, pathname]);

  useEffect(() => {
    const root = document.documentElement;

    /* One observer for the whole app, catching pulse surfaces that mount
       after the clock. Event-driven, so an idle page pays nothing. */
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== 1) continue;
          const el = node as Element;
          if (
            el.hasAttribute?.("data-mai-pulse") ||
            el.querySelector?.("[data-mai-pulse]")
          ) {
            const cycle = cycleMs(root);
            const now = performance.now();
            const targets: HTMLElement[] = [el as HTMLElement, ...el.querySelectorAll<HTMLElement>("[data-mai-pulse]")];
            for (const pulse of targets) {
              if (pulse.style.getPropertyValue("--mai-phase") === "") {
                pulse.style.setProperty("--mai-phase", phaseFor(cycle, now));
              }
            }
            watch(targets);
            return;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    /* One visibility observer for the whole app: a pulse surface that comes
       back into view after being hidden — a route returning from Next's
       hidden retention, a scroll-in line — is checked against the shared
       phase; only one that is actually off the beat is taken over, and the
       takeover is exact by construction (Web Animations, negative delay).
       A running, in-phase animation (a line scrolled out and back) is left
       alone: no jump, no work. */
    const visibility = new IntersectionObserver((entries) => {
      if (root.dataset.mai !== "on") return;
      const cycle = cycleMs(root);
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        if (inPhase(el, cycle, performance.now())) continue;
        driveElement(el, cycle);
      }
    });
    const watched = new WeakSet<Element>();
    const watch = (els: Element[]) => {
      for (const el of els) {
        if (!watched.has(el)) {
          watched.add(el);
          visibility.observe(el);
        }
      }
    };
    watch([...document.querySelectorAll("[data-mai-pulse]")]);

    const onVisibility = () => {
      hidden.current = document.hidden;
      apply();
    };
    const onActivity = () => {
      still.current = false;
      apply();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        still.current = true;
        apply();
      }, STILL_MS);
    };
    const idle = () => {
      still.current = true;
      apply();
    };

    const activity = ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "focusin"];
    for (const name of activity) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    timer.current = window.setTimeout(idle, STILL_MS);

    return () => {
      observer.disconnect();
      visibility.disconnect();
      for (const name of activity) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(timer.current);
    };
  }, [apply]);

  return null;
}
