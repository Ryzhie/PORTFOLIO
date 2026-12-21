/**
 * Modular data sources for About, Interests, and Now.
 * Kept separate so each module can either share `/about` or move to its own route later.
 */

export const aboutModule = {
  eyebrow: "01 / Identity",
  title: "What RYZHE is",
  pronunciation: "pronounced “rise”",
  paragraphs: [
    "RYZHE is a personal digital identity—not a company, agency, or organisation. It began as a personal variation of my name, evolving through Rishi and Ryzhie before settling on RYZHE.",
    "It doesn’t carry a rigid dictionary meaning. Rather than forcing a slogan around it, I treat it as an open container for curiosity, experimentation, learning, and figuring out how different ideas connect.",
    "There are two connected layers here: RYZHE is the wider personal space for exploration, notes, and creative expression; Rishi Patel is the formal professional profile for education, experience, and future opportunities.",
  ],
  principles: [
    {
      label: "Questioning",
      text: "Understanding why something works matters more than collecting labels or certificates.",
    },
    {
      label: "Connecting",
      text: "Philosophy sharpens questions, mathematics formalises relationships, and science tests explanations.",
    },
    {
      label: "Honesty",
      text: "Still learning, experimenting, and building. Active curiosity is kept clearly separate from established mastery.",
    },
    {
      label: "Collaboration",
      text: "Competition is a useful benchmark, but learning from capable people and sharing progress matters just as much.",
    },
  ],
} as const;

export const interestsModule = {
  eyebrow: "02 / Beyond Formal Work",
  title: "Interests & Exploration",
  note: "Interests are listed honestly—being curious about a subject does not automatically mean claiming it as a professional skill.",
  groups: [
    {
      name: "Technical & Making",
      items: [
        "Linux & Arch-based operating systems",
        "Electronics, microcontrollers & tinkering",
        "Local AI models & tools",
        "Device modification (e.g. jailbroken Kindle)",
      ],
    },
    {
      name: "Creative & Practical",
      items: [
        "Guitar (mostly self-taught)",
        "Sketching & visual exploration",
        "Video editing & presentation design",
        "Reading & note-making",
      ],
    },
    {
      name: "Benchmarks & Play",
      items: [
        "Rubik’s Cube (15.876s personal best · typically sub-30s on 3×3)",
        "Cross-disciplinary reading",
      ],
    },
  ],
} as const;

export const nowModule = {
  eyebrow: "03 / Living Snapshot",
  title: "Now",
  updated: "Reviewed December 2026",
  items: [
    {
      label: "Studying",
      value: "Year 12 A-Levels — Mathematics, Further Mathematics, Physics, and Computer Science.",
    },
    {
      label: "Building",
      value: "Bench practice with microcontrollers and steppers, and a local-model setup that keeps breaking usefully.",
    },
    {
      label: "Exploring",
      value: "How mechatronics, software, physics, and structured thinking intersect—alongside degree apprenticeship pathways.",
    },
  ],
} as const;
