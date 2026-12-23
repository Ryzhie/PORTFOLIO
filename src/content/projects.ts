/**
 * The work-status vocabulary, one of the site's two badge taxonomies (see
 * docs/TAXONOMY.md). It says how far a piece of *work* has got — never how
 * confident its author is, which is the other taxonomy and belongs to the
 * hobbies and the skills ledger. A project badge carries exactly one of these
 * words and nothing from the confidence scale.
 */
export type ProjectStatus =
  | "planned"
  | "ongoing"
  | "resolved"
  | "archived";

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

/**
 * One named slot in a progress band: what will fill it, and nothing more.
 * A slot is visible emptiness — the name and the line that says what it
 * waits for, never a claim wearing a slot's clothes.
 */
export interface ProjectProgressSlot {
  name: string;
  fills: string;
}

/**
 * The honest progress band: the phase stated only as the status the record
 * can defend, named slots that stay visibly empty until real, the next
 * milestone as a slot rather than a claim, and the day the record was last
 * verified. It takes the place of "what I have of it" for a record whose
 * artefact is still being built.
 */
export interface ProjectProgress {
  /** Why no stage of the process is claimed. Stated after the status word. */
  phase: string;
  /** The named slots. Each stays empty until its evidence exists. */
  slots: ProjectProgressSlot[];
  /** The next-milestone slot's line: what it waits for, never a milestone. */
  milestone: string;
  /** The day every line on the record was last checked, `YYYY-MM-DD`. */
  lastVerified: string;
}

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
  /** The honest progress band. See "Where it stands" on the record. */
  progress?: ProjectProgress;
  /** What would fill this record. Rendered under "What the record will need". */
  needed?: string[];
  tags: string[];
  accentTone: string;
}

/**
 * Field notes, not a portfolio of trophies.
 * Each entry is labelled by how far the work actually got, in the work-status
 * vocabulary: planned · ongoing · resolved · archived.
 * Nothing here claims a result that hasn't been observed. A direction still
 * under test is not a project: it is an investigation, and it lives in
 * `/explorations` (src/content/explorations.ts) where a missing conclusion is
 * allowed to be the result.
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
    progress: {
      phase:
        "The stage the work has reached is not on file yet, and no stage is claimed here before its evidence exists.",
      slots: [
        {
          name: "The problem it investigates",
          fills:
            "The real problem the NEA is built around — described here when it can be shared.",
        },
        {
          name: "What it is built with",
          fills:
            "The languages and libraries it actually runs on — filed when the documentation settles.",
        },
        {
          name: "Where the process stands",
          fills:
            "What investigating, analysing, designing, implementing, testing and evaluating have each produced, with the evidence for each stage.",
        },
        {
          name: "Evidence",
          fills:
            "A repository link, a screenshot, a measurement or a log — each attached when there is something real to file.",
        },
      ],
      milestone:
        "Named here when the project reaches one that can be shared. Nothing is claimed before that.",
      lastVerified: "2026-12-22",
    },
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
  "planned",
  "ongoing",
  "resolved",
  "archived",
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
