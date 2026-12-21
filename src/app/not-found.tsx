"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

export default function NotFound() {
  const [caught, setCaught] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const { playTick } = useExperienceSettings();

  const dodge = () => {
    playTick(620, 0.025);
    if (typeof navigator !== "undefined") navigator.vibrate?.(8);
    setPosition({ x: Math.round((Math.random() - 0.5) * 150), y: Math.round((Math.random() - 0.5) * 90) });
  };

  return (
    <main className="mx-auto flex min-h-[70svh] max-w-[820px] items-center px-6 py-16 md:px-10">
      <div className="w-full border border-rule p-7 sm:p-12">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">404 / misplaced fragment</p>
        <h1 className="mt-5 font-serif text-6xl tracking-tight text-ink">Not here.</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-secondary">This part of the archive has drifted out of range. Try catching the small signal, or return to the index.</p>
        <div className="relative mt-12 h-28 border-y border-rule bg-surface/40">
          <button type="button" onClick={() => { setCaught(true); playTick(880, 0.08); }} onMouseEnter={dodge} onFocus={dodge} style={{ transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))` }} className={`absolute left-1/2 top-1/2 border border-accent px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-accent transition-transform ${caught ? "opacity-50" : ""}`} disabled={caught}>
            {caught ? "Caught." : "Catch me"}
          </button>
        </div>
        <Link href="/" className="mt-7 inline-flex items-center gap-2 border-b border-rule pb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink hover:border-accent hover:text-accent">Return home <ArrowUpRight className="h-3.5 w-3.5" /></Link>
      </div>
    </main>
  );
}
