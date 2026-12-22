"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The one scripted thing on the card.
 *
 * A link at a networking event is usually one to hand over in a message, so
 * the URL itself is the affordance: the button copies it and says so. The
 * Clipboard API needs a secure context and permission, so the legacy path
 * writes through a hidden field and reports honestly if that fails too.
 */
export function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const reset = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(reset.current), []);

  const settle = (next: "copied" | "failed") => {
    setState(next);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setState("idle"), 2400);
  };

  const copy = async () => {
    /* Acknowledge on the same frame the link is pressed: the clipboard write is
       an await, and a visitor reading the label should not wait on a permission
       decision to see the button answer. The honest failure case still corrects
       the label to "Copy failed". */
    settle("copied");
    try {
      await navigator.clipboard.writeText(url);
      return;
    } catch {
      /* Clipboard permission, an insecure origin, or an old browser. */
    }
    const field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    field.remove();
    settle(copied ? "copied" : "failed");
  };

  return (
    <button
      type="button"
      onClick={copy}
      data-pressable=""
      className="links-key text-small"
      aria-live="polite"
    >
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy link"}
    </button>
  );
}
