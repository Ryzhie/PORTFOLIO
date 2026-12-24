"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CueName } from "./sound";
import { hydratePrefs, setPrefs, useMedia, usePrefs } from "./prefs";
import { cue, setEnabled, unlock } from "./sound";
import { useInteractionCues, useFirstGesture, useSoundBridge, useToasts, type InteractionApi, type ToastInput } from "./cues";
import { PageTurn } from "./PageTurn";
import { ToastHost } from "./ToastHost";
import { ClickSpark } from "../bits/ClickSpark";
import { AudioDebug } from "./AudioDebug";
import { installPressGuard } from "./pressGuard";
import "./interaction.css";

const InteractionContext = createContext<InteractionApi | null>(null);

/**
 * The single mount point for the interaction layer. Sound is silent until the
 * visitor's first deliberate interaction; `calm` (or the system's
 * prefers-reduced-motion) switches every effect off and stops the listeners.
 */
export function InteractionProvider({ children }: { children: React.ReactNode }) {
  const prefs = usePrefs();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const calm = prefs.calm || reduced;
  const [armed, setArmed] = useState(false);
  const { live, push, dismiss } = useToasts();

  /* The gesture handlers are registered once and must read the visitor's
     current choice, not the one React had when they were attached. */
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const calmRef = useRef(calm);
  calmRef.current = calm;

  useEffect(() => {
    hydratePrefs();
  }, []);

  useSoundBridge(prefs.sound && armed, calm);

  /* Sound starts on the press itself. A returning visitor whose choice was
     remembered used to spend a tap re-arming the engine, and on a phone —
     where every gesture is a tap on a link — that is the tap a cue would have
     answered. Someone who has muted stays muted. */
  const armAudio = useCallback(() => {
    if (calmRef.current) return;
    const now = prefsRef.current;
    if (now.decided && !now.sound) return;
    setEnabled(true);
    unlock();
  }, []);

  useFirstGesture(
    useCallback(() => {
      if (!prefsRef.current.decided) setPrefs({ decided: true, sound: true });
      setArmed(true);
    }, []),
    armAudio
  );

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.interaction = calm ? "off" : "on";
    return () => {
      delete root.dataset.interaction;
    };
  }, [calm]);

  useEffect(() => installPressGuard(), []);

  const copy = useInteractionCues({ pushToast: push }).copy;

  const toast = useCallback((input: ToastInput) => push(input), [push]);

  const api = useMemo<InteractionApi>(
    () => ({
      sound: prefs.sound && !calm,
      calm,
      play: (name: CueName) => cue(name),
      toast,
      copy,
    }),
    [prefs.sound, calm, toast, copy]
  );

  return (
    <InteractionContext.Provider value={api}>
      {children}
      <PageTurn />
      <ClickSpark />
      <ToastHost toasts={live} onDismiss={dismiss} />
      <AudioDebug />
    </InteractionContext.Provider>
  );
}

export function useInteraction(): InteractionApi {
  const ctx = useContext(InteractionContext);
  if (!ctx) throw new Error("useInteraction must be used inside InteractionProvider");
  return ctx;
}

export { setEnabled, unlock };
