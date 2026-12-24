"use client";

import { useEffect } from "react";

/**
 * The page's two authored motions, in one observer and no frame loop.
 *
 * The mark wipes once, on enter, and never on exit: a section boundary is news
 * the first time you reach it and a fact afterwards. The heading's opacity
 * follows the rule over 420ms with no travel, so one event has one motion
 * instead of a rule wiping under a heading that also fades up.
 *
 * Fail-open: with JavaScript off nothing is armed, so every rule is drawn and
 * every heading is at full opacity. A mark already on screen at mount is drawn
 * immediately rather than armed — arming it would blank a rule the visitor can
 * already see.
 */
export function ThreadMotion() {
  useEffect(() => {
    const marks = Array.from(
      document.querySelectorAll<HTMLElement>("[data-thread-mark]")
    );
    if (marks.length === 0) return;

    const drawAll = () => {
      for (const mark of marks) mark.dataset.drawn = "true";
    };

    /* Fail open, twice: reduced motion draws every mark, and a browser without
       an observer draws every mark rather than leaving a heading at zero
       opacity. The armed state is only ever set below the fold, so a visitor
       who never scrolls never meets a blank section. */
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      drawAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.drawn = "true";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );

    try {
      for (const mark of marks) {
        const rect = mark.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          mark.dataset.drawn = "true";
          continue;
        }
        mark.dataset.armed = "true";
        observer.observe(mark);
      }
    } catch {
      drawAll();
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
