import type { ProjectEntry, RecordSectionKey } from "@/content/projects";

export type SectionKey = RecordSectionKey;

export type SectionState = "on" | "slot" | "off";

export interface SectionSpec {
  key: SectionKey;
  abbr: string;
  label: string;
  state: SectionState;
}

/**
 * The eight-part evidence structure. Every part is accounted for; the ruler
 * marks which parts are on record, which are still to be written, and which
 * this entry simply does not have.
 *
 * A part the entry declares in `unfiled` is a slot, not an absence: the
 * record knows the part exists and has not been written yet.
 */
export function sectionSpecs(entry: ProjectEntry): SectionSpec[] {
  const state = (
    key: SectionKey,
    written: boolean,
  ): SectionState => {
    if (written) return "on";
    return entry.unfiled?.[key] ? "slot" : "off";
  };

  return [
    {
      key: "objective",
      abbr: "OBJ",
      label: "Objective",
      state: state("objective", Boolean(entry.motivation)),
    },
    {
      key: "background",
      abbr: "BKG",
      label: "Background",
      state: state("background", Boolean(entry.overview)),
    },
    {
      key: "investigation",
      abbr: "INV",
      label: "Investigation",
      state: state(
        "investigation",
        Boolean(entry.challenges && entry.challenges.length > 0),
      ),
    },
    {
      key: "implementation",
      abbr: "IMP",
      label: "Implementation",
      state: state(
        "implementation",
        Boolean(entry.decisions && entry.decisions.length > 0),
      ),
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
      state: state("results", false),
    },
    {
      key: "reflection",
      abbr: "RFL",
      label: "Reflection",
      state: state(
        "reflection",
        Boolean(entry.lessons && entry.lessons.length > 0),
      ),
    },
    {
      key: "next",
      abbr: "NXT",
      label: "Next steps",
      state: state(
        "next",
        Boolean(entry.nextSteps && entry.nextSteps.length > 0),
      ),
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
  // A dimmed 12 px label read 3.49:1 on the dark canvas. The mark beside it
  // already carries the state, so the label only needs to be the quiet one.
  off: "text-ink-muted",
};

export function RecordRuler({ entry }: { entry: ProjectEntry }) {
  const specs = sectionSpecs(entry);
  return (
    <div
      role="img"
      aria-label={`Record structure: ${specs
        .map((s) => `${s.label} — ${s.state === "on" ? "on record" : s.state === "slot" ? "open slot, waiting on detail" : "not on record"}`)
        .join("; ")}`}
    >
      <ul className="flex items-start justify-between gap-1 border-y border-rule py-4">
        {specs.map((s) => (
          <li key={s.key} className="flex flex-col items-center gap-2">
            <span
              aria-hidden="true"
              className={["block h-2 w-2 border", stateMark[s.state]].join(" ")}
            />
            <span
              aria-hidden="true"
              className={["font-mono text-caption tracking-wide", stateLabel[s.state]].join(" ")}
            >
              {s.abbr}
            </span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap justify-end gap-x-8 gap-y-1 pt-2 font-mono text-caption tracking-wide text-ink-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="block h-2 w-2 border border-accent bg-accent" />
          on record
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="block h-2 w-2 border border-rule-strong" />
          waiting on detail
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="block h-2 w-2 border border-transparent" />
          not on record
        </li>
      </ul>
    </div>
  );
}
