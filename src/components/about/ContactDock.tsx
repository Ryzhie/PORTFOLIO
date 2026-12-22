"use client";

import Dock from "@/components/Dock";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { siteConfig } from "@/content/site";

/* One glyph per contact route, in the order `siteConfig.links` lists them.
   A label missing here falls back to its initial rather than a dot, so a new
   route still reads as a control. */
const glyphs: Record<string, string> = {
  Email: "@",
  GitHub: "G",
  LinkedIn: "in",
  Medium: "M",
  Instagram: "Ig",
  X: "X",
  Spotify: "Sp",
};

export function ContactDock() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";
  const items = siteConfig.links.map((link, i) => ({
    icon: (
      <span className="font-mono tracking-tight" aria-hidden="true">
        {glyphs[link.label] ?? link.label.slice(0, 1)}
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
        baseItemSize={34}
        gap={6}
        magnification={64}
        accentColor="var(--color-signal)"
      />
    </div>
  );
}
