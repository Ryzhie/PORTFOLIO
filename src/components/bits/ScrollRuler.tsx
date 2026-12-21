"use client";

import { useEffect, useState } from "react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

export interface RulerSection {
  id: string;
  label: string;
}

/**
 * Matthew Trent-inspired left-edge vertical scroll-spy tick ruler.
 * Shows reading progress with signal accent ticks and floating hover labels.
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
      className="fixed left-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2.5 xl:flex"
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
            className="group relative flex items-center py-0.5"
            aria-label={`Jump to ${sec.label}`}
          >
            <span
              className={`block h-[1.5px] transition-all duration-200 ${
                isCurrent || isHovered
                  ? "w-7 bg-accent"
                  : isPastOrActive
                  ? "w-4 bg-accent/70"
                  : "w-3 bg-rule-strong group-hover:w-5 group-hover:bg-ink-muted"
              }`}
            />
            {(isHovered || isCurrent) && (
              <span
                className={`pointer-events-none absolute left-9 whitespace-nowrap rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-opacity ${
                  isHovered
                    ? "glass-pill text-ink opacity-100"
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
