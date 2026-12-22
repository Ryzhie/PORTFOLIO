/**
 * About: how the interests developed, how the work gets done, where it is
 * pointed, and why the page ends with a way to write back.
 *
 * Every object named here appears elsewhere on the site with its evidence —
 * the ThinkPad and the Kindle on /projects, the bench and the cube on /projects
 * and /hobbies. KRYPT//ON is named without detail because its documentation is
 * still settling: its entry on /projects owns the record. Nothing is dated, and no
 * teacher, mentor or turning point is invented, because none of that is known.
 * Where a claim could be read as flattering, the true level is written beside
 * it.
 */

export const aboutPage = {
  pronunciation: "pronounced “rise”",
  identity: {
    lede: "RYZHE is the name I publish under — *my evolving personal identity*, and the place where my maths, engineering, reading and half-finished experiments sit next to each other. It grew out of my own name: Rishi, then Ryzhie, then this.",
    note: "I’m Rishi Patel, in Year 12 in Harrow. Grades, subjects and work experience are a different kind of claim, and they have their own page.",
    links: [
      { label: "The formal record", href: "/journey" },
      { label: "Field notes", href: "/projects" },
      { label: "Hobbies", href: "/explorations#hobbies" },
    ],
  },

  story: {
    title: "How I got here",
    paragraphs: [
      "Most of what I know arrived by *taking something apart*. The Kindle had a launcher I couldn’t change, so I unlocked the bootloader to see what else the device would run. The laptop runs an Arch-based install I configured from a terminal, because a settings menu hides the one part I wanted to understand. The Arduino on the bench drives steppers, and the power behind them comes through a buck converter that has taught me more than my code has — a converter is far less forgiving than a compiler.",
      "None of it is tidy. A system stops booting, the update went in unread, and the recovery is *where the learning lands*: the log points at a link, a guess points at whatever I hoped was wrong. What I have kept is a sense of where things are kept — which file holds the setting, which layer a fault came out of, which line of a datasheet is the one that matters.",
      "The habit doesn’t stay on the bench. I run language models *on my own machine* instead of renting them, mostly to watch quality fall away as a model is squeezed into less memory. I taught myself guitar in bursts, and the part that held was the mechanics: a string is a standing wave, and where you pluck it decides which harmonics you actually excite. I solve a 3×3 cube in under thirty seconds. 15.876 is my best single, timed at home on a stopwatch, so it is a personal best rather than a competition result.",
      "School has given the habit its notation: maths for the relationships, physics for whether an explanation *survives contact with an object*, computer science for what can actually be made to happen. My parents came from Gujarat and three languages get used at home, so moving between systems of naming things has always been the ordinary state of affairs.",
    ],
  },

  method: {
    title: "How I work",
    items: [
      {
        title: "I want the reason before the result.",
        text: "A number I can’t explain is a number I don’t have yet. When a boot fails, the log says what broke; guessing only tells me *what I hoped broke*. On the laptop it means running the same handful of prompts across model sizes instead of judging two models by feel.",
      },
      {
        title: "I keep the subjects talking.",
        text: "Philosophy is where the question comes from, maths says what the relationship is, and physics decides whether the explanation survives an object. A guitar string is a standing wave, and where you pluck it decides which harmonics you hear — *the same superposition* as the physics paper, with worse tuning.",
      },
      {
        title: "I say how far a thing got.",
        text: "Every entry here carries its real level — practised, familiar, exploring. The reading shelf is empty because I haven’t written the list, which is a different thing from the list being short. The cube time is a stopwatch single at home, so it is a personal best and not a competition result.",
      },
      {
        title: "I put the idea in front of someone who will disagree.",
        text: "It is the quickest way to find the hole in it, and the quickest way to notice that I have been repeating something I read rather than something I thought through. Coordinating a debate at school and sitting in Model UN sessions are where most of my practice at it comes from.",
      },
    ],
  },

  direction: {
    title: "What I’m trying to become",
    paragraphs: [
      "I keep pointing at mechatronics and embedded systems: the seam where *maths, physics and code meet* a physical object. It’s worth saying exactly where I am with it. I have driven steppers and servos, wired a power rail without killing it, and got an Arduino to do what I told it. I have not built a closed-loop system end to end, and the bench entry on this site says so.",
      "KRYPT//ON is the project I’m working on now. The field notes carry its record; this page only needs to say that it is the thing I am building.",
      "The next step is small and specific — one machine that *senses, decides, moves, and reports* a measurement I can write down. After sixth form, degree apprenticeships sit alongside a degree in the same list and I haven’t chosen between them. Either way, what I want is more of this work with harder problems attached.",
    ],
    links: [
      { label: "The bench, as it stands", href: "/explorations#bench" },
      { label: "The record", href: "/journey" },
    ],
  },

  exchange: {
    line: "Competition calibrates; collaboration compounds.",
    paragraphs: [
      "The most useful hours of my school year have been in a debate and in Model UN, and not because I won them. Someone stood up, took the position I had prepared against, and made *a better case for it than I had*. I lost the exchange and left with a version of the argument I couldn’t have built alone.",
      "A number doesn’t do that. 15.876 seconds reports *the gap between what I think I can do and what I do* under conditions I didn’t choose, and then it stops. A person carrying the same information brings the part the number can’t: the order they learned things in, the wrong turns, what they would do differently now.",
      "That’s why there is a way to write to me at the bottom of every page. If you’re working on something in this range — a model on your own hardware, a motor driver that won’t behave, a cube method, an argument worth losing — send it over. *Half-formed is the normal state* of my own ideas, so it isn’t a reason to wait until it’s tidy.",
    ],
    link: { label: "The long version of this argument", href: "/gallery/writing/what-the-timer-measures" },
  },
} as const;
