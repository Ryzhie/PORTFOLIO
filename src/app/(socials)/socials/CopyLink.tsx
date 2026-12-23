"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The one scripted thing on the card.
 *
 * A link at a networking event is usually one to hand over in a message, so
 * the URL itself is the affordance: the button copies it and says so. It sits
 * under the card's one loud control as the quiet, labelled sibling — same key
 * material, a copy glyph and its own words, "Copy profile link", so a visitor
 * meets a control rather than a puzzle.
 *
 * The confirmation is visible: the label itself swaps to "Link copied" beside
 * a tick drawn in the page hue, and a polite status region announces it for
 * assistive tech. The region renders empty from the first paint and only ever
 * changes its text, so the announcement is reliable. Nothing depends on the
 * tick animation — under reduced motion it does not run, and the words carry
 * the information on their own.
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
    /* select() moves focus onto the field, so a keyboard visitor's place is
       remembered here and given back the moment the field is gone — without
       this, a browser that refuses the Clipboard API strands the reader. */
    const was = document.activeElement;
    document.body.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    field.remove();
    if (was instanceof HTMLElement && document.activeElement !== was) {
      was.focus({ preventScroll: true });
    }
    settle(copied ? "copied" : "failed");
  };

  return (
    <>
      <button type="button" onClick={copy} data-pressable="" data-state={state} className="links-copy">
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
        <span className="links-copy__label text-small">
          {state === "copied" ? "Link copied" : state === "failed" ? "Copy failed" : "Copy profile link"}
        </span>
      </button>
      {/* The polite announcement sits outside the button, so the control's
          name stays its visible label and the state is spoken once. */}
      <span className="links-copy__status" role="status">
        {state === "copied" ? "Link copied" : state === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}
