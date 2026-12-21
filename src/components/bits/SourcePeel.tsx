"use client";

import { useState } from "react";
import { Code2, X } from "lucide-react";

export function SourcePeel() {
  const [open, setOpen] = useState(false);
  return (
    <div className={`source-peel ${open ? "source-peel-open" : ""}`}>
      <button
        type="button"
        className="source-peel-tab"
        aria-expanded={open}
        aria-label={open ? "Close source code reveal" : "Reveal source code"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
      </button>
      <div className="source-peel-panel" aria-hidden={!open}>
        <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.15em] text-ink-muted">
          <span>source / living-archive</span><span>RYZHE</span>
        </div>
        <pre className="font-mono text-[10px] leading-relaxed text-ink-secondary">{`const identity = {\n  name: "Rishi Patel",\n  alias: "RYZHE",\n  status: "still building"\n};`}</pre>
      </div>
    </div>
  );
}
