"use client";

import { useExperienceSettings } from "./ExperienceSettingsProvider";
import { SquishSwitch } from "./interaction/SquishSwitch";

const STATE_NAME = { dark: "Dark", paper: "Paper" } as const;

/**
 * The theme switch in the rail's foot cluster, above "Write to me" — the spot
 * Rishi marked on the live site on 27 Dec ("put the theme toggle here not in
 * the middle"). His word supersedes the dock law's placement for the wide
 * screen: the dock trigger stands down at ≥1200 and this switch is the theme
 * control, direct rather than behind a panel.
 *
 * Material: Instrument (the brand's own SquishSwitch at 64×28 — smaller and
 * centred, Rishi's 28 Dec call). State is visible in the control itself: thumb position and
 * the paper-state accent on the thumb (A12-A5). Focus is the site's own
 * :focus-visible ring. Idle cost is zero: the switch's rAF loop stops at rest
 * and never runs at all under reduced motion.
 */
export function RailTheme() {
  const { theme, setTheme } = useExperienceSettings();
  return (
    <div className="rail-theme">
      <SquishSwitch
        checked={theme === "paper"}
        onChange={(paper) => setTheme(paper ? "paper" : "dark")}
        label={`Theme: ${STATE_NAME[theme]}`}
        width={64}
        height={28}
      />
    </div>
  );
}
