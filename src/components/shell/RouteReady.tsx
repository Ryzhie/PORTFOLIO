"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const MAX_WAIT = 6000;

/**
 * Reports when a client-side route's above-fold content is actually ready:
 * the fonts have resolved, the hero has painted (two frames after commit), and
 * every element that declared `data-route-ready` — the mesh field, the desk's
 * three.js canvas — has drawn its first frame (or failed open with
 * `data-off="1"`). `RouteCover` holds the cover until this fires, so the
 * destination is never revealed while it is still assembling.
 *
 * The wait is capped generously: a slow route is allowed to take its time
 * under the cover, while a canvas that never draws still cannot trap the
 * visitor behind it.
 */
export function RouteReady() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }

    let cancelled = false;
    let timer = 0;
    let observer: MutationObserver | null = null;
    const started = performance.now();

    const finish = (reason: string) => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(timer);
      observer?.disconnect();
      window.dispatchEvent(
        new CustomEvent("ryzhe:route-ready", {
          detail: { path: pathname, ms: Math.round(performance.now() - started), reason },
        }),
      );
    };

    const fonts = document.fonts?.ready ?? Promise.resolve();
    const painted = new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
    const canvases = new Promise<void>((resolve) => {
      const pending = () =>
        Array.from(document.querySelectorAll<HTMLElement>("[data-route-ready]")).filter(
          (el) => el.dataset.ready !== "1" && el.dataset.off !== "1",
        );
      const check = () => {
        if (pending().length === 0) {
          observer?.disconnect();
          resolve();
        }
      };
      observer = new MutationObserver(check);
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-ready", "data-off"],
      });
      check();
    });

    Promise.all([fonts, painted, canvases]).then(() => finish("ready"));
    timer = window.setTimeout(() => finish("timeout"), MAX_WAIT);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
