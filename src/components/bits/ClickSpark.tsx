"use client";

import { useEffect, useRef } from "react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

interface Spark {
  x: number;
  y: number;
  angle: number;
  start: number;
}

/**
 * React Bits-inspired subtle radial click spark canvas.
 * Toggleable via Misc. -> Click Sparks. Respects prefers-reduced-motion.
 */
export function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const { clickSparks, theme } = useExperienceSettings();

  useEffect(() => {
    if (!clickSparks) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const duration = 360;
    const sparkColor =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--color-signal")
        .trim() || "currentColor";

    const render = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sparksRef.current = sparksRef.current.filter((s) => {
        const elapsed = now - s.start;
        if (elapsed >= duration) return false;
        const progress = elapsed / duration;
        const ease = 1 - Math.pow(1 - progress, 3);
        const dist = ease * 22;
        const len = (1 - ease) * 7;

        const x1 = s.x + Math.cos(s.angle) * dist;
        const y1 = s.y + Math.sin(s.angle) * dist;
        const x2 = s.x + Math.cos(s.angle) * (dist + len);
        const y2 = s.y + Math.sin(s.angle) * (dist + len);

        ctx.strokeStyle = sparkColor;
        ctx.globalAlpha = 1 - progress;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        return true;
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    const onClick = (e: MouseEvent) => {
      const now = performance.now();
      const count = 8;
      for (let i = 0; i < count; i++) {
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle: (Math.PI * 2 * i) / count + Math.PI / 8,
          start: now,
        });
      }
    };
    window.addEventListener("click", onClick);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("click", onClick);
      cancelAnimationFrame(raf);
    };
  }, [clickSparks, theme]);

  if (!clickSparks) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
