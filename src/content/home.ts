/**
 * The homepage says who is writing this, not what has been collected. Four
 * movements on the way a question gets handled, three live ones, and three
 * doors. No figure appears on this page: the measurements live on the routes
 * that carry their evidence.
 *
 * Every line here is drawn from something he actually wrote or did — the
 * project entries and their next steps, the essay on the timer, the lessons he
 * recorded after each thing stopped. The rule for the copy: state what a thing
 * is, once, and let it stand. If a sentence could have been written about
 * anyone, it does not belong here.
 */

export const homeModule = {
  /** The one line under the wordmark. */
  lede: "I take things apart until I can say what they are doing, then write down where I was wrong.",
  who: "Rishi Patel. Year 12 in Harrow, London, working out where physics, hardware and code meet.",
  hint: "Point at the portrait.",

  thinking: {
    title: "How I think",
    movements: [
      {
        title: "It starts with something that won\u2019t behave",
        body: "A converter that hums, a model that answers well until the context gets long, a Kindle that works right up until the day it updates. I keep pulling at it until I can describe what it is doing in my own words. The first description is usually wrong.",
      },
      {
        title: "So I change one thing and run it again",
        body: "One variable at a time, and the same one run twice. A difference I only saw once could have been the afternoon; the second run is the one I believe.",
      },
      {
        title: "The reason it stopped is the part that keeps",
        body: "Most of what I start does not finish, and every entry on this site says how far it got. What carries over is the reason: a power rail that had to be right before the code was, a laptop where memory ran out long before compute did.",
      },
      {
        title: "Then it has to survive being measured",
        body: "An improvement I can feel is a hypothesis. Fifty solves, the same handful of prompts at three model sizes, a token rate written down: the number is what decides whether the change was real, and it is usually less generous than the feeling was.",
      },
    ],
    coda: "The fastest way I have found to be wrong is to show the thing to somebody who does it better. A competition says where I stand; what the person who won explains afterwards is the part I can carry.",
  },

  turning: {
    title: "What I\u2019m turning over now",
    lede: "Open one. Each is at a different stage, and none of them is finished.",
    questions: [
      {
        id: "models",
        question:
          "How small can a model get before the answers stop being worth having?",
        moves: [
          {
            label: "What I noticed",
            text: "A laptop with 48 GB will hold a good model if you shrink it, and shrinking it is a decision you make with a number.",
          },
          {
            label: "What I am changing",
            text: "Logging tokens per second on the machine I already have, instead of estimating it from a watch.",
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
            text: "An e-reader that is cheap, quiet and closed is also the cheapest way to own a device completely: buy one that was not meant to be opened.",
          },
          {
            label: "What I am changing",
            text: "Writing the procedure down while it still reproduces, so a reset is a set of steps and not a research project.",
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
            text: "Fifty solves and a distribution, any time I want to know whether a new way of turning the last layer is actually better.",
          },
          {
            label: "What it cost",
            text: "Precision I cannot use. The number is accurate to three decimals and says almost nothing about whether I am getting better.",
          },
          {
            label: "What would settle it",
            text: "Somebody better, explaining what they do differently. The benchmark says where I am; the explanation is the part I can carry.",
          },
        ],
      },
    ],
  },

  doors: [
    {
      href: "/projects",
      title: "Projects",
      description:
        "Local models on a laptop, an unlocked Kindle, bench practice, this site. Each one labelled with how far it got.",
    },
    {
      href: "/writing",
      title: "Writing",
      description:
        "Longer arguments, published when they are finished rather than to fill the page.",
    },
    {
      href: "/hobbies",
      title: "Hobbies",
      description:
        "The cube, the guitar, two drawings from two schools eight years apart, and a shelf I have not filled.",
    },
  ],
  recordLine: "The grades, the work experience and an honest level for every skill are on the profile.",
} as const;
