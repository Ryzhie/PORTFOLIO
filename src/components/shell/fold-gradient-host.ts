"use client";

import { ShaderMount } from "@paper-design/shaders";
import { fragmentShader } from "@/foldGradientShader";
import { foldGradientUniforms } from "@/FoldGradient";

/**
 * The fold gradient's one shader, kept outside the route tree.
 *
 * Paper's `ShaderMount` compiles and links the fragment shader synchronously,
 * and its `dispose()` calls `gl.getError()` and `WEBGL_lose_context` — measured
 * on this site as 2.4 s to compile and 0.4–0.5 s to tear down on a loaded
 * machine. Under Cache Components a route's effects are cleaned up when the
 * route is hidden, so a shader mounted inside the home page was destroyed on
 * every navigation away and recompiled on every return: the transition paid
 * the teardown, and the way back paid the compile again.
 *
 * This host owns the mount for the life of the document. The home page's
 * `FoldGradientAmbient` only starts and stops it (speed 1 / 0, which Paper
 * documents as stopping rAF entirely), so the context survives a navigation
 * and the artwork is already there when the visitor comes back. The host is
 * hidden by CSS whenever the home route is not the visible one.
 */

/* The same defaults `FoldGradient` hands Paper; the ambient passes no props. */
const UNIFORMS = foldGradientUniforms();

let host: HTMLDivElement | null = null;
let mount: ShaderMount | null = null;

export function mountFoldGradient(): ShaderMount | null {
  if (typeof document === "undefined") return null;
  if (mount) return mount;
  host = document.createElement("div");
  host.className = "fold-gradient fold-gradient--canvas";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);
  try {
    mount = new ShaderMount(host, fragmentShader, UNIFORMS, undefined, 1, 0, 1, 1600 * 900);
  } catch {
    host.remove();
    host = null;
    mount = null;
  }
  return mount;
}

export function setFoldGradientSpeed(speed: number) {
  mount?.setSpeed(speed);
}
