"use client";

import { useEffect } from "react";

/**
 * One delegated listener on `document`, not a handler per element, that
 * suppresses the browser's context menu so right-click does not offer
 * "Inspect", "View source" or "Save image".
 *
 * Deterrence, not protection: devtools still open from the browser menu or a
 * keyboard shortcut, view-source still loads, and the network tab still shows
 * every request. There is deliberately no toast, console warning or
 * obfuscation pretending otherwise.
 *
 * Text editors keep the menu. A right-click inside an input, textarea, select
 * or contenteditable island is how spelling suggestions and paste are
 * reached there, and that listener must not cost a visitor the editor.
 *
 * Keyboard shortcuts and text selection are untouched: this listens for
 * `contextmenu` only, and nothing here writes `user-select: none` on body
 * text. The long-press equivalent is handled in `globals.css`
 * (`-webkit-touch-callout` and `-webkit-user-drag`).
 */
const EDITABLE =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

export function NoContextMenu() {
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(EDITABLE)) return;
      event.preventDefault();
    };
    document.addEventListener("contextmenu", onContextMenu);
    return () => document.removeEventListener("contextmenu", onContextMenu);
  }, []);

  return null;
}
