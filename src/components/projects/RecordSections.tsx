import type { ProjectEntry } from "@/content/projects";
import { FigureCorners } from "./figureCorners";
import { sectionSpecs } from "./RecordRuler";
import type { SectionSpec } from "./RecordRuler";
import ScrollStack from "./reactbits/ScrollStack";
import { ScrollStackItem } from "./reactbits/ScrollStack";
import HalftoneReveal from "@/components/bits/HalftoneReveal";

function SectionHeading({ label }: { label: string }) {
  return (
    <h2 className="font-mono text-caption uppercase tracking-wide text-ink-muted">
      {label}
    </h2>
  );
}

function CountedList({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((item, i) => (
        <li
          key={i}
          className="flex gap-4 py-2 text-small text-ink-secondary first:pt-0 last:pb-0"
        >
          <span aria-hidden="true" className="pt-1 font-mono text-caption text-ink-muted">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span dir="auto" className="wrap-long">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** For lists that are not sequences: no count beside them, since a count
 *  there would be chrome. */
function PlainList({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((item, i) => (
        <li
          key={i}
          dir="auto"
          className="wrap-long py-2 text-small text-ink-secondary first:pt-0 last:pb-0"
        >
          {item}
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
          <div className="relative aspect-square">
            <img
              src={item.src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 block h-full w-full object-cover grayscale"
              decoding="async"
            />
            <HalftoneReveal src={item.src} mode="mono" />
          </div>
          <figcaption dir="auto" className="wrap-long border-t border-rule px-4 py-2 font-mono text-caption uppercase tracking-wide text-ink-muted">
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
  const caption = entry.unfiled?.evidence ?? evidenceCaption[entry.status];
  return (
    <div className="relative flex min-h-44 items-center justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="dither-grid pointer-events-none absolute inset-0 text-ink-muted opacity-20"
      />
      <FigureCorners />
      <p className="relative max-w-brief px-8 py-8 text-center">
        <span className="block font-mono text-caption uppercase tracking-wide text-accent">
          Awaiting evidence
        </span>
        <span className="mt-2 block text-small text-ink-secondary">
          {caption}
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
  // A part the entry has declared but not written yet renders its own line
  // instead of disappearing, so the record reads as open rather than short.
  const unfiled = entry.unfiled?.[spec.key];

  switch (spec.key) {
    case "objective":
      body = entry.motivation ? (
        <p dir="auto" className="max-w-measure wrap-long text-body text-ink md:text-title">
          {entry.motivation}
        </p>
      ) : null;
      break;
    case "background":
      body = entry.overview ? (
        <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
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
    case "results":
      body = unfiled ? (
        <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
          {unfiled}
        </p>
      ) : null;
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

  if (!body && unfiled) {
    body = (
      <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
        {unfiled}
      </p>
    );
  }

  if (!body) return null;

  return (
    <ScrollStackItem>
      <div className="space-y-4">
        <SectionHeading label={spec.label} />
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
      {entry.needed && entry.needed.length > 0 && (
        <ScrollStackItem>
          <div className="space-y-4">
            <SectionHeading label="What this record needs" />
            <PlainList items={entry.needed} />
          </div>
        </ScrollStackItem>
      )}
    </ScrollStack>
  );
}
