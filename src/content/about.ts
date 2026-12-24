/**
 * The about page content, as a skeleton.
 *
 * The page's four sections keep their structure — the identity header with
 * its link row, the story paragraphs, the method ledger, the direction, and
 * the exchange that ends in the mail action — and every sentence is a labelled
 * slot. The link rows keep the site's own route addresses: navigation is
 * chrome, not record content.
 */

import { slot, slotN, slotNN } from "./skeleton";

export const aboutPage = {
  pronunciation: slot("pronunciation key"),
  identity: {
    lede: slot("about lede — the identity sentence under the wordmark"),
    note: slot("about note — the smaller line under the lede"),
    links: [
      { label: "The formal record", href: "/journey" },
      { label: "Field notes", href: "/projects" },
      { label: "Hobbies", href: "/explorations#hobbies" },
    ],
  },

  story: {
    title: slot("section heading — story"),
    paragraphs: [1, 2, 3, 4].map((n) => slotNN("story paragraph", n, "the story's paragraph slot")),
  },

  method: {
    title: slot("section heading — method"),
    items: [1, 2, 3, 4].map((n) => ({
      title: slotNN("method claim", n, "the one-line claim"),
      example: slotNN("method example", n, "the concrete example under it"),
    })),
  },

  direction: {
    title: slot("section heading — direction"),
    paragraphs: [1, 2, 3].map((n) => slotNN("direction paragraph", n, "the direction's paragraph slot")),
    links: [
      { label: "The bench, as it stands", href: "/explorations#bench" },
      { label: "The record", href: "/journey" },
    ],
  },

  exchange: {
    line: slot("exchange heading — what other people are for"),
    paragraphs: [1, 2, 3].map((n) => slotNN("exchange paragraph", n, "the exchange's paragraph slot")),
    link: { label: "The long version of this argument", href: "/gallery/writing/what-the-timer-measures" },
  },
} as const;
