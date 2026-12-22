import type { ArtefactKind } from "@/components/projects/artefacts/Artefact";

export type ExplorationState = "open" | "parked" | "resolved";

/**
 * What a reader can actually open for an entry, or the plain statement that
 * there is nothing. Every entry carries one, so an exploration can never
 * describe work without saying whether any of it can be inspected. The
 * register's record pages use the same shape.
 */
export type ExplorationHolding =
  | {
      /** A repository, file or measurement that exists on the public record. */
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
 * One page of a lab notebook: the question that started it, what was tried,
 * what came back, and what is still loose. Deliberately shorter than a project
 * record — an exploration is allowed to end without a conclusion, and "nothing
 * conclusive yet" is a result that gets written down like any other.
 */
export interface ExplorationEntry {
  slug: string;
  /** The thing being asked, in the words it was asked in. */
  question: string;
  state: ExplorationState;
  /** When it started, at the precision actually known. */
  since: string;
  /** What the question is being asked of: the machine, the bench, the parts. */
  on: string;
  /** What was done, in the order it was done. */
  tried: string[];
  /** What came back, including the case where nothing did. */
  found: string[];
  /** What is still loose. An entry with an empty list here is finished. */
  open: string[];
  /** The artefact, or what is missing. See "What I have of it" on the page. */
  holding: ExplorationHolding;
  /** The object on the bench for this question, drawn in the page's margin.
   *  Only the entries whose object exists claim one. */
  artefact?: ArtefactKind;
}

export const explorationStateLabel: Record<ExplorationState, string> = {
  open: "Open",
  parked: "Parked",
  resolved: "Resolved",
};

const STATE_ORDER: ExplorationState[] = ["open", "parked", "resolved"];

/**
 * The bench. Open questions lead, because the page is a record of what is still
 * being turned over; resolved entries sit underneath as the settled ones.
 */
export const explorations: ExplorationEntry[] = [
  {
    slug: "local-models",
    artefact: "laptop",
    question: "How much model does 48 GB of laptop hold?",
    state: "open",
    since: "2026",
    on: "ThinkPad P14s, 48 GB, Ollama, Qwen",
    tried: [
      "Ran Qwen at descending quantisation on the same machine, one step at a time, and read the output as the bits came off.",
      "Watched memory and fan before watching scores.",
    ],
    found: [
      "Memory gives out before compute does: past a point the model still fits, runs, and stops being worth talking to.",
      "The model that stays in memory earns its place over the larger one that pages.",
      "I have no tokens-per-second figure to show for it.",
    ],
    open: [
      "One fixed set of prompts, run against each size and each quantisation, with tokens per second recorded rather than estimated.",
      "The point where quality breaks, written down at each step, so the trade between accuracy and memory becomes a table I can read.",
    ],
    holding: {
      missing:
        "The runs were timed by hand and never written down.",
    },
  },
  {
    slug: "ryoku",
    question: "How much of this machine can I hold in my head?",
    state: "open",
    since: "2026",
    on: "Ryoku on an Arch base, configured from the terminal",
    tried: [
      "Installed it, configured it by hand, and broke it often enough to have read the logs: a boot that failed after an update, a package conflict, config files that had to be understood before they could be corrected.",
    ],
    found: [
      "The log names the fault. Guessing names the thing I hoped had broken.",
      "The repairs taught me the system in a way the install did not.",
      "The config gets backed up before the config gets edited.",
    ],
    open: [
      "A written install and recovery procedure, followed once end to end, so a rebuild is a checklist.",
    ],
    holding: {
      missing:
        "The fixes were made in the moment and not written up afterwards.",
    },
  },
  {
    slug: "bench",
    artefact: "arm",
    question: "What does a motor need before it can be told what to do?",
    state: "open",
    since: "2026",
    on: "Arduino, Raspberry Pi, stepper, servo, buck converter",
    tried: [
      "Worked through the parts one at a time: driver, rail, controller.",
      "Put the power rail ahead of the code.",
    ],
    found: [
      "A buck converter is less forgiving than a compiler.",
      "I have handled the parts. Nothing has run closed loop yet.",
    ],
    open: [
      "One loop that senses, decides, moves, and leaves a number behind to say whether it worked.",
      "Photographs and measurements of the bench, so the build can be read instead of taken on trust.",
    ],
    holding: {
      missing:
        "Nothing has been assembled yet, so there is nothing to photograph.",
    },
  },
  {
    slug: "kindle",
    question: "Can a locked e-reader be opened?",
    state: "resolved",
    since: "2025",
    on: "Kindle, bootloader unlocked, launcher replaced",
    tried: [
      "Found the path into the bootloader, unlocked it, and changed what the launcher shows.",
    ],
    found: [
      "It opens, and the launcher is mine.",
      "The maintenance arrived with it: an update is now something I decide to accept.",
    ],
    open: [
      "What survives the next firmware push, and what the recovery path looks like when something does not.",
    ],
    holding: {
      missing:
        "The steps were not recorded while the procedure was still repeatable.",
    },
  },
];

/** Open first, then parked, then resolved; source order holds within a state. */
export function orderedExplorations(
  entries: ExplorationEntry[] = explorations
): ExplorationEntry[] {
  return [...entries].sort(
    (a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state)
  );
}

export function getExplorationBySlug(
  slug: string
): ExplorationEntry | undefined {
  return explorations.find((entry) => entry.slug === slug);
}
