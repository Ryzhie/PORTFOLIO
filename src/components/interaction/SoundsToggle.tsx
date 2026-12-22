"use client";

import { setPrefs, usePrefs } from "./prefs";
import { SquishSwitch } from "./SquishSwitch";

/**
 * On or off, and nothing else. The cue bus sits at a fixed quiet gain, so
 * there is no level to expose: a visitor who does not want the clicks turns
 * them off here, beside the motion and shortcut switches.
 */
export function SoundsToggle() {
  const prefs = usePrefs();

  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-caption text-ink-muted">Sounds</span>
      <SquishSwitch
        checked={prefs.sound}
        onChange={(next) => setPrefs({ sound: next, decided: true })}
        label="Interface sound"
      />
    </span>
  );
}
