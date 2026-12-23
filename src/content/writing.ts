import { loadWritingEntries } from "./vault";

export type WritingKind = "article" | "note";

export type WritingBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "aside"; text: string }
  | { type: "list"; items: string[] }
  | { type: "image"; src: string; alt: string };

export interface WritingNote {
  id: number;
  text: string;
  /** Where the note came from. No href means there is no address to open, and
   *  the label is rendered as text rather than a link that goes nowhere. */
  source?: { label: string; href?: string };
}

export interface WritingEntry {
  slug: string;
  title: string;
  kind: WritingKind;
  topic: string;
  date: string;
  dateISO: string;
  excerpt: string;
  firstEntry?: boolean;
  body: WritingBlock[];
  notes?: WritingNote[];
}

export const writingKindLabel: Record<WritingKind, string> = {
  article: "Essay",
  note: "Note",
};

/**
 * The archive, read from `vault/writing/*.md` at build time. Newest first. A
 * piece belongs here when it is finished, not when it is scheduled, so an empty
 * vault folder is a valid state and the index is built to read as deliberate at
 * zero entries. The loader fails the build on a missing field or a bad date.
 */
export const writingEntries: WritingEntry[] = loadWritingEntries();

export function getWritingBySlug(slug: string): WritingEntry | undefined {
  return writingEntries.find((w) => w.slug === slug);
}

function words(value: string): number {
  return value.split(/\s+/).filter(Boolean).length;
}

export function readingMinutes(entry: WritingEntry): number {
  return Math.max(1, Math.round(words(entryText(entry)) / 220));
}

/**
 * The full text of a piece as one run: every body block, quote attributions
 * included, and the source notes. Footnote markers belong to the reading view,
 * not to a sentence. One walk serves both readers of it — the reading time and
 * the search index — so the two cannot drift.
 */
export function entryText(entry: WritingEntry): string {
  const parts: string[] = [];
  for (const block of entry.body) {
    if (block.type === "list") parts.push(...block.items);
    else if (block.type === "image") {
      if (block.alt) parts.push(block.alt);
    } else if (block.type === "quote" && block.attribution) {
      parts.push(`${block.text} ${block.attribution}`);
    } else parts.push(block.text);
  }
  for (const note of entry.notes ?? []) parts.push(note.text);
  return parts.join(" ").replace(/\[\^\d+\]/g, " ").replace(/\s+/g, " ").trim();
}
