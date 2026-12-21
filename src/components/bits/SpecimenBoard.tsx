"use client";

import { useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Move } from "lucide-react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";

interface SpecimenCard {
  id: string;
  tag: string;
  title: string;
  caption: string;
  year: string;
  x: number;
  y: number;
  rotate: number;
  pattern: "dots" | "grid" | "lines" | "bars";
}

const SPECIMENS: SpecimenCard[] = [
  {
    id: "linux",
    tag: "SYSTEMS",
    title: "Arch & Linux",
    caption: "OS configuration & daily tinkering",
    year: "2026",
    x: 42,
    y: 26,
    rotate: -3.5,
    pattern: "grid",
  },
  {
    id: "cube",
    tag: "BENCHMARK",
    title: "15.876s PB",
    caption: "3×3 Rubik’s Cube · typically sub-30s",
    year: "3×3",
    x: 262,
    y: 20,
    rotate: 2.5,
    pattern: "bars",
  },
  {
    id: "electronics",
    tag: "HARDWARE",
    title: "Motors & MCUs",
    caption: "Arduino, Pi, steppers, buck converters",
    year: "LAB",
    x: 486,
    y: 30,
    rotate: -2,
    pattern: "dots",
  },
  {
    id: "guitar",
    tag: "SOUND",
    title: "Guitar",
    caption: "Mostly self-taught · learning by ear",
    year: "SIDE",
    x: 68,
    y: 214,
    rotate: 2,
    pattern: "lines",
  },
  {
    id: "kindle",
    tag: "MODS",
    title: "Jailbroken Kindle",
    caption: "Reading, device tweaking & curiosity",
    year: "EXP",
    x: 292,
    y: 212,
    rotate: -2.5,
    pattern: "grid",
  },
  {
    id: "sketch",
    tag: "VISUAL",
    title: "Sketching & Media",
    caption: "Add real scans/photos here later",
    year: "SLOT",
    x: 506,
    y: 218,
    rotate: 3,
    pattern: "dots",
  },
];

function PatternArt({ pattern }: { pattern: SpecimenCard["pattern"] }) {
  if (pattern === "grid") {
    return (
      <div
        className="h-full w-full opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(var(--border-strong) 1px, transparent 1px), linear-gradient(90deg, var(--border-strong) 1px, transparent 1px)",
          backgroundSize: "12px 12px",
        }}
      />
    );
  }
  if (pattern === "bars") {
    return (
      <div className="flex h-full w-full items-center justify-center gap-1.5 p-3">
        {[1, 2, 3].map((col) => (
          <div key={col} className="grid grid-rows-3 gap-1">
            {[1, 2, 3].map((row) => (
              <span
                key={row}
                className={`h-3.5 w-3.5 border border-rule-strong ${
                  (col + row) % 3 === 0 ? "bg-accent/80" : "bg-surface-hover"
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (pattern === "lines") {
    return (
      <div
        className="h-full w-full opacity-65"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 9px, var(--border-strong) 9px, var(--border-strong) 10px)",
        }}
      />
    );
  }
  return (
    <div
      className="h-full w-full opacity-70"
      style={{
        backgroundImage: "radial-gradient(var(--border-strong) 1.25px, transparent 1.25px)",
        backgroundSize: "8px 8px",
      }}
    />
  );
}

/**
 * Tactile draggable & zoomable specimen board inspired by matthewtrent.me's Polaroid corkboard.
 * Uses honest typographic placeholder specimens ready to be swapped with real photos/sketches later.
 */
export function SpecimenBoard() {
  const { playTick } = useExperienceSettings();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(0.95);
  const [dragging, setDragging] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setOffset({
      x: Math.max(-220, Math.min(220, dragStartRef.current.ox + (e.clientX - dragStartRef.current.x))),
      y: Math.max(-140, Math.min(140, dragStartRef.current.oy + (e.clientY - dragStartRef.current.y))),
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const reset = () => {
    playTick(500, 0.025);
    setOffset({ x: 0, y: 0 });
    setScale(0.95);
    setFocusedId(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <Move className="h-3 w-3 text-accent" />
          {expanded ? "Archive Canvas" : "Specimen Board"} — drag to pan · tap a card
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playTick(560, 0.02);
              setScale((s) => Math.max(0.7, Number((s - 0.1).toFixed(2))));
            }}
            aria-label="Zoom out specimen board"
            className="flex h-6 w-6 items-center justify-center rule-all bg-surface hover:text-ink"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button type="button" onClick={() => setExpanded((value) => !value)} className="ml-1 rule-all px-2 py-1 text-[9px] hover:border-accent">
            {expanded ? "Collapse" : "Expand"}
          </button>
          <span className="w-11 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => {
              playTick(640, 0.02);
              setScale((s) => Math.min(1.25, Number((s + 0.1).toFixed(2))));
            }}
            aria-label="Zoom in specimen board"
            className="flex h-6 w-6 items-center justify-center rule-all bg-surface hover:text-ink"
          >
            <Plus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset specimen board view"
            className="ml-1 flex h-6 w-6 items-center justify-center rule-all bg-surface hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className={`relative ${expanded ? "h-[680px]" : "h-[425px]"} w-full overflow-hidden rule-all specimen-board-bg select-none touch-none transition-[height] duration-500 ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Subtle inner bevel shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_2px_18px_rgba(0,0,0,0.22)]"
        />

        {/* Pannable & zoomable canvas */}
        <div
          className="relative h-full w-full origin-center transition-transform duration-100 ease-out"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        >
          {SPECIMENS.map((card) => {
            const isFocused = focusedId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playTick(680, 0.025);
                  setFocusedId(isFocused ? null : card.id);
                }}
                style={{
                  left: `${card.x}px`,
                  top: `${card.y}px`,
                  transform: `rotate(${isFocused ? 0 : card.rotate}deg) scale(${isFocused ? 1.07 : 1})`,
                  zIndex: isFocused ? 20 : 1,
                }}
                className="group absolute w-[178px] border border-rule-strong bg-surface p-2.5 pb-3 text-left shadow-[0_10px_24px_rgba(0,0,0,0.28)] transition-all duration-200 hover:z-20 hover:border-accent"
              >
                {/* Masking tape strip */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2.5 left-1/2 h-3.5 w-11 -translate-x-1/2 -rotate-1 bg-accent/25 backdrop-blur-[1px]"
                />
                <div className="relative h-20 w-full overflow-hidden border border-rule bg-surface-elevated">
                  <PatternArt pattern={card.pattern} />
                  <span className="absolute bottom-1.5 left-1.5 bg-canvas/85 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-accent">
                    {card.tag}
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="font-serif text-lg leading-none text-ink">
                    {card.title}
                  </span>
                  <span className="font-mono text-[9px] text-ink-muted">
                    {card.year}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                  {card.caption}
                </p>
              </button>
            );
          })}
        </div>

        {/* Bottom-right editable note */}
        <span className="pointer-events-none absolute bottom-2 right-3 z-20 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted bg-canvas/80 px-2 py-0.5 rule-all">
          Editable slots · add real photos later
        </span>
      </div>
    </div>
  );
}
