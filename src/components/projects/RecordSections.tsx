import type { ProjectEntry } from "@/content/projects";
import ScrollStack from "./reactbits/ScrollStack";
import { ScrollStackItem } from "./reactbits/ScrollStack";
import { emphasize } from "@/lib/emphasis";

function PlainList({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-rule">
      {items.map((item, i) => (
        <li
          key={i}
          className="py-2 text-small text-ink-secondary first:pt-0 last:pb-0"
        >
          <span dir="auto" className="wrap-long">
            {emphasize(item)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The written part of a record: what it was for, what happened, what is left.
 * A section exists when the entry has something to put in it. What the record
 * still needs is listed under it: a record being collected reads as open
 * rather than broken.
 */
export function RecordSections({ entry }: { entry: ProjectEntry }) {
  const sections = [
    {
      key: "objective",
      label: "Objective",
      body: entry.motivation ? (
        <p dir="auto" className="max-w-measure wrap-long text-body text-ink md:text-title">
          {emphasize(entry.motivation)}
        </p>
      ) : null,
    },
    {
      key: "background",
      label: "Background",
      body: entry.overview ? (
        <p dir="auto" className="max-w-measure wrap-long text-small text-ink-secondary">
          {emphasize(entry.overview)}
        </p>
      ) : null,
    },
    {
      key: "investigation",
      label: "Investigation",
      body: entry.challenges ? <PlainList items={entry.challenges} /> : null,
    },
    {
      key: "implementation",
      label: "Implementation",
      body: entry.decisions ? <PlainList items={entry.decisions} /> : null,
    },
    {
      key: "reflection",
      label: "Reflection",
      body: entry.lessons ? <PlainList items={entry.lessons} /> : null,
    },
    {
      key: "next",
      label: "Next steps",
      body: entry.nextSteps ? <PlainList items={entry.nextSteps} /> : null,
    },
  ].filter((section) => section.body !== null);

  return (
    <>
      {sections.length > 0 && (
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
      )}
      {entry.needed && entry.needed.length > 0 && (
        <section className="page-section mt-16 pt-8">
          <h2 className="font-mono text-caption uppercase tracking-wide text-ink-muted">
            What the record will need
          </h2>
          <div className="mt-4">
            <PlainList items={entry.needed} />
          </div>
        </section>
      )}
    </>
  );
}
