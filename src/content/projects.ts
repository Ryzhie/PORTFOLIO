import { slot, slotN, slotNN, skeletonBuilt } from "./skeleton";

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
}

/**
 * The register, as a skeleton.
 *
 * Both slugs stay (the routes, the redirects and the OG cards address them),
 * the status words stay (they are the taxonomy the badges draw), and every
 * line of record is a labelled slot. The second record drops its year on
 * purpose so the plate's "year not on file" state stays visible — that state
 * is one of the pieces the design has to carry.
 */

export const projects: ProjectEntry[] = [
  {
    slug: "krypt-on",
    title: slotNN("record title", 1, "the register row and the plate's h1"),
    status: "ongoing",
    pendingDisclosure: true,
    summary: slotNN(
      "record lede", 1,
      "the one sentence the row and the plate print",
    ),
    motivation: slotNN("record objective", 1, "the objective's slot"),
    nextSteps: [slotN("next step", 1)],
    progress: {
      phase: slot("progress phase — why no stage is claimed"),
      slots: [1, 2, 3, 4].map((n) => ({
        name: slotNN("progress slot", n, "the slot's name"),
        fills: slotNN("progress slot", n, "the line on what waits here"),
      })),
      milestone: slot("milestone slot — named when the record reaches one"),
      lastVerified: skeletonBuilt,
    },
    tags: [],
  },

  {
    slug: "this-archive",
    title: slotNN("record title", 2, "the register row and the plate's h1"),
    category: "Software",
    status: "ongoing",
    pendingDisclosure: false,
    summary: slotNN(
      "record lede", 2,
      "the one sentence the row and the plate print",
    ),
    overview: slotNN("record background", 2, "the background's slot"),
    motivation: slotNN("record objective", 2, "the objective's slot"),
    decisions: [1, 2, 3].map((n) => slotNN("decision line", n, "a rule the build follows")),
    nextSteps: [slotN("next step", 1), slotN("next step", 2)],
    holding: {
      href: "https://github.com/Ryzhie/PORTFOLIO",
      label: slot("holding label"),
      detail: slot("holding detail — what the reader opens"),
    },
    tags: [slotN("tag", 1), slotN("tag", 2), slotN("tag", 3)],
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
