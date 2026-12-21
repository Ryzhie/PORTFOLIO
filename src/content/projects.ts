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
  tags: string[];
  accentTone: string;
}

export const projects: ProjectEntry[] = [
  {
    slug: "krypt-on",
    index: "01",
    title: "KRYPT//ON",
    category: "Software",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: true,
    summary:
      "Public description pending owner confirmation. This slot is reserved for the verified summary, scope, and current status.",
    overview:
      "Detailed documentation is intentionally withheld until the owner confirms what can be publicly disclosed about this project.",
    motivation: "[Owner to add: why this project was undertaken and the core question explored.]",
    decisions: [
      "[Owner to add: key architectural, design, or algorithmic decisions.]",
    ],
    challenges: [
      "[Owner to add: technical challenges and current limitations.]",
    ],
    lessons: [
      "[Owner to add: what has been learned so far.]",
    ],
    nextSteps: [
      "[Owner to add: planned iterations or milestones.]",
    ],
    tags: ["Pending Disclosure", "Editable Slot"],
    accentTone: "#7CA5B8",
  },
  {
    slug: "strata",
    index: "02",
    title: "Strata",
    category: "AI & Experiments",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: true,
    summary:
      "Public description pending owner confirmation. Reserved for verified technical goals, progress, and documentation.",
    overview:
      "Detailed documentation is intentionally withheld until the owner confirms the exact public-facing description and current status.",
    motivation: "[Owner to add: problem or investigation driving Strata.]",
    decisions: [
      "[Owner to add: setup, tooling, and system choices.]",
    ],
    challenges: [
      "[Owner to add: issues encountered and open questions.]",
    ],
    lessons: [
      "[Owner to add: insights gained during setup and testing.]",
    ],
    nextSteps: [
      "[Owner to add: next technical steps.]",
    ],
    tags: ["Pending Disclosure", "Editable Slot"],
    accentTone: "#D4A373",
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
