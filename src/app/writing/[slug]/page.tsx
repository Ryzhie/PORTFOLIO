import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getWritingBySlug, writingEntries } from "@/content/writing";
import { writingMetadata } from "@/content/site";
import { ScrollRuler } from "@/components/bits/ScrollRuler";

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
  return writingEntries.map((w) => ({ slug: w.slug }));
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

  return (
    <div className="relative">
      <ScrollRuler
        sections={[
          { id: "article-header", label: "Header" },
          { id: "article-body", label: "Body" },
          ...(entry.references?.length
            ? [{ id: "article-refs", label: "References" }]
            : []),
        ]}
      />
      <article className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-10">
        <Link
          href="/writing"
          className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to writing
        </Link>

        <header id="article-header" className="scroll-mt-24 space-y-4 rule-b pb-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            <span className="text-accent">
              {entry.kind === "article" ? "Long-form Article" : "Note / Observation"}
            </span>
            <span>·</span>
            <span>{entry.topic}</span>
            <span>·</span>
            <span>{entry.date}</span>
            {entry.readingTime && (
              <>
                <span>·</span>
                <span>{entry.readingTime}</span>
              </>
            )}
          </div>
          <h1 className="font-serif text-4xl leading-tight text-ink md:text-5xl">
            {entry.title}
          </h1>
        </header>

        <div
          id="article-body"
          className="scroll-mt-24 max-w-[65ch] space-y-6 text-base leading-[1.82] text-ink-secondary"
        >
          {entry.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {entry.references && entry.references.length > 0 && (
          <section
            id="article-refs"
            className="scroll-mt-24 rule-t pt-8 space-y-3"
          >
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              References
            </h2>
            <ul className="space-y-2 text-sm text-ink-muted">
              {entry.references.map((ref, i) => (
                <li key={i}>{ref}</li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </div>
  );
}
