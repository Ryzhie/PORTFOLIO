export type ProjectStatus =
  | "completed"
  | "ongoing"
  | "experimental"
  | "planned";

export type ProjectCategory =
  | "Software"
  | "Engineering & Electronics"
  | "Robotics & Mechatronics"
  | "AI & Experiments"
  | "Creative";

export interface ProjectEvidence {
  /** Path or URL of a photograph or scan that belongs to this entry. */
  src: string;
  alt: string;
  caption: string;
}

/**
 * What a reader can actually open for an entry, or the plain statement that
 * nothing is published. Every entry carries one, so no page can quietly omit
 * the block that keeps the word "evidence" meaning something.
 */
export type ProjectHolding =
  | {
      /** A repository, file or photograph that exists on the public record. */
      href: string;
      /** The link text: what the thing is, in a few words. */
      label: string;
      /** One line on what the reader will find there. */
      detail: string;
    }
  | {
      /** What is missing, said plainly. Rendered after "Nothing yet." */
      missing: string;
    };

export interface ProjectEntry {
  slug: string;
  title: string;
  /** Absent when the field is genuinely not known yet. The record says so
   *  instead of filing a guess. */
  category?: ProjectCategory;
  status: ProjectStatus;
  year?: string;
  pendingDisclosure: boolean;
  summary: string;
  overview?: string;
  motivation?: string;
  decisions?: string[];
  challenges?: string[];
  lessons?: string[];
  nextSteps?: string[];
  /** Filed photographs or measurements. Rendered as halftone plates that
   *  resolve under the cursor. */
  evidence?: ProjectEvidence[];
  /** The artefact, or what is missing. See "What I have of it" on the record. */
  holding?: ProjectHolding;
  /** What would fill this record. Rendered under "What the record will need". */
  needed?: string[];
  tags: string[];
  accentTone: string;
}

/**
 * Field notes, not a portfolio of trophies.
 * Each entry is labelled by how far it actually got:
 * completed · ongoing · experimental.
 * Nothing here claims a result that hasn't been observed.
 *
 * This register holds things that were built. The local-model work, the Arch
 * daily driver, the Kindle and the bench practice are investigations, and they
 * live in `/explorations` (src/content/explorations.ts) where a missing
 * conclusion is allowed to be the result.
 */
export const projects: ProjectEntry[] = [
  {
    slug: "pzyche",
    title: "Pzyche",
    category: "Software",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "A Rust workspace for one local SQLite store shared by a desktop app, a terminal client and an offline study app. The private repository is the current work.",
    overview:
      "Pzyche holds learning, writing, knowledge and chat state in one SQLite database. Conversations, knowledge nodes, writing revisions, learning goals and practice records are reachable from a native desktop app and a terminal client that read the same store. A separately launchable study app, A*ISK, keeps its own database so it can run without the desktop.",
    motivation:
      "I wanted the things I learn, write and ask to build on each other, and to keep the state on my own machine and in one place I could inspect.",
    decisions: [
      "One SQLite store owns conversations, knowledge nodes, relationships, writing revisions, learning goals and practice records; the terminal and desktop share it.",
      "The desktop talks to an OmniRoute-compatible OpenAI endpoint; the model is a configured dependency, not the product.",
      "A*ISK runs offline-first with its own database, and reuses Pzyche's storage crate so shared state stays possible without coupling the apps.",
      "Stored model output must match a fixed, versioned lesson-block set with no executable code; generated lessons stay drafts until saved.",
    ],
    challenges: [
      "Cross-chat retrieval is keyword overlap over the last 500 saved conversations, with no semantic ranking yet.",
      "Live provider behaviour is unverified; tests use loopback fixtures and synthetic databases.",
      "The earlier Python prototype is a historical branch; the active implementation is the Rust workspace.",
    ],
    lessons: [
      "A shared store needs stale-write protection before it needs features: a stale window cannot replace a newer turn.",
      "The useful boundary for AI-assisted lessons is a closed block type that can be validated, not free-form generated code.",
      "Keeping automated checks offline makes the test suite cheap enough to run before every commit.",
    ],
    nextSteps: [
      "A fixed set of prompts run against one local model size at a time, with tokens per second and quality failure recorded.",
      "Finish the lesson and recall flows the component status marks as unverified.",
      "Make the repository public once the public-facing readme and status record have been reviewed for private paths.",
    ],
    needed: [
      "Public access: the repository is private today, so the register holds no public link.",
      "A screenshot of the desktop app with synthetic data, and a copy of the verified component status.",
    ],
    holding: {
      missing:
        "the repository is private. A readme, component status and roadmap are written; there is no public link yet.",
    },
    tags: ["Rust", "SQLite", "egui"],
    accentTone: "iris",
  },
  {
    slug: "hypertroph",
    title: "Hyphe",
    category: "Software",
    status: "completed",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "An offline-first progressive-overload workout tracker for the web. It runs at ryzhie.github.io/hypertroph/ and recommends the next session from a pure rule engine.",
    overview:
      "Hyphe stores exercises, splits, sessions, drafts and progress in IndexedDB through Dexie, so it works without a backend. A session is evaluated by a deterministic rule engine over the top set, the rep range, RPE and an in-window Epley estimate; the result is an increase, hold, deload or re-acclimation instruction for the next time an exercise appears.",
    motivation:
      "I wanted a tracker that says what to lift next without being tied to an account or a service, and that keeps its data on the device.",
    decisions: [
      "Progress and drafts stay in a local IndexedDB database; no account or server is involved.",
      "Epley e1RM is tracked in a bounded history, and only the recent window counts toward the current best, so a stale personal best cannot inflate the recommendation.",
      "AI assistance is opt-in: the app exports a structured prompt and imports the reply, so no model runs inside it.",
      "Apple Health import and CSV export are local file operations; Google sign-in holds no backend state.",
    ],
    challenges: [
      "The rule engine has many session states (increase, hold, hold at high RPE, deload, re-acclimation, range bump), so each is covered by tests rather than one integration path.",
      "Layoffs must not read as stalls, and a rep-range change has to reset the stall counters.",
      "Releasing to GitHub Pages needs the base path carried through the PWA manifest, service worker scope and icons.",
    ],
    lessons: [
      "A pure function over the last state and today's top set is easier to test and reason about than updates spread across UI handlers.",
      "The most useful metric for progression is the recent window, not the all-time best.",
      "Session drafts need persistence and a generation guard so a resumed session cannot overwrite newer state.",
    ],
    nextSteps: [
      "Add a versioned export file covering the full database, not just sessions and weight.",
      "Run a first-use walkthrough against a fresh install and record the result with a screenshot.",
    ],
    holding: {
      href: "https://github.com/Ryzhie/hypertroph",
      label: "Ryzhie/hypertroph",
      detail:
        "the repository and the live PWA it deploys, with the algorithm and tests beside the app.",
    },
    tags: ["React", "TypeScript", "Vite", "Dexie", "Vitest"],
    accentTone: "iris",
  },
  {
    slug: "iridescent",
    title: "Iridescent",
    category: "Software",
    status: "experimental",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "A Quartz digital garden in progress, built on a fork of Jacky Zhao's Quartz 4. The repository exists; the notes are not public yet.",
    overview:
      "The repository is a Quartz 4 site with its own configuration and content folder. Quartz renders Obsidian-style markdown, wikilinks and typed frontmatter at build time, and the fork keeps the upstream MIT licence.",
    motivation:
      "A personal notes site should share the same folder I write in, so a note is published by committing it.",
    decisions: [
      "The site is a Quartz 4 fork rather than a separate app, so one content folder feeds both Obsidian and the build.",
      "A custom configuration sets the palette, fonts and en-GB locale while leaving the build plugins as upstream ships them.",
      "The configuration still points at the upstream base URL; I have not set the real address.",
    ],
    challenges: [
      "No notes have been written into the content folder yet, and GitHub Pages does not serve this repository.",
      "The fork credit and the upstream licence have to stay intact as the configuration changes.",
    ],
    lessons: [
      "A static site generator with a strict content schema fails the build when a note is malformed, which is what I want for a vault.",
      "A base URL is part of the content, not deployment; leaving the upstream address costs a redirect later.",
    ],
    nextSteps: [
      "Set the real base URL and add a first note.",
      "Serve the build publicly and link it from the archive.",
    ],
    holding: {
      href: "https://github.com/Ryzhie/OI",
      label: "Ryzhie/OI",
      detail:
        "the fork's source, configuration and content folder. The site is not published yet.",
    },
    tags: ["Quartz", "TypeScript", "Markdown"],
    accentTone: "iris",
  },
  {
    slug: "pythy",
    title: "Pythy",
    category: "Software",
    status: "completed",
    year: "2024",
    pendingDisclosure: false,
    summary:
      "Snake in a single Pygame file, written while learning Python. The repository is private and the code is not written up.",
    overview:
      "A 600 by 600 window, a 50-pixel grid, a snake kept as a list of rectangles and an apple placed at random on the grid. The loop redraws the board, moves the body one segment along and resets the snake when the head leaves the window or meets the body.",
    motivation:
      "I wanted a first project of my own on GitHub while learning Python, and a game with a visible result was the quickest way to see whether the code worked.",
    decisions: [
      "One file and one dependency, Pygame, so the whole program can be read in a sitting.",
      "The snake is a list of rectangles; each frame the body shifts into the previous head position.",
    ],
    challenges: [
      "The apple can land on the snake, because its position is drawn at random without checking the body.",
      "There is no score display and no pause; the game restarts on death.",
    ],
    lessons: [
      "A game loop is a small state machine, and the first version made the reset path the easiest thing to get wrong.",
      "The first repository is worth keeping even when the code is small; it shows where the record began.",
    ],
    nextSteps: [
      "Keep the apple off the snake and add a score readout.",
      "Write a readme that says how to run it and what it does not do yet.",
    ],
    holding: {
      missing:
        "the repository is private. The file is a single Python script and there is no readme beyond a line saying it is an early project.",
    },
    tags: ["Python"],
    accentTone: "iris",
  },

  {
    slug: "this-archive",
    title: "This archive",
    category: "Software",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "The site you're reading — built to hold a record of learning rather than a list of claims.",
    overview:
      "Next.js on the App Router with TypeScript, and the writing kept in local content modules rather than a database or a CMS. Every route is rendered on the server, so the text of a page is in its HTML before any JavaScript runs.",
    motivation:
      "Most personal sites are a résumé with animations. I wanted something that stays useful after the first application cycle.",
    decisions: [
      "Content lives in src/content as TypeScript modules, so an entry is a file I edit rather than a dashboard I log into.",
      "One closed set of design tokens — five type sizes, six spacing steps, one accent — enforced by a script that fails the build when a value is off the scale.",
      "The pages read with JavaScript switched off: the text is rendered on the server and nothing has to hydrate it.",
    ],
    nextSteps: [
      "Publish one entry per finished experiment, with the evidence attached.",
      "Dates on every entry and a feed, neither of which the site has yet.",
    ],
    holding: {
      href: "https://github.com/Ryzhie/PORTFOLIO",
      label: "Ryzhie/PORTFOLIO",
      detail:
        "the public source of this site, including the content files these pages are built from.",
    },
    tags: ["Next.js", "TypeScript", "Design"],
    accentTone: "iris",
  },
];

const STATUS_ORDER: ProjectStatus[] = [
  "completed",
  "ongoing",
  "experimental",
  "planned",
];

/**
 * The statuses the register actually files, in the order a reader meets them.
 * Derived from the entries, so a filter can only be offered for a status
 * something carries, and a count cannot drift from the rows beneath it.
 */
export const filedStatuses: ProjectStatus[] = STATUS_ORDER.filter((status) =>
  projects.some((entry) => entry.status === status),
);

export function getProjectBySlug(slug: string): ProjectEntry | undefined {
  return projects.find((p) => p.slug === slug);
}
