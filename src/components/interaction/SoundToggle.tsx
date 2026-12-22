"use client";

import { useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { setPrefs, usePrefs } from "./prefs";
import { setLevel } from "./sound";
import { ElasticSlider } from "./ElasticSlider";

/**
 * Appears in the header after the visitor's first deliberate interaction,
 * because that is the moment sound becomes a choice they can make.
 *
 * The control is now a stepped level rather than an on/off button, so zero is
 * the mute: `prefs.sound` stays the single thing that enables the engine, and
 * `prefs.volume` is where the level sits between mutes.
 */
export function SoundToggle() {
  const prefs = usePrefs();

  useEffect(() => {
    setLevel(prefs.volume);
  }, [prefs.volume]);

  if (!prefs.decided) return null;

  const level = prefs.sound ? prefs.volume : 0;

  return (
    <ElasticSlider
      value={level}
      label="Interface sound"
      onChange={(next) => setPrefs({ volume: next, sound: next > 0 })}
      icon={level > 0 ? <Volume2 size={14} /> : <VolumeX size={14} />}
    />
  );
}
