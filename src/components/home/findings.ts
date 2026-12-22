/**
 * The sentences the work left behind, each tied to the entry it came from.
 * Every one of them straddles two fields — a converter and a compiler, a
 * quantised weight and a memory ceiling — which is the point of the list.
 * Nothing here is a subject catalogue entry.
 */
export interface Finding {
  slug: string;
  /** Where the note lives: a project page, or an anchored entry on
   *  `/explorations`, which publishes its questions on one page. */
  href: string;
  claim: string;
  source: string;
}

export const findings: Finding[] = [
  {
    slug: "bench-practice",
    href: "/explorations#bench-practice",
    claim:
      "A buck converter is less forgiving than a compiler, so the power rail gets right before the code does.",
    source: "Bench practice",
  },
  {
    slug: "local-models",
    href: "/explorations#local-models",
    claim:
      "Quantising further is an arithmetic decision that arrives as a memory ceiling: accuracy goes before fit does.",
    source: "Local models on a laptop",
  },
  {
    slug: "kindle-jailbreak",
    href: "/explorations#kindle-jailbreak",
    claim:
      "Once I have modified a device, every update becomes a decision I own rather than one I receive.",
    source: "Kindle, unsealed",
  },
  {
    slug: "ryoku-daily-driver",
    href: "/explorations#ryoku-daily-driver",
    claim:
      "A system I did not build is one I can only use. Reading the log is where that stops being true.",
    source: "Arch as a daily driver",
  },
  {
    slug: "this-archive",
    href: "/projects/this-archive",
    claim:
      "If it is not true yet, it says how far it got instead of how good it sounds.",
    source: "This archive",
  },
];
