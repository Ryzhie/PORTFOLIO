/**
 * The certificate shelf, driven by the scan audit in
 * handoffs/certificates/manifest.md (PROT-16). Every field below is read from
 * the printed document; nothing is inferred, and a document that prints no date
 * or no school says so rather than being filled in.
 *
 * Two documents in the set carry no subject at all ("you have received a
 * special mention", Whitefriars, 18/12/24 and 17/09/24). They are held back
 * until they can be captioned honestly, so the shelf is 19 of the 21 publishable
 * scans.
 *
 * The set spans eight years, 2014 to 2026, and the scopes name several
 * schools. Each record keeps its own date and school; the shelf is never
 * presented as one school's record, and no school count is printed — the
 * scope field carries four distinct names plus empty ones, so a count would
 * not be defensible from the data.
 */

export type Certificate = {
  slug: string;
  body: string;
  title: string;
  result: string;
  date: string;
  scope: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  /** Editorial selection for the at-a-glance list: the newest record sits
      above it, and these four are the named distinctions (Gold, Distinction,
      international rank, 1st prize). The flag chooses what is shown before
      the full-record disclosure; it claims nothing the document does not
      print. */
  selected?: boolean;
};

export const certificates: Certificate[] = [
  {
    slug: "ukmt-senior-2026-bronze",
    body: "UK Mathematics Trust",
    title: "Senior Mathematical Challenge",
    result: "Bronze certificate",
    date: "2026",
    scope: "Avanti House School",
    width: 1600,
    height: 1113,
    thumbWidth: 720,
    thumbHeight: 501,
  },
  {
    slug: "whitefriars-appreciation-award-2025-07",
    body: "Whitefriars School",
    title: "Appreciation Award",
    result: "Appreciation",
    date: "July 2025",
    scope: "Whitefriars School",
    width: 1600,
    height: 1168,
    thumbWidth: 720,
    thumbHeight: 526,
  },
  {
    slug: "whitefriars-gold-award-2025-06-02",
    body: "Whitefriars School",
    title: "Certificate of Achievement",
    result: "Gold",
    date: "2 June 2025",
    scope: "Whitefriars School",
    width: 1600,
    height: 1094,
    thumbWidth: 720,
    thumbHeight: 492,
    selected: true,
  },
  {
    slug: "whitefriars-silver-award-2025-03-06",
    body: "Whitefriars School",
    title: "Certificate of Achievement",
    result: "Silver",
    date: "6 March 2025",
    scope: "Whitefriars School",
    width: 1600,
    height: 1157,
    thumbWidth: 720,
    thumbHeight: 521,
  },
  {
    slug: "whitefriars-debating-best-speaker-2025-02-14",
    body: "Whitefriars School Debating Society",
    title: "Certificate of Appreciation",
    result: "Best Speaker",
    date: "14 February 2025",
    scope: "Whitefriars School",
    width: 908,
    height: 1600,
    thumbWidth: 409,
    thumbHeight: 720,
  },
  {
    slug: "jack-petchey-speak-out-2025-02-13",
    body: "Jack Petchey's Speak Out Challenge, delivered by Speakers Trust",
    title: "Certificate of Achievement",
    result: "Completed the Speak Out Challenge",
    date: "13 February 2025",
    scope: "",
    width: 1093,
    height: 1600,
    thumbWidth: 492,
    thumbHeight: 720,
  },
  {
    slug: "whitefriars-debating-best-speaker-2025-02-07",
    body: "Whitefriars School Debating Society",
    title: "Certificate of Appreciation",
    result: "Best Speaker",
    date: "7 February 2025",
    scope: "Whitefriars School",
    width: 879,
    height: 1600,
    thumbWidth: 396,
    thumbHeight: 720,
  },
  {
    slug: "ukmt-senior-2025-bronze",
    body: "UK Mathematics Trust",
    title: "Senior Mathematical Challenge",
    result: "Bronze certificate",
    date: "2025",
    scope: "Whitefriars School",
    width: 1600,
    height: 1136,
    thumbWidth: 720,
    thumbHeight: 511,
  },
  {
    slug: "ukmt-intermediate-2025-bronze",
    body: "UK Mathematics Trust",
    title: "Intermediate Mathematical Challenge",
    result: "Bronze certificate",
    date: "2025",
    scope: "Whitefriars School",
    width: 1600,
    height: 1177,
    thumbWidth: 720,
    thumbHeight: 530,
  },
  {
    slug: "uk-bebras-2024-distinction",
    body: "UK Bebras Challenge, Raspberry Pi Foundation",
    title: "Certificate of Distinction",
    result: "Distinction, Seniors, 125 points",
    date: "2024",
    scope: "Whitefriars School",
    width: 1600,
    height: 1113,
    thumbWidth: 720,
    thumbHeight: 501,
    selected: true,
  },
  {
    slug: "logiqids-2023-24-zonal-rank-27",
    body: "LogIQids Mental Aptitude Olympiad",
    title: "Certificate of Appreciation",
    result: "Zonal Rank 27, Class 8",
    date: "2023-24",
    scope: "St. Kabir School, Drive-In Old, Ahmedabad",
    width: 1600,
    height: 1033,
    thumbWidth: 720,
    thumbHeight: 465,
  },
  {
    slug: "kenken-math-puzzle-2023-school-round",
    body: "KenKen International Championship, India",
    title: "Certificate of Recognition",
    result: "School Round winner",
    date: "2023",
    scope: "St. Kabir School, Drive-In Old, Ahmedabad",
    width: 1154,
    height: 1600,
    thumbWidth: 519,
    thumbHeight: 720,
  },
  {
    slug: "logiqids-2022-23-international-rank-7-final-stage",
    body: "LogIQids, Techfest IIT Bombay",
    title: "Certificate of Appreciation",
    result: "International Rank 7, Final Stage",
    date: "2022-23",
    scope: "St. Kabir School, Drive-In Old, Ahmedabad",
    width: 1517,
    height: 1600,
    thumbWidth: 683,
    thumbHeight: 720,
    selected: true,
  },
  {
    slug: "logiqids-2022-23-state-rank-45",
    body: "LogIQids, Techfest IIT Bombay",
    title: "Certificate of Appreciation",
    result: "State Rank 45, First Stage",
    date: "2022-2023",
    scope: "St. Kabir School, Drive-In Old, Ahmedabad",
    width: 1440,
    height: 1600,
    thumbWidth: 648,
    thumbHeight: 720,
  },
  {
    slug: "camel-art-contest-2022-primary-award-1st-group-e",
    body: "Camel Art Contest, Camlin",
    title: "Certificate of Achievement",
    result: "1st prize, Primary, Group E",
    date: "2022",
    scope: "St. Kabir School",
    width: 1600,
    height: 1058,
    thumbWidth: 720,
    thumbHeight: 476,
    selected: true,
  },
  {
    slug: "asset-participation-2019-20",
    body: "ASSET, Educational Initiatives",
    title: "Certificate of Participation",
    result: "Participation, Class 4",
    date: "2019-20",
    scope: "St. Kabir School, Drive-In Old, Ahmedabad",
    width: 1600,
    height: 1082,
    thumbWidth: 720,
    thumbHeight: 487,
  },
  {
    slug: "sgvp-summer-camp-2018-guitar-drama",
    body: "SGVP Premanand Music Academy",
    title: "Summer Camp certificate",
    result: "Guitar and drama",
    date: "2018",
    scope: "Shree Swaminarayan Gurukul, Memnagar, Ahmedabad",
    width: 1100,
    height: 1600,
    thumbWidth: 495,
    thumbHeight: 720,
  },
  {
    slug: "aakar-certificate-of-art-2014",
    body: "AAKAR Art & Craft, Ahmedabad",
    title: "Certificate of Art",
    result: "Art and craft, the mastery",
    date: "29 May 2014",
    scope: "",
    width: 1600,
    height: 961,
    thumbWidth: 720,
    thumbHeight: 432,
  },
  {
    slug: "edukreme-micromarathon-participation",
    body: ".eduKREme, for Curious Minds",
    title: "Certificate of Participation",
    result: "Micromarathon",
    date: "No date printed",
    scope: "",
    width: 1600,
    height: 1115,
    thumbWidth: 720,
    thumbHeight: 502,
  },
];

export const certificateNote =
  "Nineteen of the originals, photographed and cleaned, running from 2014 to 2026.";

export function certificateAlt(entry: Certificate) {
  const parts = [entry.title, entry.result, entry.body, entry.date];
  if (entry.scope) parts.push(entry.scope);
  return `${parts.filter(Boolean).join(", ")}. Scan of the printed certificate.`;
}
