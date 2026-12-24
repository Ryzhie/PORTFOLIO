"use client";

import { useEffect, useState } from "react";
import "./Folio.css";

export type FolioSection = { id: string; label: string };

/**
 * PRESSWORK's folio — where the reader is in the document.
 * Renders nothing until an observer reports a section (fails open without JS);
 * one IntersectionObserver per article, zero rAF, zero scroll listeners.
 */
export function Folio({ sections }: { sections: FolioSection[] }) {
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") return;
    const els = sections
      .map((section) => document.getElementById(section.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const visible = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
        const idx = els.findIndex((el) => visible.get(el));
        if (idx >= 0) setCurrent(idx);
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    for (const el of els) io.observe(el);
    return () => io.disconnect();
  }, [sections]);

  if (current === null) return null;
  const section = sections[current];
  return (
    <p
      className="folio text-caption font-mono"
      aria-label={`Section ${current + 1} of ${sections.length}: ${section.label}`}
    >
      <span className="folio__tick page-mark" aria-hidden="true" />
      <span aria-hidden="true">
        {String(current + 1).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}
      </span>
    </p>
  );
}
