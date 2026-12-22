"use client";

import { formatDay } from "@/lib/dates";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SearchHit, WritingSummary } from "@/lib/writing-search";
import "./WritingSearch.css";

const KIND_LABEL = { article: "Essay", note: "Note" } as const;

/**
 * The filter runs on the server, so the browser never holds the body text of
 * the archive and a search still works with JavaScript off. Here the field
 * only decides when to ask: typing is debounced, the answer arrives as new
 * props, and the count is read off the response rather than guessed.
 */
const COMMIT_DELAY = 160;

/** The matched substrings, marked inside text that keeps its own casing. */
function Highlighted({
  text,
  ranges,
}: {
  text: string;
  ranges: Array<[number, number]>;
}) {
  if (ranges.length === 0) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach(([from, to], index) => {
    if (from > cursor) parts.push(text.slice(cursor, from));
    parts.push(
      <mark key={index} className="writing-search-mark">
        {text.slice(from, to)}
      </mark>
    );
    cursor = to;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));

  return <>{parts}</>;
}

function statusLine(total: number, matches: number, query: string) {
  const term = query.trim();
  if (!term) return total === 1 ? "1 entry in the archive." : `${total} entries in the archive.`;
  if (matches === 0) return `No matches in ${total === 1 ? "1 entry" : `${total} entries`}.`;
  if (matches === total) {
    return total === 1
      ? `1 entry matches “${term}”.`
      : `All ${total} entries match “${term}”.`;
  }
  return `${matches} of ${total} entries match “${term}”.`;
}

function ResultRow({ hit }: { hit: SearchHit }) {
  const { record, titleRanges, snippet } = hit;

  return (
    <a
      href={`/writing/${record.slug}`}
      className="page-row group flex flex-col gap-4 border-t py-8 transition-colors hover:bg-hover md:flex-row md:gap-8"
    >
      <div className="text-caption text-ink-secondary md:w-32 md:shrink-0">
        <span className="block">{record.date}</span>
        <span className="mt-1 block">{KIND_LABEL[record.kind]}</span>
      </div>

      <div>
        <h3 dir="auto" className="page-row-ink display wrap-long text-title text-ink transition-colors">
          <Highlighted text={record.title} ranges={titleRanges} />
        </h3>
        <p dir="auto" className="mt-2 max-w-measure wrap-long text-small text-ink-secondary">
          {record.excerpt}
        </p>
        {snippet && (
          <p dir="auto" className="mt-2 max-w-measure wrap-long text-small text-ink">
            <Highlighted text={snippet.text} ranges={snippet.ranges} />
          </p>
        )}
        <p className="mt-4 text-caption text-ink-secondary">
          <time dateTime={record.date}>{formatDay(record.date)}</time>.{" "}
          {record.minutes} min read. {record.topic}.
        </p>
      </div>
    </a>
  );
}

/** One entry, presented as the piece it is rather than as a row in a list. */
function LeadEntry({ record }: { record: WritingSummary }) {
  return (
    <a href={`/writing/${record.slug}`} className="page-row group block">
      <h2
        dir="auto"
        className="page-row-ink display wrap-long text-display text-ink underline decoration-transparent decoration-1 underline-offset-4 transition-colors"
      >
        {record.title}
      </h2>

      <p dir="auto" className="mt-4 max-w-brief wrap-long text-small text-ink-secondary">
        {record.excerpt}
      </p>

      <p className="mt-4 text-caption text-ink-secondary">
        {record.date}. {record.minutes} min read.{" "}
        <time dateTime={record.date}>{formatDay(record.date)}</time>.{" "}
        {record.firstEntry ? "First entry." : `${record.topic}.`}
      </p>
    </a>
  );
}

function ArchiveIndex({ hits }: { hits: SearchHit[] }) {
  if (hits.length === 1) {
    return (
      <div className="page-section mt-16 pt-8">
        <LeadEntry record={hits[0].record} />
      </div>
    );
  }

  const kinds = Array.from(new Set(hits.map((hit) => hit.record.kind)));
  const grouped = kinds.length > 1;

  return (
    <>
      <div className="mt-8">
        {grouped
          ? kinds.map((kind) => (
              <section key={kind} className="mb-16 last:mb-0">
                <h2 className="text-small text-ink">{KIND_LABEL[kind]}s</h2>
                <div className="mt-4">
                  {hits
                    .filter((hit) => hit.record.kind === kind)
                    .map((hit) => (
                      <ResultRow key={hit.record.slug} hit={hit} />
                    ))}
                </div>
              </section>
            ))
          : hits.map((hit) => <ResultRow key={hit.record.slug} hit={hit} />)}
      </div>

      <p className="page-rule mt-16 border-t pt-4 text-caption text-ink-secondary">
        {hits.length} {hits.length === 1 ? "entry" : "entries"}. Newest first. Last
        entry {hits[0].record.date}.
      </p>
    </>
  );
}

function EmptySearch({
  term,
  total,
  onClear,
}: {
  term: string;
  total: number;
  onClear: () => void;
}) {
  const scope = total === 1 ? "one entry so far" : `${total} entries so far`;

  return (
    <div className="mt-4 border-t border-rule pt-8">
      <p dir="auto" className="wrap-long text-title text-ink">
        No entry mentions “{term}”.
      </p>
      <p className="mt-4 max-w-brief text-small text-ink-secondary">
        Everything I have published is searched: titles, summaries, every
        paragraph and the notes at the end. The archive holds {scope}, so a
        word that is not here may simply not have come up yet.
      </p>
      <a
        href="/writing"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onClear();
        }}
        className="page-ink-hover page-link tap mt-8 inline-block text-small text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
      >
        Clear the search
      </a>
    </div>
  );
}

export function WritingSearch({
  hits,
  total,
  query,
}: {
  hits: SearchHit[];
  total: number;
  query: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [, startTransition] = useTransition();
  const timer = useRef<number | null>(null);
  const requested = useRef(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;

  const searching = query.trim().length > 0;
  const status = statusLine(total, hits.length, query);

  // The server is the source of truth: a back button or a fresh render resets
  // the field to whatever the results on screen describe.
  useEffect(() => {
    requested.current = query;
    // Never rewrite what is being typed: if the field already trims to the
    // committed query, a trailing space is the visitor's, not a stale value.
    setValue((current) => (current.trim() === query ? current : query));
  }, [query]);

  const go = useCallback(
    (term: string) => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (term === requested.current) return;
      requested.current = term;
      startTransition(() => {
        router.replace(term ? `/writing?q=${encodeURIComponent(term)}` : "/writing", {
          scroll: false,
        });
      });
    },
    [router]
  );

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function clear() {
    if (timer.current) window.clearTimeout(timer.current);
    setValue("");
    go("");
    inputRef.current?.focus();
  }

  return (
    <div>
      <form
        role="search"
        action="/writing"
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          go(value.trim());
        }}
        className="mt-8"
      >
        <label htmlFor={fieldId} className="block text-small text-ink">
          Search the archive
        </label>

        <div className="relative mt-2">
          <input
            ref={inputRef}
            id={fieldId}
            name="q"
            type="search"
            value={value}
            onChange={(event) => {
              const next = event.target.value;
              setValue(next);
              if (timer.current) window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => go(next.trim()), COMMIT_DELAY);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && value) {
                event.preventDefault();
                clear();
              }
            }}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-describedby={hintId}
            placeholder="Try “benchmark” or “Arch”"
            className="writing-search-input page-edge h-16 w-full rounded-card border-2 bg-surface px-4 pr-16 text-body text-ink placeholder:text-ink-muted"
          />

          {searching && (
            <a
              href="/writing"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                clear();
              }}
              className="page-ink-hover absolute inset-y-2 right-2 flex items-center rounded-card px-2 text-caption text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
            >
              Clear<span className="sr-only"> the search</span>
            </a>
          )}
        </div>

        <p id={hintId} className="mt-2 text-caption text-ink-secondary">
          Finds a word anywhere in a title, a summary or the full text.
        </p>
      </form>

      {/* The archive's own size, in the page's ink: the one fact this page
          states about itself, and the only running text that takes the hue. */}
      <p className="page-ink mt-8 text-caption">{status}</p>

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {status}
      </p>

      <div>
        {searching ? (
          hits.length === 0 ? (
            <EmptySearch term={query.trim()} total={total} onClear={clear} />
          ) : (
            <div className="mt-4">
              {hits.map((hit) => (
                <ResultRow key={hit.record.slug} hit={hit} />
              ))}
            </div>
          )
        ) : (
          <ArchiveIndex hits={hits} />
        )}
      </div>
    </div>
  );
}
