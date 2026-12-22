"use client";

import { useEffect, type RefObject } from "react";
import { useMedia, usePrefs } from "@/components/interaction/prefs";
import { join, leave } from "./beat";

/**
 * Keeps a drawing on the shared beat only while it is on screen and the
 * visitor has not asked for stillness. Coarse pointers, reduced motion and the
 * interaction switch all leave it as a still drawing — the object stays, its
 * motion does not.
 */
export function useBeat(
  target: RefObject<SVGSVGElement | null>,
  pass: () => (() => void) | undefined
) {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const coarse = useMedia("(pointer: coarse)");
  const calm = usePrefs().calm;
  const still = reduced || coarse || calm;

  useEffect(() => {
    const el = target.current;
    if (!el || still) return;

    let stop: (() => void) | undefined;
    const player = () => {
      stop?.();
      stop = pass();
    };

    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          join(player);
        } else {
          leave(player);
          stop?.();
          stop = undefined;
        }
      },
      { rootMargin: "140px" }
    );
    watch.observe(el);

    return () => {
      watch.disconnect();
      leave(player);
      stop?.();
    };
  }, [target, still, pass]);
}
