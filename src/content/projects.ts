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

export interface ProjectEntry {
  slug: string;
  index: string;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  year: string;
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
    slug: "this-archive",
    index: "01",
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
