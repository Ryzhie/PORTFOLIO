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
    summary: "An ongoing software project with public notes being developed as the system settles.",
    overview: "The project is active and its public documentation will grow with the work.",
    tags: ["Ongoing", "Software"],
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
    summary: "An ongoing experiment at the intersection of AI, systems, and structured curiosity.",
    overview: "The experiment is active and its public documentation will grow with the work.",
    tags: ["Ongoing", "AI & Experiments"],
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
