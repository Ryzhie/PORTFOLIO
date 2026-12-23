"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { foldConfigFor, DIALS, type FoldConfig } from "./foldPalette";
import "./FoldGradientMount.css";

/* The artwork loads as its own chunk, after the route's own script. No route
   ships the shader eagerly; the home still starts it at once (it leads here)
   and every other master waits for idle so the art never takes the page's
   LCP slot. */
const FoldGradient = dynamic(() => import("@/FoldGradient"), { ssr: false });

const FIXED = { position: "fixed", inset: 0 } as const;

/**
 * FoldGradientMount — the shell-level home for Rishi's FoldGradient shader.
 *
 * The shader is the artwork and is never edited; this wrapper only places it
 * and keeps it legible. One component serves every master page:
 *
 * - `mode="lead"` (the home) mounts the shader with his own defaults — his
 *   exact configured look, untouched, at his own speed — the moment the
 *   client is alive. The deferred paint of the home's art stays his call.
 * - Any other mode derives a quieter, slower field from that page's own hue
 *   (`foldPalette.ts` documents the rule) and mounts it after idle, so no
 *   other page pays the art's LCP cost.
 *
 * Legibility is carried by three layers that live in this wrapper's
 * stylesheet and never in his files: the veil (one even dial on the art's
 * overall intensity), the column band (a feathered panel behind the reading
 * columns, which are the same horizontal band on every scroll), and the
 * feathered plates that sit behind each page's text-bearing sections
 * (`.fold-plate`, also declared here). Every colour is a token or a
 * `color-mix` of one.
 *
 * The two access rules the home wrapper carried stay, unchanged in kind:
 * reduced motion mounts the shader with speed 0 — Paper renders one frame
 * and stops its rAF loop entirely, so reduced motion reads a still image
 * with zero rAF frames — and WebGL2 is probed with a trial context before
 * the shader mounts, so a device without it lands on the static wash with
 * no crash and no layout shift. The wash is also what a visitor without
 * JavaScript sees, since the canvas only exists after hydration.
 */
export function FoldGradientMount({ mode }: { mode: "lead" | string }) {
  const host = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [config, setConfig] = useState<FoldConfig | null>(null);
  const [reduced, setReduced] = useState(false);
  const [webgl2, setWebgl2] = useState(true);
  const [armed, setArmed] = useState(mode === "lead");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);

    /* The derived pages read the live cascade, so a theme switch or a hue
       settle re-derives the palette rather than caching the first read. */
    let raf = 0;
    const read = () => {
      if (mode === "lead" || !host.current || !probe.current) return;
      const paper = document.documentElement.dataset.theme === "paper";
      const hue = getComputedStyle(probe.current).color;
      const ground = getComputedStyle(host.current).getPropertyValue("--bg-canvas").trim();
      setConfig(foldConfigFor(mode, hue, ground, paper));
    };
    const settle = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(read);
      window.setTimeout(read, 150);
      window.setTimeout(read, 320);
    };
    read();
    const mo = new MutationObserver(settle);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-page", "class"],
    });

    /* Off the home the art waits for idle: the page's own content paints,
       the LCP entry lands, and only then does the field arm. */
    let idle = 0;
    let fallback = 0;
    if (mode !== "lead") {
      const arm = () => setArmed(true);
      if (window.requestIdleCallback) idle = window.requestIdleCallback(arm, { timeout: 2500 });
      else fallback = window.setTimeout(arm, 1200);
    }

    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    setWebgl2(Boolean(gl));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();

    const onRejection = (e: PromiseRejectionEvent) => {
      if (String(e.reason).includes("Paper Shaders")) {
        e.preventDefault();
        setWebgl2(false);
      }
    };
    window.addEventListener("unhandledrejection", onRejection);

    return () => {
      mq.removeEventListener("change", sync);
      mo.disconnect();
      cancelAnimationFrame(raf);
      if (idle) window.cancelIdleCallback?.(idle);
      window.clearTimeout(fallback);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [mode]);

  const art =
    webgl2 && armed ? (
      config === null ? (
        /* The lead: his handoff palette and prop values, at his own speed —
           "medium" (0.7) per the 10:40 table, not the handoff's full 1.0. */
        <FoldGradient speed={reduced ? 0 : DIALS.home.speed} style={FIXED} />
      ) : (
        <FoldGradient {...config.props} speed={reduced ? 0 : config.speed} style={FIXED} />
      )
    ) : null;

  /* The palette rides the host as data, so a gate can assert what the field
     was derived from without reaching into the GL context. The dials land
     as `data-dials`; the field dial (art opacity) is applied in CSS. */
  return (
    <div
      ref={host}
      className="fold-field"
      data-fold-mode={mode}
      data-dials={mode === "lead" ? "home" : mode}
      data-fold-palette={config ? config.colors.join(" ") : undefined}
      data-fold-ground={config ? config.bgColor : undefined}
      data-webgl2={webgl2 ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="fold-field__wash" />
      <span ref={probe} className="fold-field__probe" aria-hidden="true" />
      <div className="fold-field__art" data-on={art ? "true" : "false"}>
        {art}
      </div>
      <div className="fold-field__reading" />
      <div className="fold-field__band" />
    </div>
  );
}
