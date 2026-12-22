"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CueName } from "./sound";
import { hydratePrefs, setPrefs, useMedia, usePrefs } from "./prefs";
import { cue, setEnabled, unlock } from "./sound";
import { useInteractionCues, useFirstGesture, useSoundBridge, useToasts, type InteractionApi, type ToastInput } from "./cues";
import { PageTurn } from "./PageTurn";
import { ToastHost } from "./ToastHost";
import { ClickSpark } from "../bits/ClickSpark";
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

  useEffect(() => {
    hydratePrefs();
  }, []);

  useSoundBridge(prefs.sound && armed, calm);

  useFirstGesture(
    useCallback(() => {
      setPrefs({ decided: true, sound: true });
      setEnabled(true);
      void unlock();
      setArmed(true);
    }, [])
  );

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.interaction = calm ? "off" : "on";
    return () => {
      delete root.dataset.interaction;
    };
  }, [calm]);

  const copy = useInteractionCues({ soundOn: prefs.sound, calm, pushToast: push }).copy;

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
    </InteractionContext.Provider>
  );
}

export function useInteraction(): InteractionApi {
  const ctx = useContext(InteractionContext);
  if (!ctx) throw new Error("useInteraction must be used inside InteractionProvider");
  return ctx;
}

export { setEnabled, unlock };
