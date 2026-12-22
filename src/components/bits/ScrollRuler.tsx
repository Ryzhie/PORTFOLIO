"use client";

import { useEffect, useState } from "react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

export interface RulerSection {
  id: string;
  label: string;
}

/**
 * Left-edge scroll-spy tick ruler. Shows reading progress with accent ticks.
 */
export function ScrollRuler({ sections }: { sections: RulerSection[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { playTick } = useExperienceSettings();

  useEffect(() => {
    const onScroll = () => {
      const scrollMid = window.scrollY + window.innerHeight * 0.32;
      let current = 0;
      sections.forEach((sec, idx) => {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollMid) {
          current = idx;
        }
      });
      setActiveIndex(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  return (
    <aside
      aria-label="On this page"
      className="fixed top-1/2 left-4 z-30 hidden -translate-y-1/2 flex-col gap-2 xl:flex"
    >
      {sections.map((sec, idx) => {
        const isPastOrActive = idx <= activeIndex;
        const isCurrent = idx === activeIndex;
        const isHovered = idx === hoveredIndex;

        return (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            onClick={() => playTick(520 + idx * 30, 0.02)}
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            className="group relative flex items-center py-1"
            aria-label={`Jump to ${sec.label}`}
          >
            <span
              className={`block h-0.5 transition-all duration-200 ${
                isCurrent || isHovered
                  ? "w-8 bg-accent"
                  : isPastOrActive
                  ? "w-4 bg-accent"
                  : "w-2 bg-rule-strong group-hover:w-4 group-hover:bg-ink-muted"
              }`}
            />
            {(isHovered || isCurrent) && (
              <span
                className={`pointer-events-none absolute left-8 rounded-card border border-rule bg-canvas px-2 py-1 whitespace-nowrap text-caption transition-opacity ${
                  isHovered
                    ? "text-ink opacity-100"
                    : "text-ink-muted opacity-0 group-hover:opacity-100"
                }`}
              >
                {sec.label}
              </span>
            )}
          </a>
        );
      })}
    </aside>
  );
}
