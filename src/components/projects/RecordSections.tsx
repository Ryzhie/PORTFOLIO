import type { ProjectEntry } from "@/content/projects";
import { FigureCorners } from "./figureCorners";
import { sectionSpecs } from "./RecordRuler";
import type { SectionSpec } from "./RecordRuler";
import ScrollStack from "./reactbits/ScrollStack";
import { ScrollStackItem } from "./reactbits/ScrollStack";
import HalftoneReveal from "./reactbits/HalftoneReveal";

function specNo(spec: SectionSpec) {
  return sectionOrder.indexOf(spec.key) + 1;
}

const sectionOrder = [
  "objective",
  "background",
  "investigation",
  "implementation",
  "evidence",
  "results",
  "reflection",
  "next",
] as const;

function SectionHeading({ spec }: { spec: SectionSpec }) {
  return (
    <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
      <span className="text-accent" aria-hidden="true">
        §{String(specNo(spec)).padStart(2, "0")}
      </span>{" "}
      {spec.label}
    </h2>
  );
}

function CountedList({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((item, i) => (
        <li
          key={i}
          className="grid grid-cols-[2rem_1fr] gap-3 py-2.5 text-sm leading-relaxed text-ink-secondary first:pt-0 last:pb-0"
        >
          <span aria-hidden="true" className="pt-0.5 font-mono text-[10px] text-ink-muted">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

const evidenceCaption: Record<ProjectEntry["status"], string> = {
  completed:
    "The written account is complete. Photographs and measurements have not been filed with this record yet.",
  ongoing:
    "The entry is still open — no photographs or measurements in this record yet.",
  experimental:
    "Exploratory entry: no photographs or measurements filed yet.",
  planned:
    "Not started. Evidence will appear here once the work produces any.",
};

function EvidencePlates({ entry }: { entry: ProjectEntry }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {entry.evidence?.map((item) => (
        <figure key={item.src} className="figure-frame relative">
          <FigureCorners />
          <div className="aspect-[4/3]">
            <HalftoneReveal
              src={item.src}
              mode="mono"
              inkColor="var(--text-ink)"
              paperColor="var(--bg-canvas)"
              accentColor="var(--accent-teal)"
              className="h-full w-full"
            />
          </div>
          <figcaption className="border-t border-rule px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            {item.caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function EvidenceItem({ entry }: { entry: ProjectEntry }) {
  if (entry.evidence && entry.evidence.length > 0) {
    return <EvidencePlates entry={entry} />;
  }
  return (
    <div className="relative flex min-h-[11rem] items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
      />
      <FigureCorners />
      <p className="relative max-w-[42ch] px-6 py-8 text-center">
        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
          Awaiting evidence
        </span>
        <span className="mt-2 block text-sm leading-relaxed text-ink-secondary">
          {evidenceCaption[entry.status]}
        </span>
      </p>
    </div>
  );
}

function RecordItem({
  spec,
  entry,
}: {
  spec: SectionSpec;
  entry: ProjectEntry;
}) {
  let body: React.ReactNode = null;

  switch (spec.key) {
    case "objective":
      body = entry.motivation ? (
        <p className="max-w-[58ch] text-base leading-[1.6] text-ink md:text-lg">
          {entry.motivation}
        </p>
      ) : null;
      break;
    case "background":
      body = entry.overview ? (
        <p className="max-w-[62ch] text-[15px] leading-[1.7] text-ink-secondary">
          {entry.overview}
        </p>
      ) : null;
      break;
    case "investigation":
      body = entry.challenges ? <CountedList items={entry.challenges} /> : null;
      break;
    case "implementation":
      body = entry.decisions ? <CountedList items={entry.decisions} /> : null;
      break;
    case "evidence":
      body = <EvidenceItem entry={entry} />;
      break;
    case "reflection":
      body = entry.lessons ? <CountedList items={entry.lessons} /> : null;
      break;
    case "next":
      body = entry.nextSteps ? <CountedList items={entry.nextSteps} /> : null;
      break;
    default:
      body = null;
  }

  if (!body) return null;

  return (
    <ScrollStackItem>
      <div className="space-y-4">
        <SectionHeading spec={spec} />
        {body}
      </div>
    </ScrollStackItem>
  );
}

export function RecordSections({ entry }: { entry: ProjectEntry }) {
  const specs = sectionSpecs(entry).filter((spec) => {
    if (spec.state === "slot") return true;
    return spec.state === "on";
  });

  return (
    <ScrollStack
      useWindowScroll
      stackPosition="14%"
      itemDistance={70}
      itemStackDistance={18}
      dimAmount={0.3}
    >
      {specs.map((spec) => (
        <RecordItem key={spec.key} spec={spec} entry={entry} />
      ))}
    </ScrollStack>
  );
}
