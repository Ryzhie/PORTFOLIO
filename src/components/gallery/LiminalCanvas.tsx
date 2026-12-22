"use client";

import { useEffect, useRef } from "react";
import type { GalleryPhotograph } from "@/content/vault";
import "./liminal.css";

/**
 * The frame over the canvas.
 *
 * A bounded plate from which a larger surface of photographs can be panned:
 * the canvas is wider and taller than the frame, the drag moves it, and the
 * arrows move it from the keyboard — no pointer required, which is the
 * keyboard alternative a drag surface owes. Nothing runs on its own: the
 * transform changes only when the visitor moves it, so the page is idle the
 * moment the pan settles, and reduced motion removes the settle glide rather
 * than the pan itself (the pan is the content, not an animation).
 *
 * The photographs come from `vault/gallery/` — one note, one image under
 * `public/gallery/`, captions optional and owed until written. Nothing here
 * scrapes or invents: until he picks, the section says so instead.
 */

/* The canvas is 160% of the frame's width and 140% of its height, so the
   travel is the part that sticks out: 37.5% of its own width to the left,
   28.6% of its own height to the top, never past the edge. */
const CANVAS_W = 1.6;
const CANVAS_H = 1.4;
const MAX_X = (1 - 1 / CANVAS_W) * 100;
const MAX_Y = (1 - 1 / CANVAS_H) * 100;
const KEY_STEP = 8;

/* Fixed slots on the canvas, deterministic from the note order — the same
   arrangement every build, no randomness to drift. */
const SLOTS = [
  { x: 4, y: 6 },
  { x: 40, y: 2 },
  { x: 72, y: 12 },
  { x: 10, y: 56 },
  { x: 46, y: 62 },
  { x: 76, y: 66 },
];

export function LiminalCanvas({ photographs }: { photographs: GalleryPhotograph[] }) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  const apply = (x: number, y: number, glide: boolean) => {
    const clampedX = Math.min(0, Math.max(-MAX_X, x));
    const clampedY = Math.min(0, Math.max(-MAX_Y, y));
    offset.current = { x: clampedX, y: clampedY };
    const host = canvas.current;
    if (!host) return;
    host.dataset.glide = glide ? "true" : "false";
    host.style.transform = `translate(${clampedX}%, ${clampedY}%)`;
  };

  useEffect(() => {
    const host = frame.current;
    if (!host) return undefined;

    const onPointerDown = (event: PointerEvent) => {
      drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      host.setPointerCapture(event.pointerId);
      apply(offset.current.x, offset.current.y, false);
    };
    const onPointerMove = (event: PointerEvent) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      const box = host.getBoundingClientRect();
      const dx = ((event.clientX - state.x) / box.width) * 100;
      const dy = ((event.clientY - state.y) / box.height) * 100;
      state.x = event.clientX;
      state.y = event.clientY;
      apply(offset.current.x + dx, offset.current.y + dy, false);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (drag.current?.pointerId !== event.pointerId) return;
      drag.current = null;
      apply(offset.current.x, offset.current.y, false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const step = { ArrowLeft: KEY_STEP, ArrowRight: -KEY_STEP, ArrowUp: KEY_STEP, ArrowDown: -KEY_STEP }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        apply(offset.current.x + step, offset.current.y, true);
      } else {
        apply(offset.current.x, offset.current.y + step, true);
      }
    };

    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerUp);
    host.addEventListener("pointercancel", onPointerUp);
    host.addEventListener("keydown", onKeyDown);
    return () => {
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerUp);
      host.removeEventListener("pointercancel", onPointerUp);
      host.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      ref={frame}
      className="liminal-frame"
      tabIndex={0}
      role="group"
      aria-label="The photograph canvas. Drag it, or pan with the arrow keys."
      data-cursor="grab"
    >
      <div ref={canvas} className="liminal-canvas">
        {photographs.map((photo, index) => {
          const slot = SLOTS[index % SLOTS.length];
          return (
            <figure
              key={photo.slug}
              className="liminal-photo"
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
            >
              <img
                src={photo.image}
                alt={photo.title ?? "A photograph of Rishi's, caption owed"}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <figcaption className="text-caption text-ink-muted">
                {photo.title ? (
                  <>
                    {photo.title}
                    {photo.year ? `. ${photo.year}.` : "."}
                  </>
                ) : (
                  "Caption owed."
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
