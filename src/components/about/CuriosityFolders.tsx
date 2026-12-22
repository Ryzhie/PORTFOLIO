"use client";

import FolderFloat from "@/components/FolderFloat";
import { interestsModule } from "@/content/about";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";

const DOC = {
  paper: "#F6F5F1",
  tint: "#EDEBE4",
  ink: "#12120F",
  slip: "#FFFFFF",
};

export function CuriosityFolders() {
  const { theme } = useExperienceSettings();
  const paper = theme === "paper";

  return (
    <div className="mt-10">
      <div className="hidden gap-x-16 gap-y-14 pt-10 sm:grid sm:grid-cols-2">
        {interestsModule.groups.map((group) => (
          <FolderFloat
            key={group.name}
            items={group.items.map((item) => ({
              label: item.label,
              value: item.value,
            }))}
            label={group.name}
            sublabel={group.short}
            trigger="click"
            physics={false}
            width={236}
            height={152}
            radius={4}
            spread={100}
            lift={20}
            tilt={4}
            drift={0.35}
            folderColor={DOC.tint}
            frontColor={DOC.paper}
            paperColor={DOC.slip}
            itemColor={DOC.slip}
            itemTextColor={DOC.ink}
            labelColor={DOC.ink}
            className={paper ? "" : "drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"}
          />
        ))}
      </div>

      <div className="space-y-10 sm:hidden">
        {interestsModule.groups.map((group) => (
          <div key={group.name}>
            <h3 className="text-[16px] text-ink">{group.name}</h3>
            <ul className="mt-2 max-w-[58ch] list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-secondary marker:text-ink-muted">
              {group.items.map((item) => (
                <li key={item.label}>{item.value}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
