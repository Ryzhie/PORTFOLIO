import type { WritingEntry } from "@/content/writing";

/**
 * The search index for /writing. One pass over the content array, no library:
 * the archive is a static array, so the only work is deciding what counts as a
 * match, and doing the same fold on both sides of the comparison.
 */

export interface SearchRecord {
  slug: string;
  title: string;
  kind: WritingEntry["kind"];
  topic: string;
  date: string;
  excerpt: string;
  minutes: number;
  firstEntry: boolean;
  /** Every body block plus the source notes, as one searchable run of text. */
  text: string;
}

/** What the page needs to draw a row. The body text stays on the server. */
export type WritingSummary = Omit<SearchRecord, "text">;

export interface SearchHit {
  record: WritingSummary;
  titleRanges: Array<[number, number]>;
  snippet: { text: string; ranges: Array<[number, number]> } | null;
}

function summarise(record: SearchRecord): WritingSummary {
  return {
    slug: record.slug,
    title: record.title,
    kind: record.kind,
    topic: record.topic,
    date: record.date,
    excerpt: record.excerpt,
    minutes: record.minutes,
    firstEntry: record.firstEntry,
  };
}

const DIACRITIC = /[\p{Diacritic}]/gu;

/**
 * Case- and accent-insensitive, and length-preserving so that a match found in
 * the folded string can be marked in the original. Curly quotes and en dashes
 * fold to their plain forms for the same reason: nobody types them into a
 * search box on purpose.
 */
export function foldText(value: string): string {
  const flat = value
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00d7/g, "x");
  const folded = flat.normalize("NFD").replace(DIACRITIC, "").toLowerCase().normalize("NFC");
  return folded.length === flat.length ? folded : flat.toLowerCase();
}

export function queryTerms(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

function blockText(entry: WritingEntry): string {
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
  // Footnote markers belong to the reading view, not to a sentence.
  return parts.join(" ").replace(/\[\^\d+\]/g, " ").replace(/\s+/g, " ").trim();
}

function words(value: string): number {
  return value.split(/\s+/).filter(Boolean).length;
}

export function buildSearchRecords(entries: WritingEntry[]): SearchRecord[] {
  return entries.map((entry) => {
    const text = blockText(entry);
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

function mergeRanges(ranges: Array<[number, number]>): Array<[number, number]> {
  if (ranges.length < 2) return ranges;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [sorted[0]];
  for (const range of sorted.slice(1)) {
    const last = merged[merged.length - 1];
    if (range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push(range);
  }
  return merged;
}

/** Every occurrence of every term in `value`, as offsets into `value` itself. */
export function matchRanges(value: string, terms: string[]): Array<[number, number]> {
  const display = value.normalize("NFC");
  const folded = foldText(display);
  if (folded.length !== display.length) return [];

  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let at = folded.indexOf(term);
    while (at !== -1) {
      ranges.push([at, at + term.length]);
      at = folded.indexOf(term, at + term.length);
    }
  }
  return mergeRanges(ranges);
}

const SNIPPET_BEFORE = 70;
const SNIPPET_AFTER = 110;

function snippetAround(text: string, terms: string[]): SearchHit["snippet"] {
  const display = text.normalize("NFC");
  const folded = foldText(display);

  // "un" is a substring of "run", so the first hit in the body is often an
  // accident. Prefer the window that holds the most of the query, then the
  // earliest one, so a two-word search lands where both words are.
  const found: Array<{ term: string; at: number }> = [];
  for (const term of terms) {
    let at = folded.indexOf(term);
    let seen = 0;
    while (at !== -1 && seen < 40) {
      found.push({ term, at });
      at = folded.indexOf(term, at + term.length);
      seen += 1;
    }
  }
  if (found.length === 0) return null;

  let first = found[0].at;
  let bestTerms = 0;
  let bestSpan = Number.POSITIVE_INFINITY;
  for (const candidate of found) {
    const from = candidate.at - SNIPPET_BEFORE;
    const to = candidate.at + SNIPPET_AFTER;
    const inside = found.filter((hit) => hit.at >= from && hit.at <= to);
    const termsHere = new Set(inside.map((hit) => hit.term)).size;
    const span = Math.max(...inside.map((hit) => hit.at)) - Math.min(...inside.map((hit) => hit.at));

    const better =
      termsHere > bestTerms ||
      (termsHere === bestTerms && span < bestSpan) ||
      (termsHere === bestTerms && span === bestSpan && candidate.at < first);
    if (better) {
      bestTerms = termsHere;
      bestSpan = span;
      first = candidate.at;
    }
  }

  let start = Math.max(0, first - SNIPPET_BEFORE);
  let end = Math.min(display.length, first + SNIPPET_AFTER);
  while (start > 0 && !/\s/.test(display[start - 1])) start -= 1;
  while (end < display.length && !/\s/.test(display[end])) end += 1;

  const slice = display.slice(start, end);
  const lead = start > 0 ? "…" : "";
  const tail = end < display.length ? "…" : "";
  const ranges = matchRanges(slice, terms).map(
    ([from, to]) => [from + lead.length, to + lead.length] as [number, number]
  );

  return { text: `${lead}${slice}${tail}`, ranges };
}

/**
 * Every term has to appear somewhere, in any order, as a substring. A hit on
 * the title outranks a hit on the summary, which outranks one buried in a
 * paragraph, and a tie keeps the archive's own newest-first order.
 */
export function searchWriting(records: SearchRecord[], query: string): SearchHit[] {
  const terms = queryTerms(query);
  if (terms.length === 0) {
    return records.map((record) => ({
      record: summarise(record),
      titleRanges: [],
      snippet: null,
    }));
  }

  const scored: Array<{ hit: SearchHit; score: number }> = [];

  for (const record of records) {
    const titleFolded = foldText(record.title);
    const excerptFolded = foldText(record.excerpt);
    const topicFolded = foldText(record.topic);
    const bodyFolded = foldText(record.text);

    let score = 0;
    let found = true;
    const bodyOnly: string[] = [];

    for (const term of terms) {
      const inTitle = titleFolded.includes(term);
      const inExcerpt = excerptFolded.includes(term);
      const inTopic = topicFolded.includes(term);
      const inBody = bodyFolded.includes(term);

      if (!inTitle && !inExcerpt && !inTopic && !inBody) {
        found = false;
        break;
      }

      if (inTitle) score += 100 + (titleFolded.startsWith(term) ? 40 : 0);
      if (inExcerpt) score += 20;
      if (inTopic) score += 10;
      if (inBody) score += 5;
      if (!inTitle && !inExcerpt && inBody) bodyOnly.push(term);
    }

    if (!found) continue;

    scored.push({
      score,
      hit: {
        record: summarise(record),
        titleRanges: matchRanges(record.title, terms),
        snippet: bodyOnly.length > 0 ? snippetAround(record.text, bodyOnly) : null,
      },
    });
  }

  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.hit);
}
