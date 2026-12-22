export const profileData = {
  name: "Rishi Patel",
  location: "Harrow, London",
  intro:
    "Year 12 at Avanti House Sixth Form in Harrow, taking mathematics, further mathematics, physics and computer science. This page is the record: the subjects and the grades, the work I have done, and the skills at the level they are actually at. The curiosity that is not yet a qualification lives on the other page, under RYZHE.",
  widerLayer: { label: "RYZHE", href: "/about", note: "the wider identity" },

  education: {
    current: {
      institution: "Avanti House Sixth Form",
      stage: "Year 12, in progress",
      subjects: [
        { board: "Edexcel", subject: "Mathematics" },
        { board: "Edexcel", subject: "Further Mathematics" },
        { board: "AQA", subject: "Physics" },
        { board: "OCR", subject: "Computer Science" },
      ],
    },
    gcse: {
      note: "Ten grades, transcribed from the results slip.",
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
      role: "Work experience, client research",
      period: "One week",
      points: [
        "Researched potential clients across different industries.",
        "Compiled company information, addresses and contact details into a structured database.",
      ],
    },
    {
      organisation: "HaveIt Innovations",
      role: "Production and customer-facing support",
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
      role: "Debating coordination and open evenings",
      period: "Current",
      points: [
        "Helped coordinate an internal inter-form debate.",
        "Assisted at Year 6 and sixth-form open evenings, giving tours and talking with parents about options.",
      ],
    },
    {
      organisation: "Model United Nations",
      role: "Delegate and speaker",
      period: "School and sixth form",
      points: ["Participated at school and sixth-form level."],
    },
    {
      organisation: "Future Leaders UK",
      role: "Participant",
      period: "Two sessions",
      points: ["Attended two in-person sessions."],
    },
  ],

  certificates: {
    note: "Recorded from the award notices. The original documents have not been checked against this page, and the participation certificates from open evenings and Future Leaders UK are held but not reproduced here.",
    entries: [
      {
        body: "United Kingdom Mathematics Trust",
        award: "Bronze",
        year: "2025",
        detail: "Intermediate Mathematical Challenge",
        slip: "/certificates/ukmt-intermediate-2025.svg",
      },
      {
        body: "United Kingdom Mathematics Trust",
        award: "Bronze",
        year: "2025",
        detail: "Senior Mathematical Challenge",
        slip: "/certificates/ukmt-senior-2025.svg",
      },
      {
        body: "United Kingdom Mathematics Trust",
        award: "Bronze",
        year: "2026",
        detail: "Senior Mathematical Challenge",
        slip: "/certificates/ukmt-senior-2026.svg",
      },
      {
        body: "UK Bebras",
        award: "Distinction",
        year: "2024",
        detail: "Computational Thinking Challenge",
        slip: "/certificates/bebras-2024.svg",
      },
      {
        body: "Jack Petchey Speak Out",
        award: "Achievement",
        year: "",
        detail: "Public speaking challenge",
        slip: "/certificates/jack-petchey.svg",
      },
    ],
  },

  skills: {
    note: "The level is how much a thing has actually been used. Practised means used regularly, in work that got finished. Familiar means used and understood, though not fluent. Exploring means being learned, with nothing claimed past that. Turn a card to see what its level rests on. None of this amounts to professional programming experience.",
    groups: [
      {
        level: "Practised",
        meaning: "Used regularly, in work that got finished.",
        items: [
          { name: "Python", evidence: "Regular scripting and coursework use." },
          {
            name: "Arch Linux",
            evidence: "Daily-driver installs, configured and repaired by hand.",
          },
          {
            name: "OS configuration",
            evidence: "Setup and troubleshooting of my own Linux installs.",
          },
          {
            name: "Spreadsheets",
            evidence:
              "Structured data work, including the TransMach client database.",
          },
        ],
      },
      {
        level: "Familiar",
        meaning: "Used and understood, though not fluent.",
        items: [
          {
            name: "Arduino & Raspberry Pi",
            evidence: "Bench tinkering, from a first blink to driving steppers.",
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
            name: "Local AI models",
            evidence:
              "Models run locally through Ollama, in a setup that keeps breaking usefully.",
          },
        ],
      },
      {
        level: "Exploring",
        meaning: "Being learned, with nothing claimed past that.",
        items: [
          {
            name: "Mechatronics & robotics",
            evidence: "The direction I am aiming at, not a thing I can do yet.",
          },
          {
            name: "Electronics design",
            evidence: "Learning the fundamentals of it.",
          },
          {
            name: "Cross-disciplinary writing",
            evidence:
              "Notes linking maths, physics and philosophy, published when they are finished.",
          },
        ],
      },
    ],
  },

  tools: {
    note: "Most of the work happens on Arch Linux, in Python, with an Arduino or a Raspberry Pi on the bench.",
  },

  aspirations: [
    "Mechatronics and robotics",
    "Electronics and embedded systems",
    "Software development",
    "Artificial intelligence",
    "Aerospace",
    "The technical side of theoretical physics",
    "Degree apprenticeships, a pathway I am exploring",
  ],

  direction: {
    heading: "What comes after sixth form",
    note: "All of these are still open. The route I am looking into most seriously is a degree apprenticeship, because it would let me keep working on the physical side of the subject rather than only the theory of it.",
  },
} as const;
