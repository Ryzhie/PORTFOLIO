import Link from "next/link";
import { siteConfig } from "@/content/site";
import { formatDay } from "@/lib/dates";
import {
  readingMinutes,
  writingKindLabel,
  writingKinds,
  type WritingEntry,
  type WritingKind,
} from "@/content/writing";

const STANDARD = [
  {
    title: "Finished",
    text: "A piece appears here when it is done.",
  },
  {
    title: "Checkable",
    text: "Every claim says how far it got: achieved, ongoing, or still being tested.",
  },
  {
    title: "Mine",
    text: "Written from my own notes and my own mistakes.",
  },
];

function countLabel(count: number) {
  return `${count} ${count === 1 ? "entry" : "entries"}`;
}

function LeadEntry({ entry }: { entry: WritingEntry }) {
  return (
    <Link href={`/writing/${entry.slug}`} className="group block">
      <h2
        dir="auto"
        className="display wrap-long text-display text-ink underline decoration-transparent decoration-1 underline-offset-4 transition-colors group-hover:text-accent group-hover:decoration-accent"
      >
        {entry.title}
      </h2>

      <p dir="auto" className="mt-4 max-w-brief wrap-long text-small text-ink-secondary">
        {entry.excerpt}
      </p>

      <p className="mt-4 text-caption text-ink-secondary">
        <time dateTime={entry.dateISO}>{formatDay(entry.dateISO)}</time>.{" "}
        {readingMinutes(entry)} min read.{" "}
        {entry.firstEntry ? "First entry." : `${entry.topic}.`}
      </p>
    </Link>
  );
}

function EntryRow({ entry }: { entry: WritingEntry }) {
  return (
    <Link
      href={`/writing/${entry.slug}`}
      className="group flex flex-col gap-4 border-t border-rule py-8 md:flex-row md:gap-8"
    >
      <div className="text-caption text-ink-secondary md:w-32 md:shrink-0">
        <time className="block" dateTime={entry.dateISO}>
          {formatDay(entry.dateISO)}
        </time>
        <span className="mt-1 block">{writingKindLabel[entry.kind]}</span>
      </div>

      <div>
        <h3
          dir="auto"
          className="display wrap-long text-title text-ink transition-colors group-hover:text-accent"
        >
          {entry.title}
        </h3>
        <p dir="auto" className="mt-2 max-w-measure wrap-long text-small text-ink-secondary">
          {entry.excerpt}
        </p>
        <p className="mt-4 text-caption text-ink-secondary">
          {readingMinutes(entry)} min read. {entry.topic}.
        </p>
      </div>
    </Link>
  );
}

function EmptyArchive() {
  const email = siteConfig.links.find((link) => link.label === "Email");

  return (
    <div className="mt-16 border-t border-rule pt-8">
      <p className="text-small text-ink">What gets published here</p>

      <dl className="mt-8 space-y-8">
        {STANDARD.map((rule) => (
          <div key={rule.title} className="flex flex-col gap-1 md:flex-row md:gap-8">
            <dt className="text-small text-ink md:w-48 md:shrink-0">{rule.title}</dt>
            <dd className="max-w-brief text-small text-ink-secondary">
              {rule.text}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 max-w-brief text-small text-ink-secondary">
        Nothing has met that bar. If you would rather argue with something
        before it is written down, the inbox is open.
      </p>

      {email && (
        <a
          href={email.href}
          className="mt-4 inline-block break-words text-small text-ink underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          {email.value}
        </a>
      )}
    </div>
  );
}

export function WritingIndex({ entries }: { entries: WritingEntry[] }) {
  const kinds = writingKinds(entries);
  const grouped = kinds.length > 1;

  return (
    <div>
      <h1 className="display text-mega text-ink">
        Writing
      </h1>

      <p className="mt-4 max-w-measure text-small text-ink-secondary">
        {entries.length === 0
          ? "I would rather this page be empty than padded. Everything here is written from my own notes, checked against what I can actually show, and published when it is finished."
          : "Essays and notes, published when they are finished."}
      </p>

      {entries.length === 0 && <EmptyArchive />}

      {entries.length === 1 && (
        <div className="mt-16 border-t border-rule pt-8">
          <LeadEntry entry={entries[0]} />
        </div>
      )}

      {entries.length > 1 && (
        <div className="mt-16">
          {grouped
            ? kinds.map((kind: WritingKind) => (
                <section key={kind} className="mb-16 last:mb-0">
                  <h2 className="text-small text-ink">
                    {writingKindLabel[kind]}s
                  </h2>
                  <div className="mt-4">
                    {entries
                      .filter((entry) => entry.kind === kind)
                      .map((entry) => (
                        <EntryRow key={entry.slug} entry={entry} />
                      ))}
                  </div>
                </section>
              ))
            : entries.map((entry) => (
                <EntryRow key={entry.slug} entry={entry} />
              ))}
        </div>
      )}

      {entries.length > 1 && (
        <p className="mt-16 border-t border-rule pt-4 text-caption text-ink-secondary">
          {countLabel(entries.length)}. Newest first. Last entry{" "}
          {formatDay(entries[0].dateISO)}.
        </p>
      )}
    </div>
  );
}
