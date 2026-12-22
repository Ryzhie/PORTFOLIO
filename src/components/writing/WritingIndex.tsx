import Link from "next/link";
import { siteConfig } from "@/content/site";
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
      <h2 className="display text-[clamp(1.9rem,4.4vw,2.6rem)] text-ink underline decoration-transparent decoration-1 underline-offset-[6px] transition-colors group-hover:text-accent group-hover:decoration-accent">
        {entry.title}
      </h2>

      <p className="mt-4 max-w-[54ch] text-[15px] leading-relaxed text-ink-secondary">
        {entry.excerpt}
      </p>

      <p className="mt-5 text-[12px] text-ink-secondary">
        {entry.date}. {readingMinutes(entry)} min read.{" "}
        {entry.firstEntry ? "First entry." : `${entry.topic}.`}
      </p>
    </Link>
  );
}

function EntryRow({ entry }: { entry: WritingEntry }) {
  return (
    <Link
      href={`/writing/${entry.slug}`}
      className="group grid gap-3 border-t border-rule py-7 md:grid-cols-[8rem_1fr] md:gap-6"
    >
      <div className="text-[12px] text-ink-secondary">
        <span className="block">{entry.date}</span>
        <span className="mt-1 block">{writingKindLabel[entry.kind]}</span>
      </div>

      <div>
        <h3 className="display text-[20px] text-ink transition-colors group-hover:text-accent">
          {entry.title}
        </h3>
        <p className="mt-2 max-w-[58ch] text-[15px] leading-relaxed text-ink-secondary">
          {entry.excerpt}
        </p>
        <p className="mt-3 text-[12px] text-ink-secondary">
          {readingMinutes(entry)} min read. {entry.topic}.
        </p>
      </div>
    </Link>
  );
}

function EmptyArchive() {
  const email = siteConfig.links.find((link) => link.label === "Email");

  return (
    <div className="mt-12 border-t border-rule pt-9">
      <p className="text-[15px] text-ink">What gets published here</p>

      <dl className="mt-7 space-y-6">
        {STANDARD.map((rule) => (
          <div key={rule.title} className="grid gap-1 md:grid-cols-[10rem_1fr] md:gap-6">
            <dt className="text-[15px] text-ink">{rule.title}</dt>
            <dd className="max-w-[52ch] text-[15px] leading-relaxed text-ink-secondary">
              {rule.text}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-10 max-w-[52ch] text-[15px] leading-relaxed text-ink-secondary">
        Nothing has met that bar. If you would rather argue with something
        before it is written down, the inbox is open.
      </p>

      {email && (
        <a
          href={email.href}
          className="mt-4 inline-block text-[15px] text-ink underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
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
      <h1 className="display text-[clamp(2.5rem,7vw,4rem)] text-ink">
        Writing
      </h1>

      <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-ink-secondary">
        {entries.length === 0
          ? "I would rather this page be empty than padded. Everything here is written from my own notes, checked against what I can actually show, and published when it is finished."
          : "Essays and notes, published when they are finished."}
      </p>

      {entries.length === 0 && <EmptyArchive />}

      {entries.length === 1 && (
        <div className="mt-12 border-t border-rule pt-8">
          <LeadEntry entry={entries[0]} />
        </div>
      )}

      {entries.length > 1 && (
        <div className="mt-12">
          {grouped
            ? kinds.map((kind: WritingKind) => (
                <section key={kind} className="mb-12 last:mb-0">
                  <h2 className="text-[15px] text-ink">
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
        <p className="mt-12 border-t border-rule pt-4 text-[12px] text-ink-secondary">
          {countLabel(entries.length)}. Newest first. Last entry{" "}
          {entries[0].date}.
        </p>
      )}
    </div>
  );
}
