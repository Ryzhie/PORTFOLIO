import { notFound } from "next/navigation";
import Link from "next/link";
import { getWritingBySlug, writingEntries } from "@/content/writing";
import { ScrollRuler } from "@/components/bits/ScrollRuler";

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

  const meta = [
    entry.kind === "article" ? "Long-form article" : "Note",
    entry.topic,
    entry.date,
    entry.readingTime,
  ].filter(Boolean);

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
      <article className="mx-auto max-w-rail space-y-8 px-4 py-16 md:px-8 ed3-rail">
        <Link
          href="/writing"
          className="inline-block text-small text-ink-muted transition-colors hover:text-ink"
        >
          Back to writing
        </Link>

        <header id="article-header" className="scroll-mt-32 space-y-4 border-b border-rule pb-8">
          <p className="text-caption text-ink-muted">{meta.join(", ")}</p>
          <h1 className="display text-display text-ink">{entry.title}</h1>
        </header>

        <div
          id="article-body"
          className="max-w-measure scroll-mt-32 space-y-4 text-body text-ink-secondary"
        >
          {entry.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {entry.references && entry.references.length > 0 && (
          <section
            id="article-refs"
            className="scroll-mt-32 space-y-2 border-t border-rule pt-8"
          >
            <h2 className="text-body font-medium text-ink">References</h2>
            <ul className="space-y-2 text-small text-ink-muted">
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
