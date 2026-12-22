/**
 * The library: the books worth keeping, and what each one left behind.
 *
 * One array is the whole system. The shelf, the cover plate and the review all
 * read from `books`, so adding a book is adding one object here and nothing
 * else:
 *
 *   {
 *     slug: "the-book",            // the anchor, the plate id, the spine seed
 *     title: "The Book",
 *     author: "Its Author",
 *     read: "March 2026",          // optional, only when it is known
 *     review: [
 *       "What it argued, in my own words.",
 *       "Where it did not hold up.",
 *     ],
 *     links: [{ label: "The post about it", href: "/writing/the-book" }],
 *     cover: { src: "/library/the-book.webp", alt: "…" },  // optional
 *   }
 *
 * Nothing in this file is invented. The array is empty because Rishi has not
 * sent the reading list yet, and an empty shelf that says so is worth more than
 * a full one that lies. Optional fields stay absent until the fact exists, and
 * the components render nothing in their place rather than a placeholder.
 */

import { loadBooks } from "./vault";

export type BookLink = {
  /** The words on the link, describing the thing it opens. */
  label: string;
  href: string;
};

export type Book = {
  /** Stable id: the anchor, the plate's id, the seed for the spine's height. */
  slug: string;
  title: string;
  author: string;
  /** When he read it, in his words. Omitted until he says. */
  read?: string;
  /** His review, one string per paragraph. This is the point of the entry. */
  review: string[];
  /** Anything he made about the book elsewhere: a post, a LinkedIn piece. */
  links?: BookLink[];
  /** A photograph of the cover, if one exists. Without it the plate is type. */
  cover?: { src: string; alt: string };
};

export const libraryPage = {
  lede: "Every book on this shelf comes with my review: what it argued, what I kept, and where I disagreed. Where I wrote something longer about it, the entry points to that as well.",
  shelf: {
    heading: "Nothing on the shelf yet.",
    body: "I have not written this list. An entry is one book and my review of it, and the shelf fills as I read.",
    waiting: "First entry to come",
    order: "In the order I read them",
  },
} as const;

/**
 * The shelf, read from `vault/library/*.md` at build time. Empty until Rishi
 * sends the list — the page renders an honest empty state at zero entries and
 * the shelf itself at one or more.
 */
export const books: Book[] = loadBooks();
