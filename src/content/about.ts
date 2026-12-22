export const aboutModule = {
  index: "01",
  title: "What RYZHE is",
  pronunciation: "pronounced “rise”",
  paragraphs: [
    "RYZHE — pronounced “rise” — is the name I work under. It began as a variation of my own name, moved through Rishi and Ryzhie, and settled into something wider than either: the space where my maths, my engineering, my reading and my half-finished experiments are allowed to sit next to each other.",
    "It is not a company and not a brand; there is no product at the end of it. RYZHE is how I keep the cross-disciplinary work honest — everything on this site is something I actually did, labelled with how far it got.",
    "The identity has two layers. RYZHE is the wider one: curiosity, notes, experiments, taste. Rishi Patel is the formal record: education, grades, experience. If you came here for the professional summary, it lives on the record page.",
  ],
  thinking: {
    title: "How I think",
    items: [
      {
        label: "Questioning",
        text: "Understanding why something works matters more to me than collecting labels for having seen it once.",
      },
      {
        label: "Connecting",
        text: "Philosophy sharpens the questions, mathematics formalises the relationships, and the experiments test which explanations survive contact with reality.",
      },
      {
        label: "Honesty",
        text: "Still learning, still experimenting, still wrong regularly. Curiosity is kept clearly separate from mastery on every page here.",
      },
      {
        label: "Collaboration",
        text: "Competition is a useful benchmark. The useful part is what capable people teach you afterwards.",
      },
    ],
  },
} as const;

export const interestsModule = {
  index: "02",
  title: "Beyond the record",
  note: "Listed honestly — being curious about a subject is not the same as being good at it. What can formally be claimed lives on the record page.",
  groups: [
    {
      name: "Making & tinkering",
      items: [
        "Arch Linux, and the installs it keeps surviving",
        "Arduino, Raspberry Pi and stepper motors",
        "Local AI models, run through Ollama",
        "Device modification — including a jailbroken Kindle",
      ],
    },
    {
      name: "Off screen",
      items: [
        "Guitar — intermediate, self-taught",
        "Sketching and visual notes",
        "Video editing and presentation design",
        "Reading across disciplines",
      ],
    },
    {
      name: "Measured play",
      items: [
        "3×3 Rubik’s cube — 15.876s personal best, typically sub-30",
        "Debating and Model United Nations",
      ],
    },
  ],
} as const;

export const nowModule = {
  index: "03",
  title: "Now",
  updated: "Reviewed December 2026",
  items: [
    {
      label: "Studying",
      value:
        "Year 12 A-levels — mathematics, further mathematics, physics and computer science.",
    },
    {
      label: "Building",
      value:
        "Bench practice with microcontrollers and steppers, and a local-model setup that keeps breaking in useful ways.",
    },
    {
      label: "Chasing",
      value:
        "The seam where mechatronics, software and physics meet a physical object — and the degree apprenticeship pathways that would let me keep working there.",
    },
  ],
} as const;
