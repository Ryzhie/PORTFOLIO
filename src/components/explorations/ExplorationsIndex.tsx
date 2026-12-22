import {
  explorationStateLabel,
  orderedExplorations,
  type ExplorationEntry,
  type ExplorationState,
} from "@/content/explorations";
import { emphasize } from "@/lib/emphasis";

/**
 * The state a question is in, in one word. It is the only running text on the
 * page that takes the route's hue, so an open question reads as live and a
 * resolved one steps back.
 */
function StateWord({ state }: { state: ExplorationState }) {
  if (state === "open") {
    return (
      <p className="page-chip inline-block w-fit px-2 py-1 text-small">
        {explorationStateLabel[state]}
      </p>
    );
  }

  return (
    <p
      className={`text-small ${state === "parked" ? "text-ink-secondary" : "text-ink-muted"}`}
    >
      {explorationStateLabel[state]}
    </p>
  );
}

/**
 * What exists for an entry. The page says once, at the top, that none of these
 * has an artifact yet; this names the thing that does exist — the machine, the
 * config, the parts on the bench — or links the artifact when there is one.
 */
function WhatExists({ entry }: { entry: ExplorationEntry }) {
  const holding = entry.holding;

  /* A `section` here would make every entry emit a region with the same
     accessible name — "What exists" — and axe fails a page whose landmarks
     repeat a role and name. It is a ledger row inside the entry's article,
     not a region of the page, so it is a plain div and the h3 keeps its id
     for anything that labels against it. */
  return (
    <div className="mt-4 md:mt-8">
      <div className="flex flex-col gap-1 md:flex-row md:gap-x-8">
        <h3
          id={`${entry.slug}-holding`}
          className="text-caption text-ink-muted md:w-32 md:shrink-0 md:pt-1"
        >
          What exists
        </h3>
        <p className="min-w-0 max-w-measure text-body text-ink-secondary">
          {"href" in holding ? (
            <>
              <a href={holding.href} className="link-dotted text-ink">
                {holding.label}
              </a>
              {" — "}
              {holding.detail}
            </>
          ) : (
            holding.have
          )}
        </p>
      </div>
    </div>
  );
}

const ROWS = [
  { key: "tried", label: "Tried" },
  { key: "found", label: "Found" },
  { key: "open", label: "Still loose" },
] as const;

/**
 * One question, set as a page of a notebook: the margin carries the state, the
 * date and the bench; the record runs in the wider column beside it. Every
 * label sits on the same rail, so the page scans as a ruled ledger rather than
 * a stack of cards.
 */
function NotebookPage({ entry }: { entry: ExplorationEntry }) {
  return (
    <article
      id={entry.slug}
      className="relative border-b border-rule py-8 md:py-16"
      aria-labelledby={`${entry.slug}-question`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:gap-x-8">
        <div className="flex flex-wrap items-baseline gap-x-4 md:w-32 md:shrink-0 md:flex-col md:items-start md:gap-y-1">
          <StateWord state={entry.state} />
          <span className="font-mono text-caption text-ink-muted">
            {entry.since}
          </span>
          <span className="wrap-long basis-full text-caption text-ink-muted md:basis-auto md:pt-2">
            {entry.on}
          </span>
        </div>

        <h2
          id={`${entry.slug}-question`}
          className="display sw-arrive min-w-0 max-w-brief text-title text-ink md:text-heading"
        >
          {emphasize(entry.question)}
        </h2>
      </div>

      <WhatExists entry={entry} />

      <dl className="mt-4 flex flex-col gap-4 border-t border-rule pt-4 md:mt-8 md:pt-8">
        {ROWS.map((row) => (
          <div key={row.key} className="flex flex-col gap-1 md:flex-row md:gap-x-8">
            <dt className="text-caption text-ink-muted md:w-32 md:shrink-0 md:pt-1">
              {row.label}
            </dt>
            <dd className="min-w-0 max-w-measure">
              <ul className="flex flex-col gap-2 text-body text-ink-secondary">
                {entry[row.key].map((line) => (
                  <li key={line} className="wrap-long">
                    {emphasize(line)}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/** The page title and the note that opens the register. */
export function ExplorationsHeader() {
  return (
    <header className="pb-8 md:pb-16">
      <h1 className="display text-display page-ink">Explorations</h1>
      <p className="mt-4 max-w-measure text-body text-ink-secondary">
        Things I have taken to a bench to find out. Each entry keeps the
        question it started from, what was tried, what came back, and what is
        still loose.
      </p>
    </header>
  );
}

/** The register itself: every entry is open on the page. */
export function ExplorationsEntries() {
  const entries = orderedExplorations();

  return (
    <>
      {entries.length === 0 ? (
        <p className="border-t border-rule pt-8 text-small text-ink-secondary">
          Nothing on the bench right now. An entry appears here once there is
          something to report, so a short list is the honest one.
        </p>
      ) : (
        <ul
          className="border-t"
          style={{
            borderTopColor: "var(--page-hue)",
            borderTopWidth: "4px",
          }}
        >
          {entries.map((entry) => (
            <li key={entry.slug}>
              <NotebookPage entry={entry} />
            </li>
          ))}
        </ul>
      )}

      <p className="pt-4 text-caption text-ink-muted">
        Entries get amended when a result changes. The questions that are still
        loose are the ones worth asking me about.
      </p>
    </>
  );
}

/**
 * The index. Every entry is open on the page: a question earns its place by
 * having a record behind it, and a record folded away is one nobody reads at
 * the bench. Open questions lead, so the page opens on what is still being
 * turned over rather than on what has been settled.
 */
export function ExplorationsIndex() {
  return (
    <div>
      <ExplorationsHeader />
      <ExplorationsEntries />
    </div>
  );
}
