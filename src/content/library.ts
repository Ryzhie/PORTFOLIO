/**
 * The library: the books on the shelf, and what each one leaves behind.
 *
 * One array is the whole system. The shelf, the cover plate and the review all
 * read from `books`, so adding a book is adding one markdown note in
 * `vault/library/` and nothing else.
 *
 * Nothing in this file is invented. An entry carries what the author gave —
 * the title, the author, the section and a factual line about the work itself
 * — and the review stays an open slot until he writes it: the plate states
 * what the slot waits for rather than filling it with a plausible sentence.
 * Optional fields stay absent until the fact exists, and the components render
 * nothing in their place rather than a placeholder.
 */

import { loadBooks } from "./vault";

export type BookLink = {
  /** The words on the link, describing the thing it opens. */
  label: string;
  href: string;
};

/**
 * The two sections the shelf is filed under. The loader accepts exactly these
 * values, so a typo in a note fails the build instead of splitting the shelf.
 */
export type BookSection = "non-fiction" | "fiction";

/** The words a section prints on the page. */
export const sectionLabels: Record<BookSection, string> = {
  "non-fiction": "Non-fiction",
  fiction: "Fiction",
};

/** The sections in the order the page files them. */
export const sectionOrder: BookSection[] = ["non-fiction", "fiction"];

export type Book = {
  /** Stable id: the anchor, the plate's id, the seed for the spine's height. */
  slug: string;
  title: string;
  author: string;
  /** Which section of the shelf the book stands in. Required by the loader. */
  section: BookSection;
  /** One factual line about the work itself — what it is, not what he thought. */
  about?: string;
  /** When he read it, in his words. Omitted until he says. */
  read?: string;
  /** His review, one string per paragraph. An open slot until he writes it. */
  review?: string[];
  /** Anything he made about the book elsewhere: a post, a LinkedIn piece. */
  links?: BookLink[];
  /**
   * The cover, fetched from Open Library and committed to `public/library/`.
   * Decorative: the entry's accessible name is the title, so the plate prints
   * it with an empty alt. `source` and `colour` carry the provenance and the
   * spine band; without a cover the spine stays typographic.
   */
  cover?: { src: string; source?: string; colour?: string };
  /** The ISBN of the edition whose cover sits on the shelf. */
  isbn?: string;
};

export const libraryPage = {
  lede: "The books I've put on the shelf, in the order I listed them. Each entry carries the book and an open slot for my review of it — why it's here and what I took from it — filed here as I write it.",
  shelf: {
    heading: "Nothing on the shelf.",
    body: "An entry is one book, its section and my review of it. The shelf fills as I file entries.",
    waiting: "First entry to come",
    order: "Non-fiction, then fiction, in the order I listed them",
  },
} as const;

/**
 * The shelf, read from `vault/library/*.md` at build time. The page renders an
 * honest empty state at zero entries and the shelf itself at one or more.
 */
export const books: Book[] = loadBooks();
