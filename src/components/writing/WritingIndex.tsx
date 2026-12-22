import { siteConfig } from "@/content/site";
import type { SearchHit } from "@/lib/writing-search";
import { WritingSearch } from "./WritingSearch";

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

export function WritingIndex({
  hits,
  total,
  query,
}: {
  hits: SearchHit[];
  total: number;
  query: string;
}) {
  return (
    <div>
      <h1 className="display text-mega text-ink">Writing</h1>

      <p className="mt-4 max-w-measure text-small text-ink-secondary">
        {total === 0
          ? "I would rather this page be empty than padded. Everything here is written from my own notes, checked against what I can actually show, and published when it is finished."
          : "Essays and notes, published when they are finished."}
      </p>

      {total === 0 ? (
        <EmptyArchive />
      ) : (
        <WritingSearch hits={hits} total={total} query={query} />
      )}
    </div>
  );
}
