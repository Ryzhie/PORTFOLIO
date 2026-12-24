import type { ReactNode } from "react";
import { formatDay } from "@/lib/dates";
import type { SearchHit } from "@/lib/writing-search";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";

const KIND_LABEL = { article: "Essay", note: "Note" } as const;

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

function ResultRow({ hit, note }: { hit: SearchHit; note?: ReactNode }) {
  const { record, titleRanges, snippet } = hit;

  const row = (
      <a
        href={`/gallery/writing/${record.slug}`}
        className="gal-row-link block transition-colors"
      >
        <div className="flex flex-col gap-4 md:flex-row md:gap-8">
          <div className="min-w-0 flex-1">
            <h3 dir="auto" className="gal-row-title display wrap-long text-title">
              <Highlighted text={record.title} ranges={titleRanges} />
            </h3>
            <p dir="auto" className="mt-2 max-w-measure wrap-long text-small text-ink-muted">
              {record.excerpt}
            </p>
            {snippet && (
              <p dir="auto" className="mt-2 max-w-measure wrap-long text-small text-ink">
                <Highlighted text={snippet.text} ranges={snippet.ranges} />
              </p>
            )}
            <p className="mt-2 text-caption text-ink-muted">
              <time className="font-mono" dateTime={record.date}>
                {formatDay(record.date)}
              </time>
              . <span className="font-mono">{record.minutes} min read</span>.{" "}
              {record.firstEntry ? "First entry." : `${record.topic}.`}
            </p>
            <p className="gal-book-meta-line mt-2 text-caption text-ink-muted">
              {KIND_LABEL[record.kind]}, {record.topic}
            </p>
          </div>
          <div className="gal-book-meta">
            <span className="gal-field-label text-caption">{KIND_LABEL[record.kind]}</span>
            <span className="gal-field-label text-caption">{record.topic}</span>
          </div>
        </div>
      </a>
  );

  return (
    <li className="gal-row">
      {note ? <MarginalNote note={note}>{row}</MarginalNote> : row}
    </li>
  );
}

export function GalleryCards({
  hits,
  total,
  filtered,
}: {
  hits: SearchHit[];
  total: number;
  filtered: boolean;
}) {
  if (hits.length === 0) {
    return (
      <p className="mt-8 max-w-measure text-small text-ink-secondary">
        Nothing is published yet. A piece appears here when it is done,
        written from my own notes and checked against what I can actually
        show.
      </p>
    );
  }

  const first = hits[0]?.record;
  const note =
    !filtered && first ? (
      <>
        The cabinet holds{" "}
        <Annotated mark="ring">{total}</Annotated> finished{" "}
        {total === 1 ? "piece" : "pieces"} — the first entry, filed{" "}
        <time className="font-mono" dateTime={first.date}>
          {formatDay(first.date)}
        </time>
        , <Annotated mark="ring">{first.minutes}</Annotated> minutes at the
        site&rsquo;s count.
      </>
    ) : undefined;

  return (
    <div className="gal-register">
      <ol className="gal-list gal-list--rail" aria-label="Writing">
        {hits.map((hit, index) => (
          <ResultRow key={hit.record.slug} hit={hit} note={index === 0 ? note : undefined} />
        ))}
      </ol>
    </div>
  );
}
