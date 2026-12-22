import type { ProjectEntry } from "@/content/projects";

export type SectionKey =
  | "objective"
  | "background"
  | "investigation"
  | "implementation"
  | "evidence"
  | "results"
  | "reflection"
  | "next";

export type SectionState = "on" | "slot" | "off";

export interface SectionSpec {
  key: SectionKey;
  abbr: string;
  label: string;
  state: SectionState;
}

/**
 * The eight-part evidence structure. Every part is accounted for; the ruler
 * marks which parts are on record, which are open slots, and which this
 * entry simply does not have yet.
 */
export function sectionSpecs(entry: ProjectEntry): SectionSpec[] {
  return [
    {
      key: "objective",
      abbr: "OBJ",
      label: "Objective",
      state: entry.motivation ? "on" : "off",
    },
    {
      key: "background",
      abbr: "BKG",
      label: "Background",
      state: entry.overview ? "on" : "off",
    },
    {
      key: "investigation",
      abbr: "INV",
      label: "Investigation",
      state: entry.challenges && entry.challenges.length > 0 ? "on" : "off",
    },
    {
      key: "implementation",
      abbr: "IMP",
      label: "Implementation",
      state: entry.decisions && entry.decisions.length > 0 ? "on" : "off",
    },
    {
      key: "evidence",
      abbr: "EVD",
      label: "Evidence",
      // The slot is always open: entries without photographs or
      // measurements say so rather than pretend otherwise.
      state: "slot",
    },
    {
      key: "results",
      abbr: "RSL",
      label: "Results",
      state: "off",
    },
    {
      key: "reflection",
      abbr: "RFL",
      label: "Reflection",
      state: entry.lessons && entry.lessons.length > 0 ? "on" : "off",
    },
    {
      key: "next",
      abbr: "NXT",
      label: "Next steps",
      state: entry.nextSteps && entry.nextSteps.length > 0 ? "on" : "off",
    },
  ];
}

const stateMark: Record<SectionState, string> = {
  on: "bg-accent border-accent",
  slot: "border-rule-strong bg-transparent",
  off: "border-transparent bg-transparent",
};

const stateLabel: Record<SectionState, string> = {
  on: "text-ink-secondary",
  slot: "text-accent",
  off: "text-ink-muted opacity-60",
};

export function RecordRuler({ entry }: { entry: ProjectEntry }) {
  const specs = sectionSpecs(entry);
  return (
    <div
      role="img"
      aria-label={`Record structure: ${specs
        .map((s) => `${s.label} — ${s.state === "on" ? "on record" : s.state === "slot" ? "slot open, awaiting evidence" : "not on record"}`)
        .join("; ")}`}
    >
      <ul className="flex items-start justify-between gap-1 border-y border-rule py-3">
        {specs.map((s) => (
          <li key={s.key} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`block h-2 w-2 border ${stateMark[s.state]}`}
            />
            <span
              aria-hidden="true"
              className={`font-mono text-[8.5px] tracking-[0.08em] ${stateLabel[s.state]}`}
            >
              {s.abbr}
            </span>
          </li>
        ))}
      </ul>
      <p
        aria-hidden="true"
        className="pt-1.5 text-right font-mono text-[8.5px] uppercase tracking-[0.1em] text-ink-muted"
      >
        ■ on record · □ awaiting evidence · — not on record
      </p>
    </div>
  );
}
