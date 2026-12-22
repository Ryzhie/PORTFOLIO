"use client";

import { useEffect, useRef } from "react";
import type { CertificateScan } from "@/content/hobbies";
import { readTokens, watchTheme } from "./tokens";
import "./certificate.css";

const CELL = 3.5; // CSS pixels between dots
const ANGLE = Math.PI / 4; // a 45° screen, the angle a print shop would use

type Grid = { cols: number; rows: number; light: Float32Array; width: number; height: number };

/** Luminance of the scan, sampled on the dot grid, 1 = paper, 0 = ink. */
function sample(image: HTMLImageElement, width: number, height: number): Grid {
  const cols = Math.max(1, Math.ceil(width / CELL));
  const rows = Math.max(1, Math.ceil(height / CELL));
  const buffer = document.createElement("canvas");
  buffer.width = cols;
  buffer.height = rows;
  const context = buffer.getContext("2d", { willReadFrequently: true });
  const light = new Float32Array(cols * rows).fill(1);
  if (!context) return { cols, rows, light, width, height };
  context.drawImage(image, 0, 0, cols, rows);
  const data = context.getImageData(0, 0, cols, rows).data;
  for (let index = 0; index < cols * rows; index += 1) {
    const r = data[index * 4] / 255;
    const g = data[index * 4 + 1] / 255;
    const b = data[index * 4 + 2] / 255;
    light[index] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return { cols, rows, light, width, height };
}

function paint(canvas: HTMLCanvasElement, grid: Grid) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = grid.width;
  const height = grid.height;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));

  const [ink, paper] = readTokens(["--text-ink", "--bg-surface"]);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
  context.fillStyle = ink;

  const reach = Math.ceil(Math.hypot(width, height) / CELL);
  const cos = Math.cos(ANGLE);
  const sin = Math.sin(ANGLE);
  const cx = width / 2;
  const cy = height / 2;

  for (let row = -reach; row <= reach; row += 1) {
    for (let column = -reach; column <= reach; column += 1) {
      const u = column * CELL;
      const v = row * CELL;
      const x = cx + u * cos - v * sin;
      const y = cy + u * sin + v * cos;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const columnIndex = Math.min(grid.cols - 1, Math.floor((x / width) * grid.cols));
      const rowIndex = Math.min(grid.rows - 1, Math.floor((y / height) * grid.rows));
      const lightness = grid.light[rowIndex * grid.cols + columnIndex];
      const radius = CELL * 0.66 * Math.sqrt(Math.max(0, 1 - lightness));
      if (radius < 0.3) continue;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
}

/**
 * A certificate as a halftone plate. The dots are computed from the scan with a
 * real 45° screen, so the plate is the document rather than a picture of one,
 * and the scan itself sits underneath to be revealed by a pointer or a focus.
 */
export function CertificatePlate({ scan }: { scan: CertificateScan }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<Grid | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas) return;

    let cancelled = false;
    const image = new Image();
    image.decoding = "async";

    const rebuild = () => {
      const rect = frame.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      gridRef.current = sample(image, rect.width, rect.height);
      paint(canvas, gridRef.current);
    };

    image.onload = () => {
      if (cancelled) return;
      rebuild();
    };
    image.src = scan.image;

    const unwatch = watchTheme(() => {
      if (gridRef.current) paint(canvas, gridRef.current);
    });

    const observer = new ResizeObserver(() => {
      if (image.complete && image.naturalWidth > 0) rebuild();
    });
    observer.observe(frame);

    const move = (event: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      frame.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      frame.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };
    const leave = () => {
      frame.style.setProperty("--mx", "-999px");
      frame.style.setProperty("--my", "-999px");
    };

    frame.addEventListener("pointermove", move);
    frame.addEventListener("pointerdown", move);
    frame.addEventListener("pointerleave", leave);

    return () => {
      cancelled = true;
      image.onload = null;
      unwatch();
      observer.disconnect();
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerdown", move);
      frame.removeEventListener("pointerleave", leave);
    };
  }, [scan.image]);

  return (
    <figure className="certificate">
      <div ref={frameRef} className="certificate-frame" style={{ aspectRatio: scan.aspect }}>
        <img
          src={scan.image}
          alt={scan.alt}
          className="certificate-scan"
          decoding="async"
        />
        <canvas ref={canvasRef} aria-hidden="true" className="certificate-dots" />
        <a
          href={scan.image}
          target="_blank"
          rel="noreferrer"
          className="certificate-link text-small text-ink"
        >
          Open the scan
        </a>
      </div>
      <figcaption className="border-t border-rule px-4 py-4">
        <p className="text-small text-ink">{scan.award}</p>
        <p className="mt-2 text-caption text-ink-secondary">
          {scan.body}, {scan.date}
        </p>
        <p className="mt-2 text-caption text-ink-muted">{scan.note}</p>
      </figcaption>
    </figure>
  );
}
