"use client";

import { useEffect } from "react";

/**
 * Desktop page zoom off, matching the viewport lock on touch.
 *
 * Two inputs reach the browser's page zoom: a ctrl-modified wheel (which is
 * also what a trackpad pinch sends, in Chrome, Edge and Safari) and
 * Ctrl/Cmd with `+`, `-` or `0`. Both are cancelled here, at document level.
 *
 * Plain wheel is untouched, so scrolling keeps its own physics. The keydown
 * handler only matches the three zoom keys with a ctrl/meta modifier and no
 * alt, so the site's bare-letter shortcuts and every other combination are
 * left alone, and a text field keeps working because none of the three keys
 * edits text.
 *
 * This is deterrence, not protection: the browser menu's zoom controls and
 * OS-level magnification cannot be reached from a page. No toast, no console
 * message.
 */
const ZOOM_KEYS = new Set(["+", "=", "-", "_", "0"]);

export function NoPageZoom() {
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (!ZOOM_KEYS.has(event.key)) return;
      event.preventDefault();
    };
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
