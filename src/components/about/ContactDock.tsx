"use client";

import Dock from "@/components/Dock";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { siteConfig } from "@/content/site";

const glyphs = ["@", "GH", "in", "M"];

export function ContactDock() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";
  const items = siteConfig.links.map((link, i) => ({
    icon: (
      <span className="font-mono tracking-tight" aria-hidden="true">
        {glyphs[i] ?? "·"}
      </span>
    ),
    label: `${link.label} — ${link.value}`,
    onClick: () => {
      if (link.href.startsWith("http")) {
        window.open(link.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = link.href;
      }
    },
  }));

  return (
    <div className="relative h-31 w-full overflow-x-clip">
      <Dock
        items={items}
        position="bottom"
        theme={paper ? "light" : "dark"}
        baseItemSize={44}
        magnification={64}
        accentColor="var(--color-signal)"
      />
    </div>
  );
}
