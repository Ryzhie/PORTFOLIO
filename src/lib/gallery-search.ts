import type { Book } from "@/content/library";
import { foldText, matchRanges, queryTerms } from "@/lib/writing-search";

/**
 * The shelf's side of the gallery search. One field covers the writing and
 * the books, so the two panels answer together; the books match on title,
 * author, the factual line and any review that exists. The same fold rules
 * as the writing search (case, accents, curly quotes) so one query behaves
 * the same on both panels.
 */

/** The books a query keeps on the shelf, in the shelf's own order. */
export function filterBooks(list: Book[], query: string): Book[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return list;
  return list.filter((book) => {
    const fields = [book.title, book.author, book.about ?? "", ...(book.review ?? [])];
    return terms.some((term) => fields.some((field) => foldText(field).includes(term)));
  });
}

/** Which parts of a book a query reached — used by the panel's own summary. */
export type BookMatch = {
  title: boolean;
  author: boolean;
  line: string | null;
};

export function bookMatch(book: Book, query: string): BookMatch {
  const terms = queryTerms(query);
  const hit = (field: string) => terms.some((term) => foldText(field).includes(term));
  const line =
    [book.about ?? "", ...(book.review ?? [])].find((field) => hit(field)) ?? null;
  return { title: hit(book.title), author: hit(book.author), line };
}

/** Offsets for marking a match inside text the row prints itself. */
export { matchRanges };
