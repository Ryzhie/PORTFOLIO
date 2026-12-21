export const profileData = {
  name: "Rishi Patel",
  identityLink: "RYZHE",
  headline: "Year 12 student exploring engineering, computing, physics, and how disciplines connect.",
  location: "United Kingdom",
  aspirations: [
    "Mechatronics & Robotics",
    "Electronics & Embedded Systems",
    "Software Development",
    "Artificial Intelligence",
    "Aerospace",
    "Technical aspects of Theoretical Physics",
    "Degree Apprenticeships (exploring pathway)",
  ],
  education: {
    current: {
      stage: "A-Levels (Year 12, Ongoing)",
      institution: "Avanti House Sixth Form",
      subjects: [
        "Edexcel Mathematics",
        "Edexcel Further Mathematics",
        "AQA Physics",
        "OCR Computer Science",
      ],
    },
    gcseNote:
      "Preliminary results record — confirm against original certificates before final publication.",
    gcses: [
      { subject: "Mathematics", grade: "9" },
      { subject: "Physics", grade: "9" },
      { subject: "Chemistry", grade: "9" },
      { subject: "Biology", grade: "8" },
      { subject: "Computer Science", grade: "8" },
      { subject: "Geography", grade: "8" },
      { subject: "English subjects", grade: "7" },
      { subject: "Business", grade: "6" },
      { subject: "Additional Mathematics", grade: "A" },
    ],
  },
  experience: [
    {
      role: "Work Experience",
      organisation: "TransMach",
      period: "1 week",
      points: [
        "Researched potential clients across different industries.",
        "Compiled company information, addresses, and contact details into a structured database.",
      ],
    },
    {
      role: "Operations & Production Support",
      organisation: "HaveIt Innovations",
      period: "Ongoing / Variable",
      points: [
        "Assisted with manufacturing and production tasks.",
        "Helped with stock management and gave feedback on website creation.",
        "Set up and operated a batch-number printer and sticker printer.",
        "Assisted with management and customer communication/sales at a Diwali Mela.",
      ],
    },
    {
      role: "Student Participation & Coordination",
      organisation: "Avanti House Sixth Form",
      period: "Current",
      points: [
        "Participated in and helped coordinate an internal inter-form debate.",
        "Assisted with Year 6 and sixth-form open evenings—communicating with parents, giving tours, and explaining options.",
      ],
    },
    {
      role: "Participant",
      organisation: "Future Leaders UK",
      period: "2 in-person meetings",
      points: [
        "Attended two in-person sessions. Further details to be added once confirmed.",
      ],
    },
    {
      role: "Delegate / Speaker",
      organisation: "Model United Nations & Debating",
      period: "School & Sixth Form",
      points: [
        "Participated at school and sixth-form level. Further details to be added once confirmed.",
      ],
    },
  ],
  skillGroups: [
    {
      level: "Practised / Hands-on",
      description: "Areas with regular practical use or coursework involvement.",
      items: ["Python", "Linux & Arch-based systems", "OS configuration", "Spreadsheets"],
    },
    {
      level: "Working Familiarity",
      description: "Tools and hardware explored through tinkering and projects.",
      items: [
        "Arduino & Raspberry Pi",
        "Stepper & servo motors",
        "Buck converters",
        "AI tools & local AI models",
      ],
    },
    {
      level: "Actively Exploring",
      description: "Subjects of curiosity and developing study—not claimed as mastery.",
      items: [
        "Mechatronics & robotics",
        "Electronics design",
        "Systems tinkering (e.g. jailbroken Kindle)",
        "Cross-disciplinary writing",
      ],
    },
  ],
} as const;
