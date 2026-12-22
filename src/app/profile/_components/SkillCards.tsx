"use client";

import FlipCard from "@/components/FlipCard";
import { profileData } from "@/content/profile";

const LEVEL_INK: Record<string, string> = {
  Practised: "var(--accent-amber)",
  Familiar: "var(--accent-teal)",
  Exploring: "var(--color-signal)",
};

export function SkillCards() {
  return (
    <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-3">
      {profileData.skills.groups.map((group) => (
        <div key={group.level}>
          <h3 className="text-[17px] text-ink">{group.level}</h3>
          <p className="mt-1 max-w-[26ch] text-[13px] leading-relaxed text-ink-muted">
            {group.meaning}
          </p>
          <div className="mt-5 flex flex-col gap-3">
            {group.items.map((skill) => (
              <FlipCard
                key={skill.name}
                width={240}
                height={98}
                radius={2}
                tilt={false}
                glare={false}
                shadow={false}
                hoverScale={1.01}
                background="var(--bg-surface)"
                color="var(--text-ink)"
                ariaLabel={`${skill.name}. Turn for the level and the evidence behind it.`}
                front={
                  <div className="flex h-full w-full flex-col justify-center gap-2 p-4">
                    <span className="text-[16px] leading-snug text-ink">
                      {skill.name}
                    </span>
                    <span className="text-[11.5px] text-ink-muted opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                      Turn for the level
                    </span>
                  </div>
                }
                back={
                  <div className="flex h-full w-full flex-col justify-between p-4">
                    <span
                      className="text-[11.5px]"
                      style={{ color: LEVEL_INK[group.level] }}
                    >
                      {group.level}
                    </span>
                    <p className="text-[12.5px] leading-relaxed text-ink-secondary">
                      {skill.evidence}
                    </p>
                  </div>
                }
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
