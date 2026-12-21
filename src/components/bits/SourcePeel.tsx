"use client";

import { useEffect, useRef, useState } from "react";
import { Code2, X } from "lucide-react";

export function SourcePeel() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const dragging = useRef(false);
  const moved = useRef(false);
  const start = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragging.current = true;
    moved.current = false;
    start.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging.current) return;
    const distance = Math.max(0, event.clientX - start.current.x) + Math.max(0, event.clientY - start.current.y);
    const next = Math.min(1, distance / 300);
    if (next > 0.03) moved.current = true;
    setProgress(next);
    if (next > 0.58) setOpen(true);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    dragging.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (!open && progress < 0.58) setProgress(0);
  };

  return (
    <div className={`source-peel ${open ? "source-peel-open" : ""}`} style={{ "--peel-progress": progress } as React.CSSProperties}>
      {!open && progress > 0 && <div className="source-peel-sheet" aria-hidden="true" style={{ clipPath: `polygon(0 0, ${100 - progress * 42}% 0, 100% ${progress * 42}%, 100% 100%, 0 100%)` }} />}
      <button
        type="button"
        className="source-peel-tab"
        aria-expanded={open}
        aria-label={open ? "Close source code reveal" : "Reveal source code"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onClick={() => { if (moved.current) { moved.current = false; return; } setOpen((value) => !value); }}
      >
        {open ? <X className="h-4 w-4" /> : <><Code2 className="h-4 w-4" /><span>source</span></>}
      </button>
      {open && <div className="source-peel-panel" role="dialog" aria-modal="true" aria-label="Pretend source code view">
        <div className="source-editor-bar"><span><i /> <i /> <i /></span><span>source / living-archive</span><button type="button" onClick={() => setOpen(false)} aria-label="Close source code reveal"><X className="h-4 w-4" /></button></div>
        <div className="source-editor-body"><div className="source-line-numbers">{Array.from({ length: 15 }, (_, index) => <span key={index}>{String(index + 1).padStart(2, "0")}</span>)}</div><pre>{`const archive = {\n  identity: "RYZHE",\n  owner: "Rishi Patel",\n  mode: "still building",\n  interests: [\n    "systems", "writing", "physics",\n    "sound", "curiosity"\n  ],\n\n  // the good stuff is always in motion\n  status: "open to conversation"\n};`}</pre></div>
      </div>
      }
    </div>
  );
}
