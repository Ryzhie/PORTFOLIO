/**
 * The non-professional half of RYZHE: what Rishi does when nobody is grading
 * it. `/journey` owns qualifications, experience and skills; this file owns the
 * hobbies, and every entry carries the same three-word level the record uses.
 *
 * Nothing here is invented. Where the evidence does not exist (a reading list,
 * a drawing, a showreel) the entry says so and the component renders an empty
 * slot rather than filling it.
 */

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
  lede: "What I do when there is nothing to hand in. The qualifications and the work experience are on the journey page; this is everything else. Each entry carries one of the three levels the record uses, and it is *the honest one*.",
} as const;

export const cube = {
  level: "Practised" as HobbyLevel,
  title: "Rubik's cube",
  body: [
    "I solve a 3×3 in *under thirty seconds*. My best single solve is 15.876 seconds, and those are the only two numbers I have kept.",
    "No average, no split times, no history. The 15.876 came off a stopwatch at home, so it is *a good single* rather than a competition result, and it is the only figure on this page with three decimals in it.",
  ],
  gaugeNote:
    "Fifteen-point-eight-seven-six is the fastest I have actually had it. Thirty is the ceiling I claim.",
} as const;

export const guitar = {
  level: "Familiar" as HobbyLevel,
  title: "Guitar",
  body: [
    "Self-taught and intermediate, with practice that arrives in bursts and then disappears for a month. I am not listing songs, grades or a repertoire, because that is exactly the part that would be invented.",
    "The part worth showing is the mechanics. A guitar string is a standing wave, and where you pluck it decides *which harmonics you actually excite*. Pluck the middle and the even ones vanish, because the middle is a node for all of them. It is the same superposition I do in physics, with worse tuning.",
  ],
} as const;

export const sketching = {
  level: "Familiar" as HobbyLevel,
  title: "Sketching",
  body: [
    "I can draw. The evidence is two certificates from two schools eight years apart: I drew in bursts and never kept a sketchbook running.",
    "Both are real documents rather than reproductions. Each plate is a halftone, and the scan underneath *resolves when you put a cursor on it*.",
  ],
  hint: "Hover or tap a plate and the scan underneath resolves. It opens on focus for the keyboard too.",
  slots: {
    heading: "A drawing of my own",
    body: "No scan yet. One may come.",
  },
} as const;

export const certificates: CertificateScan[] = [
  {
    image: "/certificates/hobbies/aakar-certificate-of-art-2014.webp",
    aspect: "1600 / 961",
    alt: "Aakar Art and Craft certificate of art, awarded to Rishi Patel in 2014, with the level and achievement filled in by hand.",
    award: "Certificate of Art",
    body: "Aakar Art & Craft, Ahmedabad",
    date: "29 May 2014",
    note: "The level field is handwritten: “art & craft”, achievement “the mastery”. No ranked place is printed, so none is claimed.",
  },
  {
    image:
      "/certificates/hobbies/camel-art-contest-2022-primary-award-1st-group-e.webp",
    aspect: "1600 / 1058",
    alt: "Camel Art Contest 2022 primary award certificate, first prize, primary level, group E, awarded to Rishi Patel.",
    award: "Primary Award, 1st prize, group E",
    body: "Camel Art Contest, St Kabir School",
    date: "2022",
    note: "Signed by the contest chairman. The group is printed on the certificate; nothing about the entry that won is recorded anywhere.",
  },
];

export const reading = {
  level: "Familiar" as HobbyLevel,
  title: "Reading",
  body: [
    "I read, and I want to write about what I read. That is the ambition. The list is shelved in the gallery now: the books stand on the shelf there, and each one carries an open slot for the write-up.",
  ],
  shelf: {
    heading: "The notes are still owed.",
    body: "This shelf prints what I finished and when, with what it left behind. The books are on the shelf in the gallery; the write-ups land there as I file them.",
    waiting: "First entry to come",
  },
  // The list stands on the shelf in the gallery. This shelf takes a finished
  // date and a note per book, and neither has been given yet, so it stays an
  // empty state.
  entries: [] as ShelfEntry[],
} as const;

export const music = {
  level: "Familiar" as HobbyLevel,
  title: "Music",
  body: [
    "Listening is the one thing I can do for three hours straight and still call work. This radio plays five stations of music generated in the browser, with a hiss between them and *nothing that loops back around*, so it can sit under a maths paper without going stale.",
    "The header keeps the small sound switch; the dial lives in the dock at the bottom of every page.",
  ],
  hint: "Drag the dial in the dock, or tap a station to tune.",
  /** Playlist URLs he has picked, each `https://open.spotify.com/playlist/<id>`.
   *  The page renders each as the official Spotify embed; absent until he
   *  picks, and the plate says so instead of inventing one. */
  spotifyPlaylists: [] as string[],
} as const;

export const radio = {
  stations: [
    { id: "warm", name: "Warm", frequency: "93.0", bed: "rain" },
    { id: "blue", name: "Blue", frequency: "98.0", bed: "fire" },
    { id: "keys", name: "Keys", frequency: "103.0", bed: "forest" },
    { id: "drift", name: "Drift", frequency: "108.0", bed: "wind" },
    { id: "night", name: "Night", frequency: "113.0", bed: "rain" },
  ],
  band: { low: 93, high: 113 },
} as const;

export const video = {
  level: "Exploring" as HobbyLevel,
  title: "Video and presentations",
  body: [
    "I edit in CapCut, and I built the presentations for GCSE Business. One of them took a class vote, which is my word against a room of fifteen-year-olds and not something this page can prove.",
    "Neither file has been sent to me, so the slot stays empty rather than filled with a stand-in.",
  ],
  slot: {
    heading: "Reserved for a clip and a deck",
    body: "A CapCut edit and the Business presentation. Both exist; neither has arrived.",
  },
} as const;
