"use client";

import { useEffect, useState } from "react";
import FoldGradient from "@/FoldGradient";
import "../home/motion.css";
import "./FoldGradientAmbient.css";

/**
 * FoldGradientAmbient — the home's authorised ambient layer.
 *
 * Rishi's FoldGradient (src/FoldGradient.tsx + src/foldGradientShader.ts,
 * both verbatim by handoff) is the artwork; this shell only places it: fixed,
 * full viewport, behind the page's content, inert to the pointer. No prop of
 * the shader is set here beyond his own defaults and the speed switch below,
 * so the configured look is exactly the one he handed over.
 *
 * Two access rules live in this wrapper and nowhere in his files:
 *
 * - The fold is a still frame, not a loop: speed 0. Measured on the built
 *   homepage at 1440x900, speed 1 held the page at ~24fps at the hero and
 *   ~38fps below it on an Intel Iris Xe (p95 frame 83ms, three long tasks per
 *   3.6s idle window), and below 1fps on SwiftShader. Speed 0 is one drawn
 *   frame at his defaults, zero rAF and a locked 60fps; the scroll-driven
 *   rail, orbs, portrait and progress ball carry the motion instead. Paper's
 *   ShaderMount renders that frame and stops its rAF loop entirely when speed
 *   is 0 (its own contract: "If set to 0, rAF will stop entirely"), and
 *   redraws it synchronously on resize.
 * - WebGL2 is probed with a trial context before the shader mounts. Paper
 *   throws inside its init promise when the context is unavailable; the probe
 *   and an unhandled-rejection catch keep that off the page and send old
 *   devices to the static treatment (the page-hue wash below) instead — no
 *   crash, no blank, no layout shift.
 *
 * The wash is also what a visitor without JavaScript sees, since the canvas
 * only exists after hydration.
 */
export function FoldGradientAmbient() {
  const [webgl2, setWebgl2] = useState(true);

  useEffect(() => {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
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
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return (
    <div className="fold-gradient" aria-hidden="true">
      <div className="fold-gradient__fallback" />
      {webgl2 && <FoldGradient style={{ position: "absolute", inset: 0 }} speed={0} />}
    </div>
  );
}
