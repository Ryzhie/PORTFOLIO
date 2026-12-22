"use client";

import { CircuitBoard, CodeXml, Cpu, TerminalSquare } from "lucide-react";
import GlassIcons from "@/components/GlassIcons";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

const ITEMS = [
  { icon: <TerminalSquare />, label: "Arch Linux", color: "graphite" },
  { icon: <CodeXml />, label: "Python", color: "teal" },
  { icon: <Cpu />, label: "Arduino", color: "purple" },
  { icon: <CircuitBoard />, label: "Raspberry Pi", color: "indigo" },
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
      tint={paper ? "#5B4CA8" : "#8A7CD8"}
      tintOpacity={0.18}
      theme={paper ? "light" : "dark"}
    />
  );
}
