/**
 * The hobbies' content, as a skeleton.
 *
 * The three level words stay — they are the taxonomy the marks and gauges
 * draw. The two drawing scans stay — they are real documents exercising the
 * halftone plate — but every caption is a labelled slot. Every paragraph is a
 * slot. The reading shelf keeps its honest empty state; the Spotify plate
 * keeps its empty embed slot; nothing here is a claim.
 */

import { slot, slotN, slotNN } from "./skeleton";

export type HobbyLevel = "Practised" | "Familiar" | "Exploring";

export type CertificateScan = {
  image: string;
  aspect: string;
  alt: string;
  award: string;
  body: string;
  date: string;
  note: string;
};

export type ShelfEntry = {
  title: string;
  author: string;
  finished: string;
  note: string;
};

export const hobbiesPage = {
  lede: slot("hobbies lede — the paragraph under the Hobbies mast"),
} as const;

export const cube = {
  level: "Practised" as HobbyLevel,
  title: slot("hobby heading — cube"),
  body: [
    slotNN("hobby paragraph", 1, "the cube's paragraph slot"),
    slotNN("hobby paragraph", 2, "the cube's second paragraph slot"),
  ],
} as const;

export const guitar = {
  level: "Familiar" as HobbyLevel,
  title: slot("hobby heading — guitar"),
  body: [
    slotNN("hobby paragraph", 1, "the guitar's paragraph slot"),
    slotNN("hobby paragraph", 2, "the guitar's second paragraph slot"),
  ],
} as const;

export const sketching = {
  level: "Familiar" as HobbyLevel,
  title: slot("hobby heading — sketching"),
  body: [slotNN("hobby paragraph", 1, "the sketching's paragraph slot")],
  slots: {
    heading: slot("open slot heading — what will fill this slot"),
    body: slot("open slot body — what the slot waits for"),
  },
} as const;

export const certificates: CertificateScan[] = [
  {
    image: "/certificates/hobbies/aakar-certificate-of-art-2014.webp",
    aspect: "1600 / 961",
    alt: slot("scan description 01 — what the scan shows"),
    award: slotN("plate caption", 1),
    body: slot("plate issuer slot"),
    date: slot("date slot"),
    note: slot("plate note — what the caption records"),
  },
  {
    image:
      "/certificates/hobbies/camel-art-contest-2022-primary-award-1st-group-e.webp",
    aspect: "1600 / 1058",
    alt: slot("scan description 02 — what the scan shows"),
    award: slotN("plate caption", 2),
    body: slot("plate issuer slot"),
    date: slot("date slot"),
    note: slot("plate note — what the caption records"),
  },
];

export const reading = {
  level: "Familiar" as HobbyLevel,
  title: slot("hobby heading — reading"),
  body: [slotNN("hobby paragraph", 1, "the reading's paragraph slot")],
  shelf: {
    heading: slot("shelf empty-state heading"),
    body: slot("shelf empty-state body"),
    waiting: slot("shelf waiting line"),
  },
  // The reading shelf stays an open slot: the books stand in the gallery, and
  // this shelf's finished dates and notes have not been given.
  entries: [] as ShelfEntry[],
} as const;

export const music = {
  level: "Familiar" as HobbyLevel,
  title: slot("hobby heading — music"),
  body: [
    slotNN("hobby paragraph", 1, "the music's paragraph slot"),
    slotNN("hobby paragraph", 2, "the music's second paragraph slot"),
  ],
  /** Playlist embeds stay an open slot: nothing has been picked. */
  spotifyPlaylists: [] as string[],
} as const;

export const video = {
  level: "Exploring" as HobbyLevel,
  title: slot("hobby heading — video"),
  body: [
    slotNN("hobby paragraph", 1, "the video's paragraph slot"),
    slotNN("hobby paragraph", 2, "the video's second paragraph slot"),
  ],
  slot: {
    heading: slot("open slot heading — what will fill this slot"),
    body: slot("open slot body — what the slot waits for"),
  },
} as const;
