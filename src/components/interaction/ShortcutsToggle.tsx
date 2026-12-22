"use client";

import { setPrefs, usePrefs } from "./prefs";
import { SquishSwitch } from "./SquishSwitch";

/**
 * The off switch for the bare-letter shortcuts. WCAG 2.1.4 wants one, and a
 * visitor who types into a page with a screen reader running is the reason.
 */
export function ShortcutsToggle() {
  const prefs = usePrefs();

  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-caption text-ink-muted">Keyboard shortcuts</span>
      <SquishSwitch
        checked={prefs.keys}
        onChange={(next) => setPrefs({ keys: next })}
        label="Keyboard shortcuts"
      />
    </span>
  );
}
