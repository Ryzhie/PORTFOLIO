"use client";

import Dock from "@/components/Dock";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { siteConfig } from "@/content/site";

const MARKS: Record<string, string> = {
  Email: "@",
  GitHub: "GH",
  LinkedIn: "in",
  Medium: "M",
};

export function ContactDock() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";

  const items = siteConfig.links.map((link) => ({
    icon: (
      <span className="text-[13px] leading-none" aria-hidden="true">
        {MARKS[link.label] ?? link.label.slice(0, 2)}
      </span>
    ),
    label: link.label,
    onClick: () => {
      if (link.href.startsWith("http")) {
        window.open(link.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = link.href;
      }
    },
  }));

  return (
    <div className="relative mt-10 h-[112px] w-full">
      <Dock
        items={items}
        position="bottom"
        theme={paper ? "light" : "dark"}
        baseItemSize={42}
        panelHeight={58}
        magnification={58}
        roundness={0.28}
        showLabels
        accentColor="var(--color-signal)"
        style={
          {
            "--dock-panel": "var(--bg-surface)",
            "--dock-panel-edge": "var(--border-rule)",
            "--dock-panel-highlight": "transparent",
            "--dock-panel-shadow": "none",
            "--dock-tile": "var(--bg-elevated)",
            "--dock-tile-edge": "var(--border-rule)",
            "--dock-tile-highlight": "transparent",
            "--dock-tile-shadow": "none",
            "--dock-ink": "var(--text-ink)",
            "--dock-label": "var(--bg-elevated)",
            "--dock-label-ink": "var(--text-ink)",
            "--dock-press": "brightness(0.92)",
          } as React.CSSProperties
        }
      />
    </div>
  );
}
