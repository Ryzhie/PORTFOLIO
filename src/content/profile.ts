/**
 * The formal record's content, as a skeleton.
 *
 * The record card keeps its metal face, its monogram stamp and its field
 * order; the education rows, the experience rows, the skills ledger with its
 * three bands, and the direction chips all keep their structure with labelled
 * slots in place of the record. The three level words stay — they are the
 * taxonomy the gauges draw, not record content.
 */

import { slot, slotNN } from "./skeleton";

/** One ledger row. The optional link points where the skill's object lives. */
export type SkillItem = {
  name: string;
  evidence: string;
  link?: { href: string; label: string };
};

export const profileData = {
  name: slot("record card name"),
  location: slot("location slot"),
  headline: slot("headline — the line under the record card"),
  widerLayer: { label: "RYZHE", href: "/about", note: "the wider identity" },
  record: {
    role: slot("record card role line"),
    status: slot("record card status line"),
    school: slot("record card school line"),
    id: slot("record id"),
    monogram: "RP",
  },
  education: {
    current: {
      stage: slot("education stage line"),
      institution: slot("education institution slot"),
      subjects: [1, 2, 3, 4].map((n) => ({
        board: "SKEL",
        subject: slotNN("subject row", n, "the board and subject"),
      })),
    },
    gcse: {
      note: slot("grades note — where the grades were recorded from"),
      results: [1, 2, 3, 4].map((n) => ({
        subject: slotNN("grade row", n, "the subject line"),
        grade: "00",
      })),
    },
  },
  experience: [1, 2, 3].map((n) => ({
    organisation: slotNN("experience row", n, "the organisation line"),
    role: slotNN("experience row", n, "the role line"),
    period: slot("period slot"),
    points: [1, 2].map((m) => slotNN("experience point", (n - 1) * 2 + m, "a point under the role")),
  })),
  skills: {
    note: slot("skills note — how the bands are earned"),
    groups: (
      [
        { level: "Practised", n: 1 },
        { level: "Familiar", n: 2 },
        { level: "Exploring", n: 3 },
      ] as const
    ).map(({ level, n }): { level: string; items: SkillItem[] } => ({
      level,
      items: [
        {
          name: slotNN("skill row", n, `a skill in the ${level} band`),
          evidence: slotNN("skill evidence", n, "the line that says what puts it there"),
          // The first row keeps a pointer so the linked-evidence line stays
          // visible in the skeleton.
          ...(n === 1 ? { link: { href: "/explorations#desk", label: slot("skill link — where the object lives") } } : {}),
        },
      ],
    })),
  },
  aspirations: [1, 2, 3].map((n) => slotNN("direction chip", n, "an area under consideration")),
  direction: {
    note: slot("direction note — what the chips are"),
  },
} as const;
