"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

export function DitherVeil({ children }: { children: React.ReactNode }) {
  const [point, setPoint] = useState({ x: 50, y: 50 });
  return <div className="dither-veil" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPoint({ x: ((e.clientX-r.left)/r.width)*100, y: ((e.clientY-r.top)/r.height)*100 }); }} style={{ "--veil-x": `${point.x}%`, "--veil-y": `${point.y}%` } as React.CSSProperties}>{children}<span aria-hidden="true" /></div>;
}

export function TargetCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  useEffect(() => { const move = (e: PointerEvent) => setPos({ x: e.clientX, y: e.clientY }); addEventListener("pointermove", move, { passive: true }); return () => removeEventListener("pointermove", move); }, []);
  return <span aria-hidden="true" className="target-cursor" style={{ left: pos.x, top: pos.y }} />;
}

export function MagneticButton({ children, className = "", disabled, type = "button", onClick }: { children: React.ReactNode; className?: string; disabled?: boolean; type?: "button" | "submit" | "reset"; onClick?: React.MouseEventHandler<HTMLButtonElement> }) {
  const x = useMotionValue(0); const y = useMotionValue(0); const sx = useSpring(x, { stiffness: 300, damping: 20 }); const sy = useSpring(y, { stiffness: 300, damping: 20 });
  return <motion.button type={type} disabled={disabled} onClick={onClick} className={`magnetic-button ${className}`} style={{ x: sx, y: sy }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX-r.left-r.width/2)*.16); y.set((e.clientY-r.top-r.height/2)*.16); }} onPointerLeave={() => { x.set(0); y.set(0); }}>{children}</motion.button>;
}

export function StarBorder({ children, className = "" }: { children: React.ReactNode; className?: string }) { return <span className={`star-border ${className}`}>{children}</span>; }
