import type { WritingEntry } from "@/content/writing";
import { entryText } from "@/content/writing";
import { type SearchRecord } from "./search-text";

/**
 * The search index for the gallery's writing, built from the entries: one pass
 * over the content array, no library. The fold, match and rank work itself
 * lives in `search-text.ts`, which is client-safe and re-exported here, so
 * this module stays the one place that needs the vault's entries.
 *
 * This module is server-side: it imports the content layer, and the record
 * builder is the part of the search that must never ship to the browser.
 */

export {
  foldText,
  queryTerms,
  matchRanges,
  searchWriting,
  summarise,
  type SearchRecord,
  type SearchHit,
  type WritingSummary,
} from "./search-text";

export function buildSearchRecords(entries: WritingEntry[]): SearchRecord[] {
  return entries.map((entry) => {
    const text = entryText(entry);
    return {
      slug: entry.slug,
      title: entry.title,
      kind: entry.kind,
      topic: entry.topic,
      date: entry.date,
      excerpt: entry.excerpt,
      minutes: Math.max(1, Math.round(words(text) / 220)),
      firstEntry: Boolean(entry.firstEntry),
      text,
    };
  });
}

const words = (value: string): number =>
  value.split(/\s+/).filter(Boolean).length;
