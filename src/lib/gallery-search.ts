import type { Book } from "@/content/library";
import { foldText, queryTerms } from "@/lib/writing-search";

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
