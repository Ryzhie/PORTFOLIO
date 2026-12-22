import type { ArtefactKind } from "@/components/projects/artefacts/Artefact";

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
  /** The object that stands beside this record in the register's margin, if
   *  there is a real one to draw. Only entries whose object exists claim it. */
  artefact?: ArtefactKind;
}

/**
 * Field notes, not a portfolio of trophies.
 * Each entry is labelled by how far it actually got:
 * completed · ongoing · experimental.
 * Nothing here claims a result that hasn't been observed.
 */
export const projects: ProjectEntry[] = [
  {
    slug: "local-models",
    index: "01",
    title: "Local models on a laptop",
    category: "AI & Experiments",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "Running language models at home instead of renting them — to find out where the hardware actually gives out.",
    overview:
      "A ThinkPad P14s with 48 GB of memory, Ollama, and whichever Qwen variant fits. The interesting part isn't the chat: it's watching quality fall away as you quantise further, and learning to trade accuracy for the memory you actually have.",
    motivation:
      "Renting inference teaches you how to prompt. Running it locally teaches you what a model costs — in memory, in heat, in tokens per second.",
    decisions: [
      "Kept the models local so the experiments stay repeatable after the API prices change.",
      "Used quantised weights as the variable, since model size is the hard constraint on a laptop.",
    ],
    lessons: [
      "Memory is usually the ceiling before compute is.",
      "A smaller model that fits and runs quickly is often more useful than a large one that swaps.",
    ],
    nextSteps: [
      "Benchmark the same handful of prompts across model sizes instead of judging by feel.",
      "Document tokens per second properly rather than estimating it from a watch.",
    ],
    tags: ["Ollama", "Qwen", "Quantisation", "Linux"],
    accentTone: "iris",
    artefact: "laptop",
  },
  {
    slug: "ryoku-daily-driver",
    index: "02",
    title: "Arch as a daily driver",
    category: "Software",
    status: "ongoing",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "Daily-driving an Arch-based system and configuring it by hand — because fixing it is the only way I've learned how it works.",
    overview:
      "Ryoku Linux on an Arch base, configured from a terminal rather than a settings menu. Most of the value is in the failures: the boot that broke after an update, the package conflict, the config file that had to be understood before it could be corrected.",
    motivation:
      "A system I didn't build is a system I can only use. I wanted to know where everything lives.",
    lessons: [
      "Reading the log tells you what broke. Guessing tells you what you hoped broke.",
      "Back up the config before changing the config.",
    ],
    nextSteps: [
      "Keep a written install and recovery procedure so a rebuild isn't an afternoon lost.",
    ],
    tags: ["Arch", "Linux", "Config", "Terminal"],
    accentTone: "teal",
  },
  {
    slug: "kindle-jailbreak",
    index: "03",
    title: "Kindle, unsealed",
    category: "Engineering & Electronics",
    status: "completed",
    year: "2025",
    pendingDisclosure: false,
    summary:
      "Jailbreaking an e-reader to find out what the manufacturer had hidden and what the hardware could still do.",
    overview:
      "A small, contained experiment in taking a locked device apart at the software level: finding the path in, changing what the launcher would show, and living with a device that is now my responsibility to keep working.",
    motivation:
      "Cheapest way to own a device fully: buy one that isn't meant to be opened.",
    lessons: [
      "Modifying something is the fastest way to understand it.",
      "Once you're responsible for the device, every update is a decision.",
    ],
    nextSteps: ["Document the procedure while it is still reproducible."],
    tags: ["Hardware", "Firmware", "Reverse engineering"],
    accentTone: "amber",
  },
  {
    slug: "bench-practice",
    index: "04",
    title: "Bench practice",
    category: "Robotics & Mechatronics",
    status: "experimental",
    year: "2026",
    pendingDisclosure: false,
    summary:
      "Arduino, Raspberry Pi, steppers, servos and buck converters — the components come first, the completed machine comes later.",
    overview:
      "I am honest about the order of things here: this is familiarity, not a finished robot. Motor drivers, power rails and a controller, learned one component at a time, with no claim to have built the system end to end yet.",
    motivation:
      "Mechatronics is the direction I keep pointing at. The only way in is to have touched the parts.",
    challenges: [
      "Getting power right before getting code right — a buck converter is less forgiving than a compiler.",
    ],
    nextSteps: [
      "Finish one small closed-loop system: sense, decide, move, and show the measurement.",
      "Write the build up with photographs and numbers, not adjectives.",
    ],
    tags: ["Arduino", "Pi", "Steppers", "Power"],
    accentTone: "teal",
    artefact: "arm",
  },
  {
    slug: "this-archive",
    index: "05",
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
