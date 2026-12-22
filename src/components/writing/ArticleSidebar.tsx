"use client";

import { useEffect, useRef, useState } from "react";
import "./ArticleSidebar.css";

export interface ArticleSection {
  id: string;
  label: string;
}

/**
 * Section navigation for a long piece, in the left margin.
 *
 * Ours, not the library's: the ReactBits original carried a smoothing loop,
 * seven falloff curves and a tick system for a twelve-item demo menu. This one
 * keeps the two things that earn their place — which section you are in, and
 * the list answering the pointer as it passes — in one easing loop over one
 * custom property.
 *
 * Every entry is a real anchor, so it is reachable by tab and works without
 * JavaScript. `aria-current="location"` marks where you are.
 */
export function ArticleSidebar({ sections }: { sections: ArticleSection[] }) {
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const itemsRef = useRef<Array<HTMLLIElement | null>>([]);
  const targetRef = useRef<number[]>([]);
  const valueRef = useRef<number[]>([]);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    let queued = false;
    const measure = () => {
      queued = false;
      const line = window.scrollY + window.innerHeight * 0.32;
      let current = -1;
      for (let i = 0; i < sections.length; i += 1) {
        const el = document.getElementById(sections[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top + window.scrollY <= line) current = i;
      }
      setActive(current);
    };
    const schedule = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  useEffect(() => {
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(now - (last || now), 40);
      last = now;
      const k = 1 - Math.exp(-dt / 90);
      let moving = false;

      itemsRef.current.forEach((el, i) => {
        if (!el) return;
        const target = targetRef.current[i] ?? 0;
        const current = valueRef.current[i] ?? 0;
        const next = current + (target - current) * k;
        const settled = Math.abs(target - next) < 0.004;
        valueRef.current[i] = settled ? target : next;
        el.style.setProperty("--prox", (settled ? target : next).toFixed(3));
        if (!settled) moving = true;
      });

      frameRef.current = moving ? requestAnimationFrame(tick) : null;
    };

    const run = () => {
      last = performance.now();
      if (frameRef.current == null) frameRef.current = requestAnimationFrame(tick);
    };

    const list = listRef.current;
    if (!list) return;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = list.getBoundingClientRect();
      const y = event.clientY - bounds.top;
      itemsRef.current.forEach((el, i) => {
        if (!el) return;
        const centre = el.offsetTop + el.offsetHeight / 2;
        const falloff = Math.max(0, 1 - Math.abs(y - centre) / 84);
        targetRef.current[i] = falloff * falloff;
      });
      run();
    };
    const onLeave = () => {
      targetRef.current = itemsRef.current.map(() => 0);
      run();
    };

    list.addEventListener("pointermove", onMove, { passive: true });
    list.addEventListener("pointerleave", onLeave);
    return () => {
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, []);

  return (
    <nav aria-label="Sections" className="article-nav">
      <ul ref={listRef} className="article-nav-list">
        {sections.map((section, index) => (
          <li
            key={section.id}
            ref={(el) => {
              itemsRef.current[index] = el;
            }}
            className="article-nav-item"
          >
            <span aria-hidden="true" className="article-nav-tick" />
            <a
              href={`#${section.id}`}
              aria-current={active === index ? "location" : undefined}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
