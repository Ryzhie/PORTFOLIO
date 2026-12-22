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

/** The eight parts every record is made of, in the order the ruler reads them. */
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
  index: string;
  title: string;
  /** Absent when the field is genuinely not known yet. The register says so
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
   *  resolve under the cursor; entries without any show the empty slot. */
  evidence?: ProjectEvidence[];
  tags: string[];
  accentTone: string;
  /** One honest line for a part of the record that exists but has not been
   *  written yet. A listed part stays visible and renders the line, so a
   *  record still being collected reads as open rather than broken. */
  unfiled?: Partial<Record<RecordSectionKey, string>>;
  /** What has to arrive for those parts to be filled. */
  needed?: string[];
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
    index: "01",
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
    accentTone: "iris",
  },
  {
    slug: "this-archive",
    index: "02",
    title: "This archive",
    category: "Software",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "The site you're reading — built to hold a record of learning rather than a list of claims.",
    overview:
      "Next.js, TypeScript and a local content layer, so every entry here is a file I can edit rather than a dashboard I have to log into. The rule for the whole site: if it isn't true yet, it says how far it got.",
    motivation:
      "Most personal sites are a résumé with animations. I wanted something that stays useful after the first application cycle.",
    nextSteps: [
      "Publish one entry per finished experiment, with the evidence attached.",
      "Keep the writing section empty until there is something worth reading in it.",
    ],
    tags: ["Next.js", "TypeScript", "Design"],
    accentTone: "iris",
  },
];

export const projectCategories: Array<"All" | ProjectCategory> = [
  "All",
  "Software",
  "Engineering & Electronics",
  "Robotics & Mechatronics",
  "AI & Experiments",
  "Creative",
];

export const projectStatuses: Array<"All" | ProjectStatus> = [
  "All",
  "completed",
  "ongoing",
  "experimental",
  "planned",
];

export function getProjectBySlug(slug: string): ProjectEntry | undefined {
  return projects.find((p) => p.slug === slug);
}
