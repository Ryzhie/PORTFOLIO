"use client";

import { CircuitBoard, CodeXml, Cpu, TerminalSquare } from "lucide-react";
import GlassIcons from "@/components/GlassIcons";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

const ITEMS = [
  {
    icon: <TerminalSquare />,
    label: "Arch Linux",
    color: "graphite",
    // The machine the skill names is on the desk; the parts live in the bench
    // entry. A glyph that points is a mention with a link, which is what the
    // filing rule asks of a secondary mention.
    href: "/explorations#desk",
  },
  { icon: <CodeXml />, label: "Python", color: "teal" },
  { icon: <Cpu />, label: "Arduino", color: "purple", href: "/explorations#bench" },
  {
    icon: <CircuitBoard />,
    label: "Raspberry Pi",
    color: "indigo",
    href: "/explorations#bench",
  },
];

export function ToolGlass() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";
  return (
    <GlassIcons
      items={ITEMS}
      size={52}
      columns={4}
      plate="none"
      hover="lift"
      labels="hover"
      intro={false}
      roundness={0.35}
      tint="var(--color-signal)"
      tintOpacity={0.18}
      theme={paper ? "light" : "dark"}
    />
  );
}
