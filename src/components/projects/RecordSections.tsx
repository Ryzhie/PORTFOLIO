import type { ProjectEntry } from "@/content/projects";
import ScrollStack from "./reactbits/ScrollStack";
import { ScrollStackItem } from "./reactbits/ScrollStack";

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

/**
 * The written part of a record: what it was for, what happened, what is left.
 * A section exists when the entry has something to put in it. A part the entry
 * explicitly declares as not yet written renders that line instead of vanishing,
 * and what the record still needs is listed under it: a record being collected
 * reads as open rather than broken.
 */
export function RecordSections({ entry }: { entry: ProjectEntry }) {
  const unfiled = (key: Parameters<typeof String>[0] extends never ? never : keyof NonNullable<ProjectEntry["unfiled"]>) => {
    const line = entry.unfiled?.[key];
    return line ? (
      <p dir="auto" className="max-w-measure wrap-long text-small text-ink-muted">
        {line}
      </p>
    ) : null;
  };
  const sections = [
    {
      key: "objective",
      label: "Objective",
      body: entry.motivation ? (
        <p dir="auto" className="max-w-measure wrap-long text-body text-ink md:text-title">
          {entry.motivation}
        </p>
      ) : unfiled("objective"),
    },
    {
      key: "background",
      label: "Background",
      body: entry.overview ? (
        <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
          {entry.overview}
        </p>
      ) : unfiled("background"),
    },
    {
      key: "investigation",
      label: "Investigation",
      body: entry.challenges ? <CountedList items={entry.challenges} /> : unfiled("investigation"),
    },
    {
      key: "implementation",
      label: "Implementation",
      body: entry.decisions ? <CountedList items={entry.decisions} /> : unfiled("implementation"),
    },
    {
      key: "reflection",
      label: "Reflection",
      body: entry.lessons ? <CountedList items={entry.lessons} /> : unfiled("reflection"),
    },
    {
      key: "next",
      label: "Next steps",
      body: entry.nextSteps ? <CountedList items={entry.nextSteps} /> : unfiled("next"),
    },
  ].filter((section) => section.body !== null);

  return (
    <>
    <ScrollStack
      useWindowScroll
      stackPosition="14%"
      itemDistance={70}
      itemStackDistance={18}
      dimAmount={0.3}
    >
      {sections.map((section) => (
        <ScrollStackItem key={section.key}>
          <div className="space-y-4">
            <h2 className="font-mono text-caption uppercase tracking-wide text-ink-muted">
              {section.label}
            </h2>
            {section.body}
          </div>
        </ScrollStackItem>
      ))}
    </ScrollStack>
    {entry.needed && entry.needed.length > 0 && (
      <section className="mt-16 border-t border-rule pt-8">
        <h2 className="font-mono text-caption uppercase tracking-wide text-ink-muted">
          What this record needs
        </h2>
        <div className="mt-4">
          <CountedList items={entry.needed} />
        </div>
      </section>
    )}
    </>
  );
}
