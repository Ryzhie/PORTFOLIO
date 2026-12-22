import { formatDay } from "@/lib/dates";
import type { SearchHit } from "@/lib/writing-search";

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

function ResultRow({ hit }: { hit: SearchHit }) {
  const { record, titleRanges, snippet } = hit;

  return (
    <a
      href={`/gallery/writing/${record.slug}`}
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
function LeadEntry({ record }: { record: SearchHit["record"] }) {
  return (
    <a
      href={`/gallery/writing/${record.slug}`}
      className="page-row group block"
    >
      <h2 dir="auto" className="page-row-ink display wrap-long text-display text-ink underline decoration-transparent decoration-1 underline-offset-4 transition-colors">
        {record.title}
      </h2>
      <p dir="auto" className="mt-4 max-w-brief wrap-long text-small text-ink-secondary">
        {record.excerpt}
      </p>
      <p className="mt-4 text-caption text-ink-secondary">
        <time dateTime={record.date}>{formatDay(record.date)}</time>.{" "}
        {record.minutes} min read. {record.firstEntry ? "First entry." : `${record.topic}.`}
      </p>
    </a>
  );
}

export function GalleryCards({ hits }: { hits: SearchHit[] }) {
  if (hits.length === 0) {
    return (
      <div className="mt-8">
        <p className="max-w-measure text-small text-ink-secondary">
          Nothing is published yet. A piece appears here when it is done,
          written from my own notes and checked against what I can actually
          show.
        </p>
      </div>
    );
  }

  if (hits.length === 1) {
    return (
      <div className="page-section mt-8 pt-8">
        <LeadEntry record={hits[0].record} />
      </div>
    );
  }

  return (
    <div className="mt-8">
      {hits.map((hit) => (
        <ResultRow key={hit.record.slug} hit={hit} />
      ))}
    </div>
  );
}
