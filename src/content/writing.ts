export type WritingKind = "article" | "note";

export interface WritingEntry {
  slug: string;
  title: string;
  kind: WritingKind;
  date: string;
  topic: string;
  status: "placeholder" | "published";
  excerpt: string;
  readingTime?: string;
  body: string[];
  references?: string[];
}

/**
 * Writing intentionally contains no fabricated essays or published claims.
 */
export const writingEntries: WritingEntry[] = [
  {
    slug: "template-article-slot",
    title: "Long-form writing",
    kind: "article",
    date: "In progress",
    topic: "Cross-disciplinary",
    status: "placeholder",
    excerpt:
      "A space for essays, technical explanations, philosophical inquiries, and structured reflections with references.",
    readingTime: "—",
    body: [
      "Long-form writing is being developed alongside the rest of the archive.",
    ],
  },
  {
    slug: "template-note-slot",
    title: "Short notes & observations",
    kind: "note",
    date: "In progress",
    topic: "Observations",
    status: "placeholder",
    excerpt:
      "A lighter format for quick observations, reading fragments, and connections between subjects.",
    body: [
      "Notes are designed to stay brief, dated, and informal—capturing ideas in progress without forcing every thought into a full essay.",
    ],
  },
];

export function getWritingBySlug(slug: string): WritingEntry | undefined {
  return writingEntries.find((w) => w.slug === slug);
}
