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

/** The whole layer's only event source: one listener set, semantic cues only. */
export function useInteractionCues({
  soundOn,
  calm,
  pushToast,
}: {
  soundOn: boolean;
  calm: boolean;
  pushToast: (input: ToastInput) => void;
}) {
  const on = soundOn && !calm;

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

    const onOver = (event: PointerEvent) => {
      if (!on || event.pointerType !== "mouse") return;
      const node = event.target as Element | null;
      if (!node || typeof node.closest !== "function") return;
      if (!node.closest("header nav a, header a[href], header button")) return;
      const control = node.closest("[data-cue]");
      cue(control?.getAttribute("data-cue") === "select" ? "select" : "hover");
    };

    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    document.addEventListener("pointerover", onOver, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("pointerover", onOver, { capture: true });
    };
  }, [on]);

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
 * a start only from inside a trusted event, and a phone emits no hover, so the
 * tap that lands is the only chance there is — deferring it even one render
 * meant the first tap was always silent. The prefs change that mounts the
 * header's sound control still happens on `pointerup`, for the reason below.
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
    // On pointerup, not pointerdown: the first gesture mounts the sound control
    // in the header, which reflows the bar. Firing on pointerdown moved the nav
    // out from under the pointer before the click was dispatched, so the first
    // click on a header link landed on the nav and went nowhere. pointerup is
    // still inside the gesture, so the audio unlock still counts.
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
