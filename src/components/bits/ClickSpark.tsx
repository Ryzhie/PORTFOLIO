"use client";

import { useEffect, useRef } from "react";
import { useMedia, usePrefs } from "../interaction/prefs";

interface Spark {
  x: number;
  y: number;
  angle: number;
  start: number;
}

const DURATION = 340;
const COUNT = 6;
const TRAVEL = 20;

/**
 * Click spark (React Bits): a low-density burst on a deliberate click,
 * pointer-fine only, and never on a control that is about to navigate.
 */
export function ClickSpark() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparks = useRef<Spark[]>([]);
  const { calm } = usePrefs();
  const fine = useMedia("(pointer: fine) and (hover: hover)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const on = fine && !reduced && !calm;

  useEffect(() => {
    if (!on) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    /* The backing store is viewport-sized and only exists to hold a burst.
       Allocating it on mount put a 5–22 MB canvas on the hydration task for a
       layer that is empty until the visitor clicks; it is sized on the first
       click instead. */
    let sized = false;
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sized = true;
    };

    let frame = 0;
    let ink = "currentColor";
    const readInk = () => {
      const value = getComputedStyle(document.documentElement).getPropertyValue("--color-signal");
      if (value) ink = value.trim();
    };
    readInk();

    const render = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      sparks.current = sparks.current.filter((spark) => {
        const progress = (now - spark.start) / DURATION;
        if (progress >= 1) return false;
        const ease = 1 - Math.pow(1 - progress, 3);
        const distance = ease * TRAVEL;
        const length = (1 - ease) * 5;
        const cos = Math.cos(spark.angle);
        const sin = Math.sin(spark.angle);
        ctx.strokeStyle = ink;
        ctx.globalAlpha = (1 - progress) * 0.75;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(spark.x + cos * distance, spark.y + sin * distance);
        ctx.lineTo(spark.x + cos * (distance + length), spark.y + sin * (distance + length));
        ctx.stroke();
        return true;
      });
      ctx.globalAlpha = 1;
      frame = sparks.current.length ? requestAnimationFrame(render) : 0;
    };

    const onClick = (event: MouseEvent) => {
      const node = event.target as Element | null;
      if (!node || typeof node.closest !== "function") return;
      if (node.closest("a[href], button, [role='button'], input, select, textarea, summary")) return;
      if (!sized) resize();
      const now = performance.now();
      for (let i = 0; i < COUNT; i += 1) {
        sparks.current.push({
          x: event.clientX,
          y: event.clientY,
          angle: (Math.PI * 2 * i) / COUNT + Math.PI / 7,
          start: now,
        });
      }
      if (!frame) frame = requestAnimationFrame(render);
    };

    const onResize = () => {
      if (sized) resize();
      readInk();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("click", onClick);
      if (frame) cancelAnimationFrame(frame);
      sparks.current = [];
    };
  }, [on]);

  if (!on) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-70" />;
}
