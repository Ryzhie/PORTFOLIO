"use client";

import Dock from "@/components/Dock";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { siteConfig } from "@/content/site";

const glyphs = ["@", "G", "in", "M"];

export function ContactDock() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";
  const items = siteConfig.links.map((link, i) => ({
    icon: (
      <span className="font-mono tracking-tight" aria-hidden="true">
        {glyphs[i] ?? "·"}
      </span>
    ),
    /* The hover label stays short enough to sit inside a 320px column without
       pushing the page sideways; the address is still the spoken name. */
    label: link.label,
    ariaLabel: `${link.label} — ${link.value}`,
    href: link.href,
    external: link.href.startsWith("http"),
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
