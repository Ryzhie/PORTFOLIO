/**
 * The homepage opens on the person and shows the work.
 *
 * Every line here is drawn from something he actually wrote or did — the
 * project entries and their next steps, the essay on the timer, the lessons he
 * recorded after each thing stopped. The rule for the copy: show the object,
 * the run, the number; never explain what the page is showing. If a sentence
 * could have been written about anyone, it does not belong here.
 */

export const homeModule = {
  /** The identity label above the wordmark (A6 §4, A9): the archive's name,
   * sentence case, plain, one line. The wordmark is the signature. */
  identity: "Rishi Patel's living archive",
  wordmark: "Rishi Patel",
  /** Rishi's intro, in his exact words, with the leading name dropped per the
   * AESTHETE ruling of 24 Dec: the wordmark is the name now, so the lede stands
   * alone. The parts carry only the emphasis spans; the markup breaks the line
   * after the place, so the two lines read "Year 12, Harrow, London" and
   * "working out where physics hardware and code meet." */
  intro: {
    stage: "Year 12,",
    place: "Harrow, London",
    lead: "working out where",
    focus: "physics hardware and code",
    tail: "meet.",
  },

  thinking: {
    title: "How I think",
    movements: [
      {
        title: "It starts with something that won\u2019t behave",
        body: "A converter that hums, a model that answers well until the context gets long.",
      },
      {
        title: "So I change one thing and run it again",
        body: "One variable at a time, and the same run twice.",
      },
      {
        title: "The reason it stopped is the part that stays",
        body: "A power rail that had to be right before the code was, a laptop where memory ran out long before compute did.",
      },
      {
        title: "Then it has to survive being measured",
        body: "Fifty solves, the same handful of prompts at three model sizes, a token rate written down.",
      },
    ],
  },

  turning: {
    title: "What I\u2019m turning over now",
    questions: [
      {
        id: "models",
        question:
          "How small can a model get before the answers stop being worth having?",
        moves: [
          {
            label: "What I noticed",
            text: "A laptop with 48 GB will hold a good model if you shrink it.",
          },
          {
            label: "What I am changing",
            text: "Logging tokens per second on the machine I already have instead of estimating from a watch.",
          },
          {
            label: "What it cost",
            text: "Quality, mostly. It goes before fit does, and I have not found a way around that yet.",
          },
          {
            label: "What would settle it",
            text: "A table of speeds and failures at each size, still repeatable after the API prices change.",
          },
        ],
      },
      {
        id: "kindle",
        question: "What do I owe a device that is now mine to keep working?",
        moves: [
          {
            label: "What I noticed",
            text: "Buy a cheap, quiet e-reader that was not meant to be opened and you own it completely.",
          },
          {
            label: "What I am changing",
            text: "Writing the procedure down while it still reproduces, so a reset is a set of steps.",
          },
          {
            label: "What it cost",
            text: "Responsibility. Once the firmware is mine, every update it offers is a decision I have to make.",
          },
          {
            label: "What would settle it",
            text: "A procedure that survives a factory reset without me re-deriving it from memory.",
          },
        ],
      },
      {
        id: "bench",
        question: "Does a leaderboard measure the skill, or just the day?",
        moves: [
          {
            label: "What I noticed",
            text: "A best single solve is a real measurement of something very narrow: one scramble, one pair of hands, one afternoon.",
          },
          {
            label: "What I am changing",
            text: "Fifty solves and a distribution whenever I want to know whether a new way of turning the last layer is better.",
          },
          {
            label: "What it cost",
            text: "Precision I cannot use. The number is accurate to three decimals and says almost nothing about whether I am getting better.",
          },
          {
            label: "What would settle it",
            text: "Somebody better, explaining what they do differently.",
          },
        ],
      },
    ],
  },
} as const;
