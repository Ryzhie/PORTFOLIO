"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { complementPalette, readToken, type FoldPalette } from "./foldPalette";
import "./FoldField.css";

const FoldGradient = dynamic(() => import("@/FoldGradient"), { ssr: false });

/**
 * FoldField — the site's ambient layer, mounted once per master page.
 *
 * Rishi's FoldGradient (src/FoldGradient.tsx + src/foldGradientShader.ts, both
 * byte-verbatim by handoff) is the artwork; this shell places it, veils it and
 * feeds it a palette. His two files are never edited: everything here is props
 * and layers.
 *
 * The home leads and every other master whispers, which is the whole difference
 * between the two modes:
 *
 * - lead (`/`): his own defaults, no prop set beyond the speed switch, mounted
 *   as soon as it hydrates — the art is the page's subject.
 * - quiet (every other master): the palette is derived from that page's own
 *   hue (see foldPalette.ts — its complement, three stops, a deep shadow tint),
 *   the field runs at a third of the speed, the canvas is dimmed, and the scrim
 *   is stronger. The shader chunk is requested at idle so it can never take a
 *   page's LCP slot from its content.
 *
 * Two access rules live in this wrapper and nowhere in his files:
 *
 * - Reduced motion mounts the shader with speed 0. Paper's ShaderMount renders
 *   one frame and stops its rAF loop entirely when speed is 0 (its own contract:
 *   "If set to 0, rAF will stop entirely"), and redraws that frozen frame
 *   synchronously on resize — so reduced motion reads a still image with zero
 *   rAF frames after settle, on every route, the same standing exception the
 *   MeshField holds.
 * - WebGL2 is probed with a trial context before the shader mounts. Paper
 *   throws inside its init promise when the context is unavailable; the probe
 *   and an unhandled-rejection catch keep that off the page and send old
 *   devices to the static treatment (the page-hue wash below) instead.
 *
 * The scrim is the third layer and the reason text can sit over moving art:
 * a page-ground veil above the canvas, strongest behind the reading column and
 * in the quiet mode. `scrimcheck.mjs` measures every text block's worst sampled
 * moment against it and fails below 4.5:1.
 */
export function FoldField() {
  const pathname = usePathname();
  const lead = pathname === "/";

  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [webgl2, setWebgl2] = useState(true);
  const [palette, setPalette] = useState<FoldPalette | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);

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
      mq.removeEventListener("change", sync);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  // The palette follows the page: the shell lands `data-page` a tick after
  // hydration and `--page-hue` transitions over 240ms, so read again once it
  // has settled rather than reading the marker's initial value.
  useEffect(() => {
    const read = () => {
      const theme = document.documentElement.dataset.theme === "paper" ? "paper" : "dark";
      setPalette(complementPalette(readToken("--page-hue"), readToken("--bg-canvas"), theme));
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-page"] });
    const settle = window.setTimeout(read, 340);
    return () => {
      mo.disconnect();
      window.clearTimeout(settle);
    };
  }, [pathname]);

  // The home's art is the page; every other route waits for idle so the shader
  // never competes with that route's own largest paint.
  useEffect(() => {
    setReady(false);
    if (lead) {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => setReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, [lead, pathname]);

  const style =
    !lead && palette
      ? ({
          "--fold-stop-1": palette.colors[0],
          "--fold-stop-2": palette.colors[1],
          "--fold-stop-3": palette.colors[2],
          "--fold-shadow": palette.shadowColor,
          "--fold-bg": palette.bgColor,
          "--fold-source-hue": String(Math.round(palette.sourceHue)),
          "--fold-complement-hue": String(Math.round(palette.complementHue)),
        } as CSSProperties)
      : undefined;

  return (
    <div
      className={`fold-field ${lead ? "fold-field--lead" : "fold-field--quiet"}`}
      data-fold={lead ? "lead" : palette ? "quiet" : "pending"}
      data-webgl={webgl2 ? "2" : "none"}
      data-ready={ready ? "1" : "0"}
      aria-hidden="true"
      style={style}
    >
      <div className="fold-field__fallback" />
      {webgl2 && ready && (
        <FoldGradient
          style={{ position: "fixed", inset: 0 }}
          speed={reduced ? 0 : lead ? 1 : (palette?.speed ?? 0.35)}
          {...(lead || !palette
            ? {}
            : {
                colors: palette.colors,
                bgColor: palette.bgColor,
                shadowColor: palette.shadowColor,
                softness: palette.softness,
                saturation: palette.saturation,
                zoom: palette.zoom,
              })}
        />
      )}
      <div className="fold-field__scrim" />
    </div>
  );
}
