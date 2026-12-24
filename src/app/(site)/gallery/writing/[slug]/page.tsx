import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getWritingBySlug,
  readingMinutes,
  writingEntries,
} from "@/content/writing";
import { writingMetadata } from "@/content/site";
import { formatDay } from "@/lib/dates";
import { ArticleBody, headingId } from "@/components/writing/ArticleBody";
import { articleAnnotations } from "@/components/writing/annotations";
import { SourceStack } from "@/components/writing/SourceStack";
import { ReadingProgress } from "@/components/writing/ReadingProgress";
import { Folio } from "@/components/Folio";
import "@/components/gallery/gallery.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getWritingBySlug(slug);
  return entry ? writingMetadata(entry) : {};
}

export function generateStaticParams() {
  // A dynamic route needs at least one prerendered param, and this archive is
  // allowed to be empty. The placeholder resolves to notFound().
  return writingEntries.length > 0
    ? writingEntries.map((entry) => ({ slug: entry.slug }))
    : [{ slug: "no-entries" }];
}

export default async function WritingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = getWritingBySlug(slug);

  if (!entry) {
    notFound();
  }

  const sections = entry.body
    .filter((block) => block.type === "heading")
    .map((block) => ({
      id: headingId(block.type === "heading" ? block.text : ""),
      label: block.type === "heading" ? block.text : "",
    }));

  const position = writingEntries.findIndex((item) => item.slug === entry.slug);
  const next =
    position >= 0 && position < writingEntries.length - 1
      ? writingEntries[position + 1]
      : undefined;

  return (
    <div className="relative">
      <ReadingProgress />

      <article data-page="gallery" className="mx-auto max-w-page px-4 py-16 md:px-8">
        <p className="flex min-h-11 items-center">
          <Link
            href="/gallery"
            className="tap gal-note-link text-caption"
          >
            All writing
          </Link>
        </p>

        <header className="gal-plate page-plate mt-8">
          <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
            <span className="font-mono text-caption text-ink-secondary">
              {entry.kind === "article" ? "Essay" : "Note"}
            </span>
            <time className="font-mono text-caption text-ink-secondary" dateTime={entry.dateISO}>
              {formatDay(entry.dateISO)}
            </time>
            <span className="font-mono text-caption text-ink-secondary">
              {readingMinutes(entry)} min read
            </span>
            <span className="text-caption text-ink-secondary">
              {entry.firstEntry ? "First entry" : entry.topic}
            </span>
          </div>

          <h1 dir="auto" className="display page-ink mt-4 wrap-long text-display">
            {entry.title}
          </h1>

          <p dir="auto" className="lede mt-4 max-w-brief wrap-long text-heading text-ink-secondary">
            {entry.excerpt}
          </p>
        </header>

        <div className="gal-thread">
          <div className="gal-folio">
            <Folio sections={sections} />
          </div>

          <ArticleBody
            blocks={entry.body}
            annotations={articleAnnotations[entry.slug]}
          />
        </div>

        {entry.notes && entry.notes.length > 0 && (
          <SourceStack items={entry.notes} />
        )}

        <footer className="mt-16 flex flex-wrap items-baseline justify-between gap-8 border-t border-rule pt-8">
          <Link href="/gallery" className="tap gal-note-link text-caption">
            All writing
          </Link>

          {next && (
            <Link
              href={`/gallery/writing/${next.slug}`}
              className="group max-w-brief text-right text-small text-ink-secondary transition-colors hover:text-ink"
            >
              <span className="block text-caption">Next</span>
              <span dir="auto" className="mt-1 block wrap-long text-ink">
                {next.title}
              </span>
            </Link>
          )}
        </footer>
      </article>
    </div>
  );
}
