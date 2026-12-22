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

/** The eight parts a record is made of. A part that a record declares but has
 *  not written yet renders its own honest line rather than disappearing. */
export type RecordSectionKey =
  | "objective"
  | "background"
  | "investigation"
  | "implementation"
  | "evidence"
  | "results"
  | "reflection"
  | "next";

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
  holding: ProjectHolding;
  /** One honest line for a part the record names but has not written, so the
   *  part keeps its slot instead of vanishing. */
  unfiled?: Partial<Record<RecordSectionKey, string>>;
  /** What would fill this record. Rendered under "What this record needs". */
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
    slug: "strata",
    title: "Strata",
    status: "ongoing",
    pendingDisclosure: false,
    summary:
      "The technical project I am working on now. The write-up is still to come, so the record holds the shape of it and names what each part is missing.",
    unfiled: {
      objective:
        "Nothing written down yet. The record has the name and nothing about what Strata is for.",
      background:
        "No description, no start date and no history. The record starts from the name.",
      investigation:
        "No investigation on file. What the work had to solve has not been recorded.",
      implementation:
        "No stack on file. The tools Strata is built from have not been named for this record.",
      evidence:
        "No screenshot, repository link or measurement has been filed with this record.",
      results:
        "Nothing has been measured, so there is no result to report.",
      reflection:
        "Nothing to reflect on until the work itself is written down.",
      next:
        "A next step needs the description first.",
    },
    needed: [
      "What it does: a sentence or two on the problem, and what Strata does about it.",
      "What it is built with: the languages, libraries and hardware it actually runs on.",
      "What state it is in, and when it started.",
      "Evidence: a repository link, a screenshot, a measurement or a log.",
    ],
    tags: [],
    holding: {
      missing:
        "No repository, screenshot or measurement exists for this record yet, because the record itself is still being written.",
    },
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
