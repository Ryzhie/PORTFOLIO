"use client";

import { useEffect, useRef } from "react";
import "./shelf.css";

/**
 * A certificate as a halftone plate: the document is drawn as a dot screen and
 * resolves back into the scan under the cursor.
 *
 * The scan is a real <img> in the server HTML, so the document is there before
 * hydration, for a failed canvas and for anyone who never hovers. The screen is
 * a 2D canvas drawn once per plate when it scrolls into view, at a device pixel
 * ratio capped at 2, with one sampled pixel per cell. Nothing runs per frame:
 * the reveal is a radial mask on an element whose background is the same scan.
 *
 * Coarse pointers and reduced motion never arm the screen at all: the scan is
 * simply the document.
 */

const CELL = 5;
const GAIN = 1.25;
const TAU = Math.PI * 2;

let sampler: CanvasRenderingContext2D | null = null;

function tokenColour(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function screen(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const context = canvas.getContext("2d");
  if (!context || !image.naturalWidth) return;

  if (!sampler) {
    sampler = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  }
  if (!sampler) return;

  const width = canvas.width;
  const height = canvas.height;
  const cols = Math.max(1, Math.round(width / CELL));
  const rows = Math.max(1, Math.round(height / CELL));

  sampler.canvas.width = cols;
  sampler.canvas.height = rows;
  sampler.imageSmoothingQuality = "high";
  sampler.clearRect(0, 0, cols, rows);

  const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const fitted = image.naturalWidth * fit;
  const fittedHeight = image.naturalHeight * fit;
  sampler.drawImage(
    image,
    (width - fitted) / 2 / CELL,
    (height - fittedHeight) / 2 / CELL,
    fitted / CELL,
    fittedHeight / CELL
  );

  let data: Uint8ClampedArray;
  try {
    data = sampler.getImageData(0, 0, cols, rows).data;
  } catch {
    return;
  }

  const dots = new Path2D();
  for (let y = 0; y < rows; y += 1) {
    const shift = y % 2 ? 0.5 : 0;
    for (let x = 0; x < cols; x += 1) {
      const i = (y * cols + x) * 4;
      const luma = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      const coverage = Math.min(1, Math.max(0, (1 - luma) * GAIN) ** 0.92) * (data[i + 3] / 255);
      const radius = Math.sqrt(coverage) * CELL * 0.62;
      if (radius < 0.4) continue;
      const cx = (x + 0.5 + shift) * CELL;
      const cy = (y + 0.5) * CELL;
      dots.moveTo(cx + radius, cy);
      dots.arc(cx, cy, radius, 0, TAU);
    }
  }

  context.fillStyle = tokenColour("--doc-paper", "transparent");
  context.fillRect(0, 0, width, height);
  context.fillStyle = tokenColour("--doc-ink", "currentColor");
  context.fill(dots);
}

export function HalftonePlate({
  thumb,
  alt,
  width,
  height,
}: {
  thumb: string;
  alt: string;
  width: number;
  height: number;
}) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const readyRef = useRef(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!host || !canvas || !image) return;
    if (!canvas.getContext("2d")) return;

    const fine = window.matchMedia("(pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer = 0;

    const paint = () => {
      if (!visible || !fine.matches || still.matches || !readyRef.current) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const box = host.getBoundingClientRect();
      if (!box.width || !box.height) return;
      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);
      screen(canvas, image);
      host.dataset.screen = "true";
    };

    const queue = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 120);
    };

    const retire = () => {
      canvas.width = 1;
      canvas.height = 1;
      delete host.dataset.screen;
    };

    const onImage = () => {
      readyRef.current = true;
      queue();
    };

    if (image.complete && image.naturalWidth) readyRef.current = true;
    else image.addEventListener("load", onImage);

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) queue();
        else retire();
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(host);

    const resize = new ResizeObserver(queue);
    resize.observe(host);

    const media = () => {
      if (fine.matches && !still.matches) queue();
      else retire();
    };
    fine.addEventListener("change", media);
    still.addEventListener("change", media);

    const theme = new MutationObserver(queue);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const move = (event: PointerEvent) => {
      if (!fine.matches || still.matches || host.dataset.screen !== "true") return;
      const box = host.getBoundingClientRect();
      host.style.setProperty("--lx", `${event.clientX - box.left}px`);
      host.style.setProperty("--ly", `${event.clientY - box.top}px`);
      host.dataset.live = "true";
    };
    const leave = () => {
      delete host.dataset.live;
    };

    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerenter", move, { passive: true });
    host.addEventListener("pointerleave", leave, { passive: true });
    host.addEventListener("pointercancel", leave, { passive: true });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      resize.disconnect();
      theme.disconnect();
      fine.removeEventListener("change", media);
      still.removeEventListener("change", media);
      image.removeEventListener("load", onImage);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerenter", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointercancel", leave);
      retire();
    };
  }, []);

  return (
    <span
      ref={hostRef}
      className="plate"
      style={{ ["--plate-image" as string]: `url(${thumb})` }}
    >
      <img
        ref={imageRef}
        src={thumb}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="plate-scan"
      />
      <canvas ref={canvasRef} className="plate-screen" aria-hidden="true" />
      <span className="plate-lens" aria-hidden="true" />
    </span>
  );
}
