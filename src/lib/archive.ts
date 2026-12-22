import { writingEntries, writingKindLabel, type WritingEntry } from "@/content/writing";

/**
 * The dated things the site publishes, in one list.
 *
 * The feed is a projection of this array rather than a second reading of the
 * content, so the archive and the feed cannot disagree about what exists or
 * what day it carries.
 *
 * Kinds are not interchangeable and the feed keeps them apart: an essay makes an
 * argument, a note records one finding, and an exploration may end without a
 * conclusion. They share the shape below — a title, a standfirst, a day and a
 * permalink — and nothing else.
 *
 * Today `writingEntries` is the only source. An exploration joins as one more
 * spread into this array when `src/content/explorations.ts` lands (href
 * `/explorations/<slug>`, kind "Exploration"); the feed and the site's latest
 * date follow it with no other edit.
 */

export type ArchiveKind = "Essay" | "Note" | "Exploration";

export interface ArchiveItem {
  /** The path a visitor lands on, relative to the site root. */
  href: string;
  title: string;
  /** The standfirst the index and the feed both print under the title. */
  standfirst: string;
  dateISO: string;
  kind: ArchiveKind;
}

function fromWriting(entry: WritingEntry): ArchiveItem {
  return {
    href: `/gallery/writing/${entry.slug}`,
    title: entry.title,
    standfirst: entry.excerpt,
    dateISO: entry.dateISO,
    kind: writingKindLabel[entry.kind] as ArchiveKind,
  };
}

/** Newest first. Ties keep the order the content declares. */
export const archiveItems: ArchiveItem[] = writingEntries
  .map(fromWriting)
  .sort((a, b) => (a.dateISO < b.dateISO ? 1 : a.dateISO > b.dateISO ? -1 : 0));
