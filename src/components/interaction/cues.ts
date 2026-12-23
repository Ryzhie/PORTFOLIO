"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CueName } from "./sound";
import { cue, setEnabled, unlock } from "./sound";

export interface ToastInput {
  title: string;
  description?: string;
  duration?: number;
}

export interface InteractionApi {
  sound: boolean;
  calm: boolean;
  play: (name: CueName) => void;
  toast: (input: ToastInput) => void;
  copy: (text: string, label?: string) => Promise<boolean>;
}

export interface LiveToast extends ToastInput {
  id: number;
}

const CONTROL = "a, button, [role='button'], [role='slider'], summary, input, select, textarea, label";

export async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * The whole layer's only event source: one listener set, semantic cues only,
 * and no hover listener — sound answers an action the visitor took, never a
 * place the pointer rested (see the engine header in ./sound).
 */
export function useInteractionCues({
  pushToast,
}: {
  pushToast: (input: ToastInput) => void;
}) {
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const node = event.target as Element | null;
      if (!node || typeof node.closest !== "function") return;
      const control = node.closest(CONTROL);
      if (!control) return;
      if (control.closest("[data-silent]")) return;
      const named = control.getAttribute("data-cue");
      cue(named === "success" || named === "error" ? named : "press");
    };

    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
    };
  }, []);

  const copy = useCallback(
    async (text: string, label?: string) => {
      const ok = await writeClipboard(text);
      if (ok) {
        cue("copy");
        pushToast({ title: "Copied", description: label ?? text });
      } else {
        cue("error");
        pushToast({ title: "Could not copy", description: "Select the text and copy it by hand." });
      }
      return ok;
    },
    [pushToast]
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const node = event.target as Element | null;
      if (!node || typeof node.closest !== "function") return;
      const target = node.closest("[data-copy]");
      if (!target) return;
      const text = target.getAttribute("data-copy");
      if (!text) return;
      void copy(text, target.getAttribute("data-copy-label") ?? undefined);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [copy]);

  return { copy };
}

/**
 * The page's first gesture does two things, and they cannot share an event.
 *
 * The engine starts on `pointerdown`, synchronously: iOS grants an AudioContext
 * a start only from inside a trusted event, so the tap that lands is the only
 * chance there is — deferring it even one render meant the first tap was always
 * silent. The recorded choice lands on `pointerup`, still inside the same
 * gesture: the press is answered first, and the re-render the preference write
 * triggers follows the press instead of racing it.
 */
export function useFirstGesture(onFirst: () => void, onPress?: () => void) {
  const fired = useRef(false);
  useEffect(() => {
    const press = () => {
      if (fired.current) return;
      onPress?.();
    };
    const fire = () => {
      if (fired.current) return;
      fired.current = true;
      onFirst();
    };
    // The cue is answered on `pointerdown`, inside the gesture that made it.
    // The recorded choice lands on `pointerup` — still the same gesture — so
    // the re-render the write triggers follows the press rather than moving
    // the page under the pointer before the click dispatches.
    document.addEventListener("pointerdown", press, { capture: true, passive: true });
    document.addEventListener("touchstart", press, { capture: true, passive: true });
    document.addEventListener("pointerup", fire, { capture: true, once: true });
    document.addEventListener("keydown", fire, { capture: true, once: true });
    return () => {
      document.removeEventListener("pointerdown", press, { capture: true });
      document.removeEventListener("touchstart", press, { capture: true });
      document.removeEventListener("pointerup", fire, { capture: true });
      document.removeEventListener("keydown", fire, { capture: true });
    };
  }, [onFirst, onPress]);
}

export function useSoundBridge(soundOn: boolean, calm: boolean) {
  useEffect(() => {
    setEnabled(soundOn && !calm);
    if (soundOn && !calm) void unlock();
  }, [soundOn, calm]);
}

export function useToasts() {
  const [live, setLive] = useState<LiveToast[]>([]);
  const next = useRef(0);

  const dismiss = useCallback((id: number) => {
    setLive((current) => current.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((input: ToastInput) => {
    next.current += 1;
    setLive((current) => [...current.slice(-1), { ...input, id: next.current }]);
  }, []);

  return { live, push, dismiss };
}
