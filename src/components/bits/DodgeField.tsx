'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import './DodgeField.css';

/**
 * DodgeField — ours, not the registry's.
 *
 * The survey measured the library at 45.2 KB (framer-motion springs, taunt
 * rotation, catch handling, a motion template per axis). The whole gesture is
 * one listener, a distance test and a transform, so that is what this is: four
 * dodges, then it gives up and stays put.
 *
 * Two escapes are non-negotiable. On a coarse pointer the field is inert — a
 * button that runs from a finger cannot be pressed. Under the keyboard it
 * relents the moment it takes focus, because a control that flees the tab key
 * is a trap, not a joke.
 */

const INSET = 12;

export function DodgeField({
  children,
  patience = 4,
  reach = 72,
  radius = 140,
  fieldHeight = 132,
  className,
}: {
  children: ReactNode;
  patience?: number;
  reach?: number;
  radius?: number;
  fieldHeight?: number;
  className?: string;
}) {
  const field = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const [dodges, setDodges] = useState(0);
  const relented = dodges >= patience;
  const live = useRef({ relented, radius, reach });
  live.current = { relented, radius, reach };
  const armed = useRef(true);
  const room = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const seat = field.current;
    const box = mover.current;
    if (!seat || !box) return undefined;
    const measure = () => {
      room.current = {
        x: Math.max(0, (seat.clientWidth - box.offsetWidth) / 2 - INSET),
        y: Math.max(0, (seat.clientHeight - box.offsetHeight) / 2 - INSET),
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(seat);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || reduce.matches) return undefined;

    const onMove = (event: PointerEvent) => {
      const seat = field.current;
      const box = mover.current;
      if (!seat || !box || live.current.relented) return;
      const rect = seat.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy);

      if (distance > live.current.radius) {
        armed.current = true;
        return;
      }
      if (!armed.current) return;
      armed.current = false;

      const bearing = distance < 1 ? 1 : distance;
      const pressure = 1 - distance / live.current.radius;
      const push = live.current.reach * (0.35 + pressure);
      const x = Math.min(room.current.x, Math.max(-room.current.x, (-dx / bearing) * push));
      const y = Math.min(room.current.y, Math.max(-room.current.y, (-dy / bearing) * push));
      box.style.transform = `translate(${x}px, ${y}px)`;
      setDodges((count) => count + 1);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    if (!relented || !mover.current) return;
    mover.current.style.transform = '';
  }, [relented]);

  return (
    <div
      ref={field}
      className={["dodge-field", className].filter(Boolean).join(" ")}
      data-relented={relented ? 'true' : 'false'}
      style={{ minHeight: `${fieldHeight}px` }}
      onFocus={() => setDodges((count) => Math.max(count, patience))}
    >
      <div ref={mover} className="dodge-mover">
        {children}
      </div>
    </div>
  );
}

export default DodgeField;
