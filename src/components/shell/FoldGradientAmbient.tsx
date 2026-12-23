"use client";

import { useEffect, useState } from "react";
import FoldGradient from "@/FoldGradient";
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
 * - The fold is a still frame, not a loop: speed 0. Paper's ShaderMount
 *   renders one frame and stops its rAF loop entirely when speed is 0 (its
 *   own contract: "If set to 0, rAF will stop entirely"), and redraws that
 *   frozen frame synchronously on resize. The art is the frame; the page's
 *   scroll-driven motion carries the movement, and idle is genuinely zero
 *   rAF frames.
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
