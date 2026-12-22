"use client";

import { useEffect, useRef } from "react";
import "./reflective.css";

/**
 * The record as a metal card. The sheen follows the pointer as a specular
 * highlight of at most 7% of the ink colour, which is bounded so no text on the
 * card falls under the 4.5:1 the contrast check enforces in either theme.
 * Coarse pointers and reduced motion get the same card, still and lit from the
 * top left.
 */
export function ReflectiveCard({
  name,
  role,
  status,
  school,
  recordId,
  monogram,
}: {
  name: string;
  role: string;
  status: string;
  school: string;
  recordId: string;
  monogram: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const fine = window.matchMedia("(pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;

    const move = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      host.style.setProperty("--mx", `${((event.clientX - box.left) / box.width) * 100}%`);
      host.style.setProperty("--my", `${((event.clientY - box.top) / box.height) * 100}%`);
      host.dataset.lit = "true";
    };
    const leave = () => {
      delete host.dataset.lit;
      host.style.removeProperty("--mx");
      host.style.removeProperty("--my");
    };

    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={hostRef} className="metal">
      <span className="metal-sheen" aria-hidden="true" />
      <div className="metal-face">
        <p className="flex items-baseline justify-between gap-4 font-mono text-caption text-ink-muted">
          <span aria-hidden="true">{monogram}</span>
          <span>Record {recordId}</span>
        </p>
        <div className="metal-body">
          <div className="min-w-0">
            <h1 dir="auto" className="display wrap-long text-heading text-ink">{name}</h1>
            <p className="mt-2 max-w-brief text-small text-ink-secondary">
              {role}
            </p>
          </div>
          <div className="metal-side">
            <p className="flex items-baseline gap-2 text-small text-ink">
              <span aria-hidden="true" className="metal-mark" />
              {status}
            </p>
            <p className="text-caption text-ink-secondary">{school}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
