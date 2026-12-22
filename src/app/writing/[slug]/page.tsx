import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getWritingBySlug,
  readingMinutes,
  writingEntries,
} from "@/content/writing";
import { writingMetadata } from "@/content/site";
import { ArticleBody, headingId } from "@/components/writing/ArticleBody";
import { ArticleSidebar } from "@/components/writing/ArticleSidebar";
import { SourceStack } from "@/components/writing/SourceStack";
import { ReadingProgress } from "@/components/writing/ReadingProgress";
import { WordStagger } from "@/components/writing/WordStagger";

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
  // A sidebar over two entries is an ornament; over a long piece it is a map.
  const showSections = sections.length >= 4 && readingMinutes(entry) >= 6;

  const position = writingEntries.findIndex((item) => item.slug === entry.slug);
  const next =
    position >= 0 && position < writingEntries.length - 1
      ? writingEntries[position + 1]
      : undefined;

  const meta = [
    entry.date,
    `${readingMinutes(entry)} min read`,
    entry.firstEntry ? "First entry" : entry.topic,
  ].join(". ");

  return (
    <div className="relative">
      <ReadingProgress />
      {showSections && <ArticleSidebar sections={sections} />}

      <article className="mx-auto max-w-rail px-4 py-16 md:px-8">
        <Link
          href="/writing"
          className="text-caption text-ink-secondary underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          All writing
        </Link>

        <header className="mt-8">
          <h1 dir="auto" className="display wrap-long text-display text-ink">
            <WordStagger text={entry.title} />
          </h1>

<<<<<<< HEAD
          <p dir="auto" className="lede mt-4 max-w-brief wrap-long text-title text-ink-secondary">
=======
          <p className="lede mt-4 max-w-brief text-title text-ink-secondary">
>>>>>>> dfde41d (Polish pass: one gutter, header on the page's vertical, article leading, a band for the measurement, and two loops that park)
            {entry.excerpt}
          </p>

          <p className="mt-8 text-caption text-ink-secondary">{meta}.</p>
        </header>

        <div className="mt-8 border-t border-rule pt-8">
          <ArticleBody blocks={entry.body} />
        </div>

        {entry.notes && entry.notes.length > 0 && (
          <SourceStack items={entry.notes} />
        )}

        <footer className="mt-16 flex flex-wrap items-baseline justify-between gap-8 border-t border-rule pt-8">
          <Link
            href="/writing"
            className="text-caption text-ink-secondary underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            All writing
          </Link>

          {next && (
            <Link
              href={`/writing/${next.slug}`}
              className="group max-w-brief text-right text-small text-ink-secondary transition-colors hover:text-accent"
            >
              <span className="block text-caption">Next</span>
              <span dir="auto" className="mt-1 block wrap-long text-ink transition-colors group-hover:text-accent">
                {next.title}
              </span>
            </Link>
          )}
        </footer>
      </article>
    </div>
  );
}
