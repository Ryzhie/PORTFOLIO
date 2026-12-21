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
 * Replace these editable template slots in `src/content/writing.ts` when real drafts are ready.
 */
export const writingEntries: WritingEntry[] = [
  {
    slug: "template-article-slot",
    title: "Long-form Essay Slot — Ready for Publication",
    kind: "article",
    date: "Pending",
    topic: "Cross-disciplinary",
    status: "placeholder",
    excerpt:
      "Reserved for essays, technical explanations, philosophical inquiries, and structured reflections with references.",
    readingTime: "—",
    body: [
      "This is an editable layout preview demonstrating how long-form articles will render inside RYZHE.",
      "No fictional articles have been published. When you add a real draft to `src/content/writing.ts`, it will replace this slot with generous typography, calm line lengths (~65 characters), metadata, and a references section.",
    ],
    references: ["[Optional source or reading reference will appear here.]"],
  },
  {
    slug: "template-note-slot",
    title: "Short Note / Observation Slot",
    kind: "note",
    date: "Pending",
    topic: "Observations",
    status: "placeholder",
    excerpt:
      "A lighter format for quick observations, reading fragments, or connections noticed between subjects.",
    body: [
      "Notes are designed to stay brief, dated, and informal—capturing ideas in progress without forcing every thought into a full essay.",
    ],
  },
];

export function getWritingBySlug(slug: string): WritingEntry | undefined {
  return writingEntries.find((w) => w.slug === slug);
}
