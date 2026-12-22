"use client";

import FolderFloat from "@/components/FolderFloat";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

const THREADS = [
  "Mechatronics",
  "Electronics design",
  "Local AI models",
  "Theoretical physics",
  "Philosophy of science",
  "Apprenticeships",
];

export function CuriosityFolder() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";
  return (
    <div className="mt-10 hidden sm:block">
      <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
        Open threads
      </p>
      <FolderFloat
        items={THREADS}
        label="Curiosity"
        sublabel="six open threads"
        trigger="click"
        width={176}
        height={136}
        spread={150}
        tilt={6}
        folderColor={paper ? "#D9D7CE" : "#26262E"}
        frontColor={paper ? "#E8E6DE" : "#30303A"}
        paperColor={paper ? "#FFFFFF" : "#F2F1ED"}
        itemColor={paper ? "#FFFFFF" : "#F2F1ED"}
        itemTextColor="#12120F"
        labelColor={paper ? "#12120F" : "#F2F1ED"}
      />
    </div>
  );
}
