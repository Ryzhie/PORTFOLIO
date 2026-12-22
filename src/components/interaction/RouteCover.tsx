"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMedia, usePrefs } from "./prefs";
import { cue } from "./sound";

const CLOSE = 320;
const OPEN = 560;
const READY_FALLBACK = 7000;

type Phase = "idle" | "close" | "hold" | "open";

/**
 * The route cover: the boot field returning for a client-side navigation.
 *
 * A click on an internal link closes two canvas-coloured panels along the same
 * seam the boot parts on, with the accent hairline drawing across it. Only once
 * the cover is shut does the router push, so the destination paints underneath
 * it. The cover then holds — for as long as the route needs — until `RouteReady`
 * says the destination's above-fold content (fonts, hero paint, canvas first
 * frame) is actually there. A held cover is premium; a half-built page is not.
 *
 * The cover is one element (the hairline; the panels are its pseudos), takes no
 * pointer events, and is removed from the DOM the moment it has lifted. Reduced
 * motion and the calm preference skip it entirely and let the link navigate
 * natively — an instant swap, no cover animation.
 */
export function RouteCover() {
  const router = useRouter();
  const { calm } = usePrefs();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const enabled = useRef(false);
  enabled.current = !calm && !reduced;

  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
    window.dispatchEvent(new CustomEvent("ryzhe:cover-phase", { detail: { phase: next, t: performance.now() } }));
  }, []);

  const timers = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const lift = useCallback(() => {
    if (phaseRef.current !== "hold") return;
    clearTimers();
    go("open");
    later(() => go("idle"), OPEN + 40);
  }, [clearTimers, go, later]);

  const waitForReady = useCallback(() => {
    const onReady = () => {
      window.removeEventListener("ryzhe:route-ready", onReady);
      lift();
    };
    window.addEventListener("ryzhe:route-ready", onReady);
    // A route that never reports (a failed chunk, a canvas that never draws)
    // must still hand the page back; the cover is never a trap.
    later(() => {
      window.removeEventListener("ryzhe:route-ready", onReady);
      lift();
    }, READY_FALLBACK);
  }, [later, lift]);

  const start = useCallback(
    (href: string) => {
      if (phaseRef.current !== "idle") return;
      clearTimers();
      go("close");
      cue("forward");
      later(() => {
        router.push(href);
        go("hold");
        waitForReady();
      }, CLOSE);
    },
    [clearTimers, go, later, router, waitForReady],
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!enabled.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const node = event.target as Element | null;
      const anchor = node?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const target = href.split("?")[0].split("#")[0];
      if (target === window.location.pathname) return;
      // A second click while the cover is moving is ignored, not queued.
      event.preventDefault();
      if (phaseRef.current !== "idle") return;
      start(href);
    };

    const onPop = () => {
      if (!enabled.current || phaseRef.current !== "idle") return;
      clearTimers();
      // The browser has already moved; the panels are simply there, shut.
      go("hold");
      cue("back");
      waitForReady();
    };

    // Keyboard shortcuts navigate through the same cover as a click.
    const onNavigate = (event: Event) => {
      const href = (event as CustomEvent<string>).detail;
      if (!href) return;
      if (!enabled.current) {
        router.push(href);
        return;
      }
      start(href);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("ryzhe:navigate", onNavigate);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("ryzhe:navigate", onNavigate);
      clearTimers();
    };
  }, [clearTimers, go, router, start, waitForReady]);

  if (phase === "idle") return null;

  return <div className="route-cover" data-phase={phase} aria-hidden="true" />;
}
