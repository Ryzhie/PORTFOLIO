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
    slug: "krypt-on",
    title: "KRYPT//ON",
    status: "ongoing",
    pendingDisclosure: true,
    summary:
      "KRYPT//ON is an ongoing OCR A-Level Computer Science NEA: a substantial software system being developed from requirements through design, implementation, testing and evaluation. The project is still in progress, so this page records what can be responsibly shared while the system and its documentation continue to settle.",
    motivation:
      "The NEA assesses the complete engineering process: investigate a real problem, analyse the requirements, design a solution, implement it, test it systematically and evaluate the result. That process is what the project demonstrates, and what each stage of it produces is filed here as it can responsibly be shared.",
    nextSteps: [
      "The system is still being built; the record follows the build.",
      "Each part still open is filled when its evidence exists, and not before.",
    ],
    holding: {
      missing:
        "The system is being developed and its documentation is still settling; the link that belongs in this slot is filed when the evidence is.",
    },
    needed: [
      "What problem it investigates: the real problem the NEA is built around, described here when it can be shared.",
      "What it is built with: the languages and libraries it actually runs on, filed when the documentation settles.",
      "Where the process stands: what investigating, analysing, designing, implementing, testing and evaluating have each produced, with the evidence for each stage.",
      "Evidence: a repository link, a screenshot, a measurement or a log, each attached when there is something real to file.",
    ],
    tags: [],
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
      "Next.js on the App Router with TypeScript, and the writing kept in local content modules rather than a database or a CMS. Every route is *rendered on the server*, so the text of a page is in its HTML before any JavaScript runs.",
    motivation:
      "Most personal sites are *a résumé with animations*. I wanted something that stays useful after the first application cycle.",
    decisions: [
      "Content lives in src/content as TypeScript modules, so an entry is *a file I edit* rather than a dashboard I log into.",
      "One closed set of design tokens — five type sizes, six spacing steps, one accent — enforced by a script that fails the build when a value is off the scale.",
      "The pages read with JavaScript switched off: the text is rendered on the server and *nothing has to hydrate it*.",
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
