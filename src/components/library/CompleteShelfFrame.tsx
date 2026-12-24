"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import {
  applyPageCustomization,
  postPageCustomization,
  type LandingPageCustomization,
} from "./shelfTypography";

/* Vendored from ThreeUI's LandingPageFrame (registered bundle
   `complete-shelf-landing-page.json`, SHA-256 61de2cc5… — byte-exact against
   the brief's pin; recorded in the PR body). The public API stands as written:
   every prop name, both sandbox strings and the applyBackgroundPresentation
   export are the source's own. What the port adds is the lifecycle an embedded
   section owes the page: the frame mounts its document lazily on first
   approach, suspends the scene whenever the plate leaves the viewport or the
   tab hides, and disposes the one WebGL context when the route unmounts. The
   frame's own inline catalogue backdrop is re-pointed at --bg-canvas — the
   source hard-codes a near-black hex literal there, and the token gate
   refuses literals in src. */

export type LandingPageFrameProps = {
  /**
   * CSS selector for the authored visual layer when a complete page is reused
   * as a scene-only Background. The document stays untouched on disk; its UI
   * is suppressed only inside this catalog frame.
   */
  backgroundCanvasSelector?: string;
  /** Extra authored atmosphere layers (scrims, veils, vignettes) to retain. */
  backgroundVisualSelector?: string;
  className?: string;
  /** Loaded directly when the packaged document is byte-exact. */
  sourceUrl: string;
  /** Set only for derived variants; the frame renders this instead of fetching sourceUrl. */
  srcDoc?: string;
  style?: CSSProperties;
  title: string;
  /**
   * Typography and colour overrides, appended to the loaded document's own
   * head. The packaged file is never rewritten, so it stays byte-exact.
   */
  customization?: LandingPageCustomization;
  /**
   * Runs against the live frame on every load and whenever the callback's own
   * identity changes, which is how a page that exposes a scene API of its own
   * receives slider values. Memoize it on the values it reads.
   */
  applyScene?: (frame: HTMLIFrameElement) => void;
};

export type LandingPageProps = Omit<
  LandingPageFrameProps,
  "sourceUrl" | "title" | "customization" | "backgroundCanvasSelector" | "backgroundVisualSelector"
>;

const URL_FRAME_SANDBOX = "allow-downloads allow-forms allow-modals allow-popups allow-same-origin allow-scripts";
const SRCDOC_FRAME_SANDBOX = "allow-downloads allow-forms allow-modals allow-popups allow-scripts";

const BACKGROUND_PRESENTATION_STYLE_ID = "threeui-background-presentation";

type ShelfSeam = {
  start: () => void;
  setSuspended: (value: boolean) => void;
  dispose: () => void;
};

function seamOf(frame: HTMLIFrameElement | null): ShelfSeam | null {
  const view = frame?.contentWindow as { __completeShelf?: ShelfSeam } | null;
  return view?.__completeShelf ?? null;
}

export function applyBackgroundPresentation(
  frame: HTMLIFrameElement | null,
  backgroundCanvasSelector?: string,
  backgroundVisualSelector?: string,
) {
  const document = frame?.contentDocument;
  if (!document) return;

  document.getElementById(BACKGROUND_PRESENTATION_STYLE_ID)?.remove();
  document.querySelectorAll("[data-threeui-background-layer]").forEach((element) => {
    element.removeAttribute("data-threeui-background-layer");
    element.removeAttribute("data-threeui-background-fill");
  });

  if (!backgroundCanvasSelector) {
    document.documentElement.removeAttribute("data-threeui-presentation");
    return;
  }

  const canvas = document.querySelector<HTMLElement>(backgroundCanvasSelector);
  if (!canvas) return;

  canvas.setAttribute("data-threeui-background-layer", "");
  canvas.setAttribute("data-threeui-background-fill", "");
  if (backgroundVisualSelector) {
    document.querySelectorAll<HTMLElement>(backgroundVisualSelector).forEach((element) => {
      element.setAttribute("data-threeui-background-layer", "");
    });
  }

  document.documentElement.setAttribute("data-threeui-presentation", "background");
  const presentationStyle = document.createElement("style");
  presentationStyle.id = BACKGROUND_PRESENTATION_STYLE_ID;
  presentationStyle.textContent = `
    html[data-threeui-presentation="background"],
    html[data-threeui-presentation="background"] body {
      width: 100% !important;
      height: 100% !important;
      min-height: 100% !important;
      overflow: hidden !important;
    }
    html[data-threeui-presentation="background"] body * {
      visibility: hidden !important;
      pointer-events: none !important;
    }
    html[data-threeui-presentation="background"] [data-threeui-background-layer],
    html[data-threeui-presentation="background"] [data-threeui-background-layer] * {
      visibility: visible !important;
    }
    html[data-threeui-presentation="background"] [data-threeui-background-fill] {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-width: none !important;
      max-height: none !important;
      margin: 0 !important;
      transform: none !important;
    }
  `;
  document.head.appendChild(presentationStyle);

  // The original renderer may have measured a split hero or section-sized
  // canvas. Re-run its authored resize path after the layer becomes full-frame.
  frame.contentWindow?.requestAnimationFrame(() => {
    frame.contentWindow?.dispatchEvent(new Event("resize"));
  });
}

export function LandingPageFrame({
  applyScene,
  backgroundCanvasSelector,
  backgroundVisualSelector,
  className = "",
  customization,
  sourceUrl,
  srcDoc,
  style,
  title,
}: LandingPageFrameProps) {
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const inViewRef = useRef(false);
  const startedRef = useRef(false);

  const syncCustomization = useCallback(() => {
    applyPageCustomization(frameRef.current, customization);
    postPageCustomization(frameRef.current, customization);
    applyBackgroundPresentation(frameRef.current, backgroundCanvasSelector, backgroundVisualSelector);
    if (frameRef.current) applyScene?.(frameRef.current);
  }, [applyScene, backgroundCanvasSelector, backgroundVisualSelector, customization]);

  /* The plate mounts its document only once it actually enters the viewport —
     the shelf sits below the fold on /gallery, and a lookahead margin let its
     multi-second WebGL build run during the page's own load. No WebGL context
     exists before the shelf is reachable; from then on the document's own
     suspension seam drives it: running in view, stopped out of it, disposed
     when the route takes the section down. */
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    if (typeof IntersectionObserver === "undefined") {
      setMounted(true);
      inViewRef.current = true;
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        inViewRef.current = visible;
        if (visible) setMounted(true);
        if (startedRef.current) seamOf(frameRef.current)?.setSuspended(!visible);
      },
      { rootMargin: "0px" },
    );
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  /* Route exit (and a strict-mode remount) hands the context back: the seam's
     dispose tears the scene down, and the frame reloads so a re-mount starts
     from a fresh document rather than a disposed one. */
  useEffect(() => {
    return () => {
      const seam = seamOf(frameRef.current);
      seam?.dispose();
      const frame = frameRef.current;
      if (frame) {
        try {
          frame.contentWindow?.location.reload();
        } catch {
          /* a torn-down window owes nobody a reload */
        }
      }
    };
  }, []);

  const handleLoad = useCallback(() => {
    const frame = frameRef.current;
    startedRef.current = true;
    syncCustomization();
    const seam = seamOf(frame);
    seam?.start();
    seam?.setSuspended(!inViewRef.current);
    setReady(true);
  }, [syncCustomization]);

  return (
    <div
      ref={wrapperRef}
      className={`threeui-background landing-page-frame${className ? ` ${className}` : ""}`}
      data-state={ready ? "ready" : "loading"}
      style={{ position: "relative", overflow: "hidden", background: "var(--bg-canvas)", pointerEvents: "auto", ...style }}
    >
      {mounted && (
        <iframe
          ref={frameRef}
          title={title}
          {...(srcDoc ? { srcDoc } : { src: sourceUrl })}
          sandbox={srcDoc ? SRCDOC_FRAME_SANDBOX : URL_FRAME_SANDBOX}
          loading="eager"
          onLoad={handleLoad}
          style={{
            position: "absolute",
            inset: 0,
            display: "block",
            width: "100%",
            height: "100%",
            border: 0,
            background: "var(--bg-canvas)",
            // A background presentation begins life as the complete source page.
            // Keep that page visually sealed until onLoad has installed the
            // scene-only CSS, otherwise its authored navigation/copy can flash for
            // one paint before the canvas is isolated.
            opacity: backgroundCanvasSelector && !ready ? 0 : 1,
            pointerEvents: backgroundCanvasSelector && !ready ? "none" : "auto",
          }}
        />
      )}
    </div>
  );
}
