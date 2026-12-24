"use client";

import { SquishSwitch } from "@/components/interaction/SquishSwitch";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

/**
 * The skeleton's theme control.
 *
 * The production site keeps its switches in the dock's panel, and the dock is
 * unmounted in this build (no music dock), so the theme switch would otherwise
 * be reachable only by the `t` key. The skeleton mounts one labelled control
 * so the piece Rishi is here to judge — the theme control, the SquishSwitch,
 * the flip between instrument dark and archive paper — is visible and
 * operable on every route, at every width.
 */
export function ThemeControl() {
  const { theme, setTheme } = useExperienceSettings();

  return (
    <div className="skeleton-theme-control" data-skeleton-chrome>
      <span className="font-mono text-caption text-ink-muted">
        SKELETON: theme control
      </span>
      <SquishSwitch
        checked={theme === "paper"}
        onChange={(paper) => setTheme(paper ? "paper" : "dark")}
        label="Paper theme"
      />
    </div>
  );
}
