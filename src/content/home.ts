/**
 * The homepage content, as a skeleton.
 *
 * Every slot is labelled, not written. The intro keeps its six emphasis spans
 * (the accent name, the stage, the place, the Fraunces lead, the semibold
 * focus and the tail) so the hero typography can be judged span by span; the
 * thinking movements and the turning-over questions keep their counts so the
 * thread's rhythm can be judged block by block. Nothing here is a claim.
 */

import { slot, slotNN } from "./skeleton";

export const homeModule = {
  /** The hero lede, one labelled slot per emphasis span, in render order. */
  intro: {
    name: slotNN("lede span", 1, "the name, in the accent"),
    stage: slotNN("lede span", 2, "the stage"),
    place: slotNN("lede span", 3, "the place"),
    lead: slotNN("lede span", 4, "the lead, in the em face"),
    focus: slotNN("lede span", 5, "the focus, in the semibold ink"),
    tail: slotNN("lede span", 6, "the tail"),
  },

  thinking: {
    title: slot("section heading — how I think"),
    movements: [1, 2, 3, 4].map((n) => ({
      title: slotNN("thinking movement", n, "the movement's heading"),
      body: slotNN("thinking movement", n, "the movement's paragraph slot"),
    })),
  },

  turning: {
    title: slot("section heading — turning over now"),
    questions: [1, 2, 3].map((n) => ({
      id: `question-${n}`,
      question: slotNN("turning question", n, "the open question"),
      moves: [
        { label: "What I noticed", text: slotNN("turning move", n * 4 - 3, "what was noticed") },
        { label: "What I am changing", text: slotNN("turning move", n * 4 - 2, "what is being changed") },
        { label: "What it cost", text: slotNN("turning move", n * 4 - 1, "what it cost") },
        { label: "What would settle it", text: slotNN("turning move", n * 4, "what would settle it") },
      ],
    })),
  },
} as const;
