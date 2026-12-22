import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getWritingBySlug,
  readingMinutes,
  writingEntries,
} from "@/content/writing";
import { ArticleBody, headingId } from "@/components/writing/ArticleBody";
import { ArticleNotes } from "@/components/writing/ArticleNotes";
import { ArticleSections } from "@/components/writing/ArticleSections";
import { ReadingProgress } from "@/components/writing/ReadingProgress";
import SplitText from "@/components/writing/reactbits/SplitText";

export function generateStaticParams() {
  // A dynamic route needs at least one prerendered param, and this archive is
  // allowed to be empty. The placeholder resolves to notFound().
  return writingEntries.length > 0
    ? writingEntries.map((entry) => ({ slug: entry.slug }))
    : [{ slug: "no-entries" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entry = getWritingBySlug(slug);

  if (!entry) return { title: "Writing" };

  return { title: entry.title, description: entry.excerpt };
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
      {showSections && <ArticleSections sections={sections} />}

      <article className="mx-auto max-w-[760px] px-6 py-12 md:px-10 md:py-16">
        <Link
          href="/writing"
          className="text-[12px] text-ink-secondary underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          All writing
        </Link>

        <header className="mt-10">
          <SplitText
            text={entry.title}
            tag="h1"
            splitType="words"
            effect="rise"
            trigger="load"
            textAlign="left"
            delay={55}
            duration={0.85}
            className="display -mb-[0.1em] pb-[0.1em] text-[clamp(2.2rem,5.4vw,3.4rem)] text-ink"
          />

          <p className="mt-5 max-w-[52ch] text-[20px] leading-[1.5] text-ink-secondary">
            {entry.excerpt}
          </p>

          <p className="mt-6 text-[12px] text-ink-secondary">{meta}.</p>
        </header>

        <div className="mt-8 border-t border-rule pt-10">
          <ArticleBody blocks={entry.body} />
        </div>

        {entry.notes && entry.notes.length > 0 && (
          <ArticleNotes notes={entry.notes} />
        )}

        <footer className="mt-16 flex flex-wrap items-baseline justify-between gap-6 border-t border-rule pt-8">
          <Link
            href="/writing"
            className="text-[12px] text-ink-secondary underline decoration-rule-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
          >
            All writing
          </Link>

          {next && (
            <Link
              href={`/writing/${next.slug}`}
              className="group max-w-[36ch] text-right text-[15px] text-ink-secondary transition-colors hover:text-accent"
            >
              <span className="block text-[12px]">Next</span>
              <span className="mt-1 block text-ink transition-colors group-hover:text-accent">
                {next.title}
              </span>
            </Link>
          )}
        </footer>
      </article>
    </div>
  );
}
