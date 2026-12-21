"use client";

import { useEffect, useRef, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_";

export function ScrambleText({
  text,
  className,
  triggerOnHover = true,
  animateOnMount = false,
}: {
  text: string;
  className?: string;
  triggerOnHover?: boolean;
  animateOnMount?: boolean;
}) {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<number | null>(null);

  const runScramble = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(text);
      return;
    }

    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    let iteration = 0;
    const stepDelay = 68;
    let last = 0;
    const step = () => {
      const now = performance.now();
      if (now - last < stepDelay) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }
      last = now;
      const next = text
        .split("")
        .map((char, idx) => {
          if (char === " " || char === "/" || char === "·") return char;
          if (idx < iteration) return text[idx];
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join("");
      setDisplay(next);
      iteration += 0.24;
      if (iteration < text.length) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };
    frameRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    let startFrame: number | null = null;
    if (animateOnMount) {
      startFrame = requestAnimationFrame(runScramble);
    }
    return () => {
      if (startFrame) cancelAnimationFrame(startFrame);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <span
      className={`scramble-text ${className ?? ""}`}
      onMouseEnter={triggerOnHover ? runScramble : undefined}
    >
      {display}
    </span>
  );
}
