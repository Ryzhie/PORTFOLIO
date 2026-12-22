import type { ArtefactKind } from "@/components/projects/artefacts/Artefact";
import { loadExplorations } from "./vault";

export type ExplorationState = "open" | "parked" | "resolved";

/**
 * What exists for an entry. Every entry carries one, so an exploration can
 * never describe work without saying what there is to inspect. The page says
 * once, at the top, that none of these has an artifact yet; each entry names
 * what does exist.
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
      /** What exists, named plainly. */
      have: string;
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
  /** What exists for this entry. See "What exists" on the page. */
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
 * The bench, read from `vault/explorations/*.md` at build time. Open questions
 * lead, because the page is a record of what is still being turned over;
 * resolved entries sit underneath as the settled ones.
 */
export const explorations: ExplorationEntry[] = loadExplorations();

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
