import { type ReactNode, useCallback, useEffect, useRef } from "react";
import { cn } from "../cn";
import type { ScreenRect } from "../types";

interface BoxProps {
  title: string;
  /** Where on screen the artefact was, so the box can grow out of it. */
  from: ScreenRect;
  /** Night is the RYOKU desktop, which keeps its own dark ground in both themes. */
  night?: boolean;
  /** Called as soon as it starts closing. */
  onClosing: () => void;
  onClosed: () => void;
  /** Set to true by the parent to close it, for example from inside the terminal. */
  closing?: boolean;
  children: ReactNode;
}

/** The panel an artefact opens into. A native dialog, so focus and Escape behave. */
export function Box({ title, from, night = false, onClosing, onClosed, closing = false, children }: BoxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);

  const animate = useCallback(
    (direction: "in" | "out") => {
      const el = dialog.current!;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const box = el.getBoundingClientRect();
      const inset = [
        Math.max(0, from.y - box.top),
        Math.max(0, box.right - from.x - from.width),
        Math.max(0, box.bottom - from.y - from.height),
        Math.max(0, from.x - box.left),
      ].map((v) => `${v.toFixed(1)}px`);
      const radius = getComputedStyle(el).borderRadius;
      const shut = still
        ? { opacity: 0 }
        : { opacity: 0, clipPath: `inset(${inset.join(" ")} round ${radius})` };
      const wide = still ? { opacity: 1 } : { opacity: 1, clipPath: `inset(0px 0px 0px 0px round ${radius})` };
      const nearly = still ? { opacity: 1 } : { opacity: 1, offset: 0.22 };
      return el.animate(direction === "in" ? [shut, nearly, wide] : [wide, { ...nearly, offset: 0.7 }, shut], {
        duration: still ? 160 : direction === "in" ? 640 : 380,
        easing: direction === "in" ? "cubic-bezier(0.2, 0.8, 0.2, 1)" : "cubic-bezier(0.5, 0, 0.6, 1)",
        fill: "both",
      });
    },
    [from],
  );

  const close = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    onClosing();
    dialog.current!.classList.add("closing");
    const exit = animate("out");
    exit.onfinish = () => {
      dialog.current?.close();
      onClosed();
    };
  }, [animate, onClosed, onClosing]);

  useEffect(() => {
    const el = dialog.current!;
    const root = document.documentElement;
    const gutter = window.innerWidth - root.clientWidth;
    const before = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = "hidden";
    if (gutter) root.style.paddingRight = `${gutter}px`;
    if (!el.open) el.showModal();
    content.current?.focus({ preventScroll: true });
    // Once open, drop the clip so nothing is trimmed when the window is resized.
    const entry = animate("in");
    entry.onfinish = () => entry.cancel();
    return () => {
      root.style.overflow = before.overflow;
      root.style.paddingRight = before.paddingRight;
    };
    // Runs once: the box only ever opens from the place it was given.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (closing) close();
  }, [closing, close]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        // Only the backdrop reports the dialog itself as the target.
        if (e.target === e.currentTarget) close();
      }}
      className={cn(
        "desk-dialog fixed inset-0 m-auto h-svh max-h-none w-screen max-w-none overflow-hidden rounded-none border-0 p-0 text-ink sm:inset-4 sm:h-auto sm:w-auto sm:rounded-card",
        night ? "bg-canvas" : "bg-surface",
      )}
    >
      <div ref={content} tabIndex={-1} className="absolute inset-0 overscroll-contain outline-none">
        {children}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <h2 className={cn("text-title font-medium sm:text-heading", night && "sr-only")}>{title}</h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="pointer-events-auto ml-auto grid size-8 cursor-pointer place-items-center rounded-card border border-rule-strong bg-surface-elevated text-ink transition-colors duration-200 hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
