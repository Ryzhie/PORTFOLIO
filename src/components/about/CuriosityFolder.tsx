"use client";

import FolderFloat from "@/components/FolderFloat";

const THREADS = [
  "Mechatronics",
  "Electronics design",
  "Local AI models",
  "Theoretical physics",
  "Philosophy of science",
  "Apprenticeships",
];

export function CuriosityFolder() {
  return (
    <div className="mt-8 hidden sm:block">
      <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
        Open threads
      </p>
      <FolderFloat
        items={THREADS}
        label="Curiosity"
        sublabel="six open threads"
        trigger="click"
        width={176}
        height={136}
        spread={150}
        tilt={6}
      />
    </div>
  );
}
