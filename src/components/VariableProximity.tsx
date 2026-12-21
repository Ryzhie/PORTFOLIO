"use client";

import { useRef } from "react";

export function VariableProximity({ text, className = "" }: { text: string; className?: string }) {
  const letters = useRef<HTMLSpanElement[]>([]);

  const reset = () => letters.current.forEach((letter) => {
    if (!letter) return;
    letter.style.transform = "translateY(0) scale(1)";
    letter.style.color = "";
  });

  const move = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    letters.current.forEach((letter) => {
      if (!letter) return;
      const rect = letter.getBoundingClientRect();
      const distance = Math.hypot(x - (rect.left - bounds.left + rect.width / 2), y - (rect.top - bounds.top + rect.height / 2));
      const influence = Math.max(0, 1 - distance / 90);
      letter.style.transform = `translateY(${-influence * 2}px) scale(${1 + influence * 0.035})`;
      letter.style.color = influence > 0.25 ? `color-mix(in srgb, var(--text-secondary) ${Math.round((1 - influence) * 100)}%, var(--color-signal))` : "";
    });
  };

  return (
    <span className={`variable-proximity ${className}`} onPointerMove={move} onPointerLeave={reset}>
      {Array.from(text).map((character, index) => (
        <span key={`${character}-${index}`} ref={(element) => { if (element) letters.current[index] = element; }} aria-hidden="true">{character === " " ? "\u00a0" : character}</span>
      ))}
      <span className="sr-only">{text}</span>
    </span>
  );
}
