"use client";

import { SquishSwitch } from "@/components/interaction/SquishSwitch";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

/**
 * The specimen strip's interactive bits.
 *
 * The strip is a static gallery of the skeleton's pieces, and two of those
 * pieces are controls: the theme switch and the send key. This file mounts
 * them live so the board's tiles operate, not just draw.
 */

export function ThemeSwitchRow() {
  const { theme, setTheme } = useExperienceSettings();

  return (
    <div className="flex flex-wrap items-center gap-16">
      <div className="flex items-center gap-4">
        <span className="text-caption text-ink-muted">Theme</span>
        <SquishSwitch
          checked={theme === "paper"}
          onChange={(paper) => setTheme(paper ? "paper" : "dark")}
          label="Paper theme"
        />
      </div>
      <p className="font-mono text-caption text-ink-muted">
        SKELETON: theme control — the SquishSwitch, live
      </p>
    </div>
  );
}
