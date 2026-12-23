"use client";

import { useSyncExternalStore } from "react";

export type Prefs = {
  /** Sound on. Silent until the visitor's first deliberate interaction. */
  sound: boolean;
  /**
   * Marks that a choice about sound exists — made by this visit's first
   * gesture or remembered from a previous one — so a returning visitor who
   * muted is left muted instead of being re-armed by the next gesture.
   */
  decided: boolean;
  /**
   * The focus radio's level, 0–100. The cue bus has no level: it is fixed and
   * quiet (see GAIN in ./sound), and the only control over it is the dock
   * panel's Sounds switch. The music trim must never touch the cues, and vice
   * versa.
   */
  music: number;
  /** Hard kill switch: no sound, no sparks, no page turn, no press response. */
  calm: boolean;
  /** Single-key shortcuts (t for theme; h a e g j s p for pages). WCAG 2.1.4 wants a way off. */
  keys: boolean;
};

/** The radio opens at 35: a bed under a page, not a track over it. */
export const DEFAULT_MUSIC = 35;

export const DEFAULT_PREFS: Prefs = {
  sound: false,
  decided: false,
  music: DEFAULT_MUSIC,
  calm: false,
  keys: true,
};

const KEY = "ryzhe:interaction";

let prefs: Prefs = DEFAULT_PREFS;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // storage blocked: the choice holds for this page view only
  }
}

/** Runs after paint, so a stored choice never gates the first render. */
export function hydratePrefs() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Prefs>;
      prefs = {
        sound: typeof parsed.sound === "boolean" ? parsed.sound : DEFAULT_PREFS.sound,
        decided: parsed.decided === true,
        music:
          typeof parsed.music === "number" && parsed.music >= 0 && parsed.music <= 100
            ? parsed.music
            : DEFAULT_PREFS.music,
        calm: parsed.calm === true,
        keys: parsed.keys !== false,
      };
    }
  } catch {
    // corrupt or blocked storage: stay on the defaults
  }
  emit();
}

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  if (typeof window !== "undefined") persist();
  emit();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => prefs;
const serverSnapshot = () => DEFAULT_PREFS;

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

/** A media query as reactive state. Server and first client render read `false`. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", listener);
      return () => mql.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}
