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
 * A section only exists when the entry has something to put in it — there are
 * no placeholders for parts that were never written.
 */
export function RecordSections({ entry }: { entry: ProjectEntry }) {
  const sections = [
    {
      key: "objective",
      label: "Objective",
      body: entry.motivation ? (
        <p dir="auto" className="max-w-measure wrap-long text-body text-ink md:text-title">
          {entry.motivation}
        </p>
      ) : null,
    },
    {
      key: "background",
      label: "Background",
      body: entry.overview ? (
        <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
          {entry.overview}
        </p>
      ) : null,
    },
    {
      key: "investigation",
      label: "Investigation",
      body: entry.challenges ? <CountedList items={entry.challenges} /> : null,
    },
    {
      key: "implementation",
      label: "Implementation",
      body: entry.decisions ? <CountedList items={entry.decisions} /> : null,
    },
    {
      key: "reflection",
      label: "Reflection",
      body: entry.lessons ? <CountedList items={entry.lessons} /> : null,
    },
    {
      key: "next",
      label: "Next steps",
      body: entry.nextSteps ? <CountedList items={entry.nextSteps} /> : null,
    },
  ].filter((section) => section.body !== null);

  return (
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
  );
}
