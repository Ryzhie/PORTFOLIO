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
   *  resolve under the cursor. */
  evidence?: ProjectEvidence[];
  /** The artefact, or what is missing. See "What I have of it" on the record. */
  holding: ProjectHolding;
  tags: string[];
  accentTone: string;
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
    holding: {
      missing:
        "No prompt set and no benchmark numbers are published. Measuring tokens per second properly is what comes next.",
    },
    tags: ["Ollama", "Qwen", "Quantisation", "Linux"],
    accentTone: "iris",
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
    holding: {
      missing:
        "No install procedure and no config files are published. Writing the rebuild down is what comes next.",
    },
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
    holding: {
      missing:
        "No photographs and no written procedure. Documenting it while it is still reproducible is what comes next.",
    },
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
    holding: {
      missing:
        "No photographs and no measurements. One closed loop, written up with both, is what comes next.",
    },
    tags: ["Arduino", "Pi", "Steppers", "Power"],
    accentTone: "teal",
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
 * Derived from the entries, so a filter is only ever offered for a status
 * something carries and its count cannot drift from the rows beneath it.
 */
export const filedStatuses: ProjectStatus[] = STATUS_ORDER.filter((status) =>
  projects.some((entry) => entry.status === status),
);

export function getProjectBySlug(slug: string): ProjectEntry | undefined {
  return projects.find((p) => p.slug === slug);
}
