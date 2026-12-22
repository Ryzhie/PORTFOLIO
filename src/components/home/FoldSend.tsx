"use client";

import { useEffect, useRef, useState } from "react";
import "./FoldSend.css";

export interface FoldSendProps {
  /** A real address to hand off to — `mailto:` with the subject already set. */
  href: string;
  label?: string;
  /** Shown after the hand-off, in case nothing opened. Plain text address. */
  fallback: string;
  subject?: string;
}

/**
 * The contact button, built as a link.
 *
 * There is no endpoint behind this site, so the honest thing is a `mailto:`
 * that hands the message to the reader's own client — a real anchor, so it
 * middle-clicks, copies, and works before hydration. Nothing here claims the
 * mail was sent, because nothing here can observe that: the button folds,
 * takes off, and the line underneath says what actually happened and repeats
 * the address as text for the case where no client answered.
 *
 * Ours rather than the library's: the original shipped a five-stage timer
 * machine, a path morph and a motion dependency to fold one glyph.
 */
export function FoldSend({ href, label = "Write to me", fallback }: FoldSendProps) {
  const [away, setAway] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const hand = () => {
    setAway(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAway(false), 1400);
  };

  return (
    <div className="fold-send" data-away={away ? "true" : "false"}>
      <a className="fold-send-button text-small" href={href} onClick={hand}>
        <span className="fold-send-glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path className="fold-send-wing" d="M3 11 21 3l-3.2 17-5.3-5.2-3 3.2v-5" />
            <path className="fold-send-crease" d="M9.5 15 21 3" />
          </svg>
        </span>
        <span className="fold-send-label">{label}</span>
      </a>

      <p className="fold-send-status text-caption" role="status">
        {away ? (
          <>
            Handed to your mail client. If nothing opened, write to{" "}
            <span className="fold-send-address">{fallback}</span>.
          </>
        ) : null}
      </p>
    </div>
  );
}
