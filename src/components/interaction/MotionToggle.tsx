"use client";

import { setPrefs, useMedia, usePrefs } from "./prefs";
import { SquishSwitch } from "./SquishSwitch";

/** The hard kill switch: one control that stops sound, sparks and the page turn. */
export function MotionToggle() {
  const prefs = usePrefs();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const on = !prefs.calm && !reduced;

  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-caption text-ink-muted">
        {reduced ? "Motion (set by your system)" : "Motion"}
      </span>
      <SquishSwitch
        checked={on}
        disabled={reduced}
        onChange={(next) => setPrefs({ calm: !next })}
        label={reduced ? "Motion reduced by your system setting" : "Interface motion"}
      />
    </span>
  );
}
