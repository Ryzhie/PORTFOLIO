"use client";

import { Volume2, VolumeX } from "lucide-react";
import { setPrefs, usePrefs } from "./prefs";

/**
 * Appears in the header after the visitor's first deliberate interaction,
 * because that is the moment sound becomes a choice they can make.
 */
export function SoundToggle() {
  const prefs = usePrefs();
  if (!prefs.decided) return null;

  return (
    <button
      type="button"
      aria-pressed={prefs.sound}
      aria-label={prefs.sound ? "Interface sound on — turn it off" : "Interface sound off — turn it on"}
      onClick={() => setPrefs({ sound: !prefs.sound })}
      className="flex h-7 w-7 items-center justify-center text-ink-muted transition-colors hover:text-ink aria-pressed:text-accent"
    >
      {prefs.sound ? <Volume2 size={14} /> : <VolumeX size={14} />}
    </button>
  );
}
