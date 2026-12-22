"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { CSSProperties, RefObject } from "react";
import "./GradualBlur.css";

/**
 * GradualBlur — ReactBits (registry: GradualBlur-JS-CSS), the library's own
 * masked backdrop-filter stack, with three changes and no more.
 *
 * 1. The layer masks ramp `transparent` → `var(--bg-canvas)` instead of
 *    `transparent` → opaque black. A mask reads alpha, so the result is
 *    identical and no literal colour leaves the token file.
 * 2. The tint's smoothstep ramp is built from the same token at a percentage,
 *    so the wash is the page's own colour rather than a black term.
 * 3. The scroll handler caches the band's height instead of measuring it with
 *    `getBoundingClientRect()` on every scroll event — the read came straight
 *    after a style write, which is a forced layout per frame. The band pinned
 *    to a viewport edge also knows where it is without asking: `hoverIntensity`
 *    compares a pointer coordinate against the viewport instead of opening a
 *    rAF loop and reading a rect per frame while the pointer moves.
 */

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const CURVES = {
  linear: (t: number) => t,
  bezier: (t: number) => t * t * (3 - 2 * t),
  "ease-in": (t: number) => t * t,
  "ease-out": (t: number) => 1 - (1 - t) * (1 - t),
  "ease-in-out": (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};

const DIRECTIONS = { top: "to top", bottom: "to bottom", left: "to left", right: "to right" };

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

const toLength = (value: number | string) => (typeof value === "number" ? `${value}px` : value);

const toTime = (value: number | string) => (typeof value === "number" ? `${value}s` : value);

const findScroller = (
  container: string | RefObject<HTMLElement | null> | HTMLElement | null | undefined,
  root: HTMLElement,
  target: string,
  vertical: boolean
): Element | Window | null => {
  if (container) {
    if (typeof container === "string") return document.querySelector(container);
    return "current" in container ? (container.current as HTMLElement | null) : container;
  }
  if (target === "page") return window;
  const parent = root.parentElement;
  if (!parent) return null;
  const scrolls = (node: Element) => {
    const style = getComputedStyle(node);
    return /(auto|scroll|overlay)/.test(vertical ? style.overflowY : style.overflowX);
  };
  const sibling = Array.from(parent.children).find((child) => child !== root && scrolls(child));
  return sibling || (scrolls(parent) ? parent : null);
};

export type GradualBlurEdge = "top" | "bottom" | "left" | "right";

export interface GradualBlurProps {
  position?: GradualBlurEdge;
  target?: "parent" | "page";
  height?: number | string;
  width?: number | string;
  strength?: number;
  layers?: number;
  curve?: keyof typeof CURVES;
  exponential?: boolean;
  opacity?: number;
  saturation?: number;
  tint?: string;
  autoHide?: boolean;
  container?: string | RefObject<HTMLElement | null> | HTMLElement | null;
  hoverIntensity?: number;
  duration?: number | string;
  easing?: string;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

export function GradualBlur({
  position = "bottom",
  target = "parent",
  height = "6rem",
  width,
  strength = 2,
  layers = 8,
  curve = "linear",
  exponential = true,
  opacity = 1,
  saturation = 1,
  tint = "transparent",
  autoHide = false,
  container,
  hoverIntensity = 1,
  duration = 0.3,
  easing = "ease-out",
  zIndex = 1000,
  className = "",
  style,
}: GradualBlurProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const edge: GradualBlurEdge = DIRECTIONS[position] ? position : "bottom";
  const vertical = edge === "top" || edge === "bottom";

  const stack = useMemo(() => {
    const count = Math.min(Math.max(Math.round(layers) || 1, 1), 16);
    const shape = CURVES[curve] || CURVES.linear;
    const maxBlur = Math.max(strength, 0) * 12;
    const level = (u: number) => {
      const t = shape(clamp01(u));
      return maxBlur * (exponential ? (Math.pow(2, 4 * t) - 1) / 15 : t);
    };
    const boost = Math.pow(Math.max(saturation, 0), 1 / count);
    const fade = `${toTime(duration)} ${easing}`;
    const direction = DIRECTIONS[edge];
    const steps = [];
    for (let i = 0; i < count; i++) {
      const from = level(i / count);
      const to = level((i + 1) / count);
      const radius = Math.sqrt(Math.max(to * to - from * from, 0));
      const filter = [
        `blur(calc(${radius.toFixed(3)}px * var(--gradual-blur-reveal, 1) * var(--gradual-blur-hover, 1)))`,
        boost !== 1 ? `saturate(calc(1 + ${(boost - 1).toFixed(4)} * var(--gradual-blur-reveal, 1)))` : "",
      ]
        .filter(Boolean)
        .join(" ");
      const mask = `linear-gradient(${direction}, transparent ${((i / count) * 100).toFixed(2)}%, var(--bg-canvas) ${(((i + 1) / count) * 100).toFixed(2)}%)`;
      steps.push({
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        backdropFilter: filter,
        WebkitBackdropFilter: filter,
        maskImage: mask,
        WebkitMaskImage: mask,
        opacity,
        transition: `backdrop-filter ${fade}, -webkit-backdrop-filter ${fade}`,
      } satisfies CSSProperties);
    }
    const stops = Array.from({ length: 9 }, (_, k) => {
      const u = k / 8;
      const t = shape(u);
      const alpha = t * t * t * (t * (t * 6 - 15) + 10);
      return `color-mix(in oklab, var(--bg-canvas) ${(alpha * 100).toFixed(1)}%, transparent) ${(u * 100).toFixed(1)}%`;
    }).join(", ");
    const tintMask = `linear-gradient(${direction}, ${stops})`;
    const wash =
      tint && tint !== "transparent"
        ? {
            position: "absolute",
            inset: 0,
            borderRadius: "inherit",
            background: tint,
            maskImage: tintMask,
            WebkitMaskImage: tintMask,
            opacity: "calc(var(--gradual-blur-reveal, 1) * min(var(--gradual-blur-hover, 1), 1))",
            transition: `opacity ${fade}`,
          } satisfies CSSProperties
        : null;
    return { steps, wash };
  }, [layers, curve, strength, exponential, saturation, duration, easing, edge, opacity, tint]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (!autoHide) {
      root.style.removeProperty("--gradual-blur-reveal");
      return undefined;
    }
    const scroller = findScroller(container, root, target, vertical);
    if (!scroller) return undefined;
    const element = scroller instanceof Element ? scroller : null;
    const start = edge === "top" || edge === "left";

    // The band's own size never changes while it scrolls, so it is measured
    // once here and on resize — never inside the scroll handler, where the read
    // would land on top of the variable written last frame.
    let reach = Math.max(vertical ? root.offsetHeight : root.offsetWidth, 1);

    const update = () => {
      const page = document.documentElement;
      const offset = element
        ? vertical
          ? element.scrollTop
          : element.scrollLeft
        : vertical
          ? window.scrollY
          : window.scrollX;
      const limit = element
        ? vertical
          ? element.scrollHeight - element.clientHeight
          : element.scrollWidth - element.clientWidth
        : vertical
          ? page.scrollHeight - window.innerHeight
          : page.scrollWidth - window.innerWidth;
      const room = start ? offset : limit - offset;
      root.style.setProperty("--gradual-blur-reveal", clamp01(room / reach).toFixed(3));
    };

    const measure = () => {
      reach = Math.max(vertical ? root.offsetHeight : root.offsetWidth, 1);
      update();
    };

    update();
    const source: Element | Window = element ?? window;
    source.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (observer) observer.observe(root);
    return () => {
      source.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [autoHide, container, target, edge, vertical]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || hoverIntensity === 1 || typeof height !== "number") return undefined;
    // Pinned to the viewport edge, so the band's rect is arithmetic: no
    // rAF loop, no layout read, and nothing runs until the pointer crosses.
    let inside = false;
    const insideBand = (event: PointerEvent) => {
      if (vertical) {
        return edge === "bottom" ? event.clientY >= window.innerHeight - height : event.clientY <= height;
      }
      return edge === "right" ? event.clientX >= window.innerWidth - height : event.clientX <= height;
    };
    const onMove = (event: PointerEvent) => {
      const now = insideBand(event);
      if (now === inside) return;
      inside = now;
      root.style.setProperty("--gradual-blur-hover", inside ? String(Math.max(hoverIntensity, 0)) : "1");
    };
    const onLeave = () => {
      inside = false;
      root.style.setProperty("--gradual-blur-hover", "1");
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      root.style.removeProperty("--gradual-blur-hover");
    };
  }, [hoverIntensity, height, edge, vertical]);

  const depth = toLength(vertical ? height : (width ?? height));
  const span = vertical && width != null ? toLength(width) : null;

  const rounded = target !== "page" && !span;
  const corner = (a: GradualBlurEdge, b: GradualBlurEdge) =>
    rounded && (edge === a || edge === b) ? "inherit" : undefined;

  const rootStyle = {
    position: target === "page" ? "fixed" : "absolute",
    zIndex,
    borderTopLeftRadius: corner("top", "left"),
    borderTopRightRadius: corner("top", "right"),
    borderBottomLeftRadius: corner("bottom", "left"),
    borderBottomRightRadius: corner("bottom", "right"),
    top: edge === "bottom" ? undefined : 0,
    bottom: edge === "top" ? undefined : 0,
    left: edge === "right" ? undefined : 0,
    right: edge === "left" ? undefined : 0,
    height: vertical ? depth : undefined,
    width: vertical ? (span ?? undefined) : depth,
    marginInline: span ? "auto" : undefined,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`gradual-blur ${className}`.trim()}
      style={rootStyle}
      aria-hidden="true"
    >
      {stack.steps.map((layer, index) => (
        <div key={index} style={layer} />
      ))}
      {stack.wash && <div style={stack.wash} />}
    </div>
  );
}
