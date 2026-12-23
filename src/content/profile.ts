export const profileData = {
  name: "Rishi Patel",
  location: "Harrow, London",
  headline:
    "Year 12 at Avanti House Sixth Form — mathematics, further mathematics, physics and computer science. The formal record: education, experience and skills, each at the level the evidence supports.",
  widerLayer: { label: "RYZHE", href: "/about", note: "the wider identity" },
  record: {
    role: "Mathematics, further mathematics, physics and computer science",
    status: "Year 12, in progress",
    school: "Avanti House Sixth Form",
    id: "2026-12",
    monogram: "RP",
  },
  education: {
    current: {
      stage: "A-levels, Year 12, ongoing",
      institution: "Avanti House Sixth Form",
      subjects: [
        { board: "Edexcel", subject: "Mathematics" },
        { board: "Edexcel", subject: "Further Mathematics" },
        { board: "AQA", subject: "Physics" },
        { board: "OCR", subject: "Computer Science" },
      ],
    },
    gcse: {
      note: "Ten grades, recorded from *the results slip*.",
      results: [
        { subject: "Physics", grade: "9" },
        { subject: "Chemistry", grade: "9" },
        { subject: "Mathematics", grade: "9" },
        { subject: "Biology", grade: "8" },
        { subject: "Computer Science", grade: "8" },
        { subject: "Geography", grade: "8" },
        { subject: "English Language", grade: "7" },
        { subject: "English Literature", grade: "7" },
        { subject: "Business", grade: "6" },
        { subject: "Additional Mathematics", grade: "A" },
      ],
    },
  },
  experience: [
    {
      organisation: "TransMach",
      role: "Work experience — client research",
      period: "One week",
      points: [
        "Researched potential clients across different industries.",
        "Compiled company information, addresses and contact details into a structured database.",
      ],
    },
    {
      organisation: "HaveIt Innovations",
      role: "Production & operations support",
      period: "Ongoing, variable",
      points: [
        "Assisted with manufacturing and production tasks.",
        "Helped with stock management and gave feedback on the website.",
        "Set up and operated a batch-number printer and a sticker printer.",
        "Handled customer communication and sales at Diwali Mela 2026.",
      ],
    },
    {
      organisation: "Avanti House Sixth Form",
      role: "Debating coordination & open evenings",
      period: "Current",
      points: [
        "Helped coordinate an internal inter-form debate.",
        "Assisted at Year 6 and sixth-form open evenings — giving tours and talking with parents about options.",
      ],
    },
    {
      organisation: "Model United Nations",
      role: "Delegate & speaker",
      period: "School & sixth form",
      points: ["Participated at school and sixth-form level."],
    },
    {
      organisation: "Future Leaders UK",
      role: "Participant",
      period: "Two in-person sessions",
      points: ["Attended two in-person sessions."],
    },
  ],
  skills: {
    note: "Each skill sits in one of three bands on the same scale, and the line beneath says what puts it there. The band comes from *what the skill has been used for*. None of it is professional experience.",
    groups: [
      {
        level: "Practised",
        items: [
          { name: "Python", evidence: "Regular scripting and coursework use." },
          {
            name: "Arch Linux",
            evidence: "Daily-driver installs, configured and repaired by hand.",
            // The machine itself is the desk's; the investigation entry keeps
            // the story of the breaks. The ledger carries the claim and points.
            link: { href: "/explorations#desk", label: "The machine is on the desk" },
          },
          {
            name: "OS configuration",
            evidence: "Hands-on setup and troubleshooting of own Linux installs.",
          },
          {
            name: "Spreadsheets",
            evidence: "Structured data work, including the TransMach client database.",
          },
        ],
      },
      {
        level: "Familiar",
        items: [
          {
            name: "Arduino & Raspberry Pi",
            evidence: "Bench tinkering, from first blink to driving steppers.",
          },
          {
            name: "Stepper & servo motors",
            evidence: "Driven from Arduino bench setups.",
          },
          {
            name: "Buck converters",
            evidence: "Working knowledge from powering bench projects.",
          },
          {
            name: "Local AI models (Ollama)",
            evidence: "Runs models locally; a setup that keeps breaking usefully.",
          },
        ],
      },
      {
        level: "Exploring",
        items: [
          {
            name: "Mechatronics & robotics",
            evidence: "The main direction being studied; nothing claimed beyond that.",
          },
          {
            name: "Electronics design",
            evidence: "Learning the fundamentals — no level claimed past that.",
          },
          {
            name: "Cross-disciplinary writing",
            evidence: "Notes linking maths, physics and philosophy, published here when finished.",
          },
        ],
      },
    ],
  },
  aspirations: [
    "Mechatronics & Robotics",
    "Electronics & Embedded Systems",
    "Software Development",
    "Artificial Intelligence",
    "Aerospace",
    "The technical side of Theoretical Physics",
    "Degree apprenticeships — a pathway being explored",
  ],
  direction: {
    note: "Areas under consideration for what comes after sixth form.",
  },
} as const;
