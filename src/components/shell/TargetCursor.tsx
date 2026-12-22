"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMedia } from "../interaction/prefs";

const FINE = "(hover: hover) and (pointer: fine)";
const SIZE = 26;
const GAP = 6;

/**
 * TargetCursor — ReactBits (reactbits.dev/animations/target-cursor), rewritten.
 *
 * The library runs a rAF loop of seven springs for as long as the pointer is
 * inside the window, and portals a label and a dot it does not need here. This
 * version keeps the gesture — four brackets that spin while free and lock onto
 * `[data-cursor-target]` — and moves all of the motion into CSS: tracking is a
 * transform written straight onto the layer from `pointermove`, the free spin
 * is a compositor transform, and the lock is a transition on width/height. No
 * frame runs while the pointer is still.
 *
 * Pointer-fine only, so it never exists on a touch device. The layer is
 * `pointer-events: none` from the first pixel to the last, so it cannot swallow
 * a click, a drag or a scroll.
 */
export function TargetCursor({
  selector = "[data-cursor-target]",
  spinDuration = 3,
  hideDefaultCursor = true,
}: {
  selector?: string;
  /** Seconds per turn while the brackets are free. */
  spinDuration?: number;
  hideDefaultCursor?: boolean;
}) {
  const fine = useMedia(FINE);
  const layerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!fine) return;
    const layer = layerRef.current;
    const frame = frameRef.current;
    if (!layer || !frame) return;

    const root = document.documentElement;
    let target: Element | null = null;
    let locked = false;
    let inside = false;
    let lastX = 0;
    let lastY = 0;
    let frameRequest = 0;

    const place = () => {
      if (!target || !target.isConnected) {
        frame.style.transform = `translate3d(${lastX - SIZE / 2}px, ${lastY - SIZE / 2}px, 0)`;
        frame.style.width = `${SIZE}px`;
        frame.style.height = `${SIZE}px`;
        return;
      }
      const box = target.getBoundingClientRect();
      frame.style.transform = `translate3d(${box.left - GAP}px, ${box.top - GAP}px, 0)`;
      frame.style.width = `${box.width + GAP * 2}px`;
      frame.style.height = `${box.height + GAP * 2}px`;
    };

    const setLocked = (next: Element | null) => {
      const isLocked = next !== null;
      if (next !== target) target = next;
      if (isLocked !== locked) {
        locked = isLocked;
        layer.toggleAttribute("data-locked", locked);
      }
      place();
    };

    const show = (on: boolean) => {
      if (on === inside) return;
      inside = on;
      layer.toggleAttribute("data-on", on);
      if (hideDefaultCursor) {
        if (on) root.setAttribute("data-cursor", "hidden");
        else root.removeAttribute("data-cursor");
      }
    };

    const resolve = (node: EventTarget | null) => {
      if (!(node instanceof Element)) return null;
      return node.closest(selector);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      lastX = event.clientX;
      lastY = event.clientY;
      show(true);
      setLocked(resolve(event.target));
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      setLocked(resolve(event.target));
    };

    // A locked box has to be re-measured when the page moves under it, but only
    // once per frame, and only while something is locked.
    const onScroll = () => {
      if (!locked || frameRequest) return;
      frameRequest = requestAnimationFrame(() => {
        frameRequest = 0;
        place();
      });
    };

    const onLeave = () => {
      show(false);
      setLocked(null);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(frameRequest);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      root.removeAttribute("data-cursor");
    };
  }, [fine, hideDefaultCursor, selector]);

  if (!fine || !mounted) return null;

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="tc"
      style={{ "--tc-spin": `${spinDuration}s` } as CSSProperties}
    >
      <div ref={frameRef} className="tc-frame">
        <div className="tc-rotor">
          <span className="tc-corner" />
          <span className="tc-corner" />
          <span className="tc-corner" />
          <span className="tc-corner" />
        </div>
      </div>
    </div>
  );
}
