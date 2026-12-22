"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The one scripted thing on the card.
 *
 * A link at a networking event is usually one to hand over in a message, so
 * the URL itself is the affordance: the button copies it and says so. It is a
 * glyph rather than a labelled key, because the card's one loud control is
 * saving the contact — this sits beside it, quiet. The confirmation is a
 * change on the glyph itself (a tick in the page hue) plus a spoken status,
 * since there is no label text left to swap.
 *
 * The Clipboard API needs a secure context and permission, so the legacy path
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
      data-state={state}
      className="links-copy"
      aria-label="Copy link"
    >
      {state === "copied" ? (
        <svg
          className="links-copy__glyph"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path className="links-copy__check" pathLength={1} d="M5 12.5 10 17.5 19 7" />
        </svg>
      ) : (
        <svg
          className="links-copy__glyph"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
        </svg>
      )}
      <span className="links-copy__status" role="status">
        {state === "copied" ? "Link copied" : state === "failed" ? "Copy failed" : ""}
      </span>
    </button>
  );
}
