import type { ReactNode } from "react";
import { Annotated } from "@/components/bits/MarginalNote";

/**
 * The author's own marks on each piece: the sentence the underline sits
 * under, the values a ring goes around, and the marginal note that belongs to
 * a section.
 *
 * Nothing here is invented. Every phrase exists verbatim in the piece's own
 * body, and every note states a fact the record already holds — the piece's
 * own endnote, its own count — or is the piece's own aside, printed in the
 * margin instead of the measure. A section with no fact of its own takes no
 * note.
 */
export type SectionMarks = {
  rings?: string[];
  underlines?: string[];
};

export type ArticleAnnotations = {
  /** Keyed by section slug (or `_lede` for the opening). */
  marks?: Record<string, SectionMarks>;
  /** Keyed by section slug: the one note that section carries. */
  notes?: Record<string, ReactNode>;
};

export const articleAnnotations: Record<string, ArticleAnnotations> = {
  "what-the-timer-measures": {
    marks: {
      _lede: {
        rings: ["15.876"],
        underlines: ["It happened."],
      },
    },
    notes: {
      "what-a-benchmark-measures": (
        <>
          Hand-timed: the timer reports what the hardware can, and the
          piece&rsquo;s own endnote calls the last two digits decoration — a hand
          carries roughly a fifth of a second of reaction delay.
        </>
      ),
      "what-actually-transfers": (
        <>
          <Annotated mark="ring">50</Annotated> solves, same scramble set, same
          cube — the comparison the number is good for.
        </>
      ),
    },
  },
};
