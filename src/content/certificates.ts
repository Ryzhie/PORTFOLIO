/**
 * The certificate shelf, as a skeleton.
 *
 * The scans stay — they are real documents, and the shelf and the halftone
 * plate are pieces the design has to be judged on — but every caption field
 * is a labelled slot. The shelf keeps nineteen plates so its length, its
 * expander and its count row are all visible.
 */

import { slotN } from "./skeleton";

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
};

export const certificates: Certificate[] = [
  {
    slug: "ukmt-senior-2026-bronze",
    body: "SKELETON: certificate issuer 01",
    title: "SKELETON: certificate title 01",
    result: "SKELETON: certificate result 01",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1113,
    thumbWidth: 720,
    thumbHeight: 501,
  },
  {
    slug: "whitefriars-appreciation-award-2025-07",
    body: "SKELETON: certificate issuer 02",
    title: "SKELETON: certificate title 02",
    result: "SKELETON: certificate result 02",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1168,
    thumbWidth: 720,
    thumbHeight: 526,
  },
  {
    slug: "whitefriars-gold-award-2025-06-02",
    body: "SKELETON: certificate issuer 03",
    title: "SKELETON: certificate title 03",
    result: "SKELETON: certificate result 03",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1094,
    thumbWidth: 720,
    thumbHeight: 492,
  },
  {
    slug: "whitefriars-silver-award-2025-03-06",
    body: "SKELETON: certificate issuer 04",
    title: "SKELETON: certificate title 04",
    result: "SKELETON: certificate result 04",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1157,
    thumbWidth: 720,
    thumbHeight: 521,
  },
  {
    slug: "whitefriars-debating-best-speaker-2025-02-14",
    body: "SKELETON: certificate issuer 05",
    title: "SKELETON: certificate title 05",
    result: "SKELETON: certificate result 05",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 908,
    height: 1600,
    thumbWidth: 409,
    thumbHeight: 720,
  },
  {
    slug: "jack-petchey-speak-out-2025-02-13",
    body: "SKELETON: certificate issuer 06",
    title: "SKELETON: certificate title 06",
    result: "SKELETON: certificate result 06",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1093,
    height: 1600,
    thumbWidth: 492,
    thumbHeight: 720,
  },
  {
    slug: "whitefriars-debating-best-speaker-2025-02-07",
    body: "SKELETON: certificate issuer 07",
    title: "SKELETON: certificate title 07",
    result: "SKELETON: certificate result 07",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 879,
    height: 1600,
    thumbWidth: 396,
    thumbHeight: 720,
  },
  {
    slug: "ukmt-senior-2025-bronze",
    body: "SKELETON: certificate issuer 08",
    title: "SKELETON: certificate title 08",
    result: "SKELETON: certificate result 08",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1136,
    thumbWidth: 720,
    thumbHeight: 511,
  },
  {
    slug: "ukmt-intermediate-2025-bronze",
    body: "SKELETON: certificate issuer 09",
    title: "SKELETON: certificate title 09",
    result: "SKELETON: certificate result 09",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1177,
    thumbWidth: 720,
    thumbHeight: 530,
  },
  {
    slug: "uk-bebras-2024-distinction",
    body: "SKELETON: certificate issuer 10",
    title: "SKELETON: certificate title 10",
    result: "SKELETON: certificate result 10",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1113,
    thumbWidth: 720,
    thumbHeight: 501,
  },
  {
    slug: "logiqids-2023-24-zonal-rank-27",
    body: "SKELETON: certificate issuer 11",
    title: "SKELETON: certificate title 11",
    result: "SKELETON: certificate result 11",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1033,
    thumbWidth: 720,
    thumbHeight: 465,
  },
  {
    slug: "kenken-math-puzzle-2023-school-round",
    body: "SKELETON: certificate issuer 12",
    title: "SKELETON: certificate title 12",
    result: "SKELETON: certificate result 12",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1154,
    height: 1600,
    thumbWidth: 519,
    thumbHeight: 720,
  },
  {
    slug: "logiqids-2022-23-international-rank-7-final-stage",
    body: "SKELETON: certificate issuer 13",
    title: "SKELETON: certificate title 13",
    result: "SKELETON: certificate result 13",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1517,
    height: 1600,
    thumbWidth: 683,
    thumbHeight: 720,
  },
  {
    slug: "logiqids-2022-23-state-rank-45",
    body: "SKELETON: certificate issuer 14",
    title: "SKELETON: certificate title 14",
    result: "SKELETON: certificate result 14",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1440,
    height: 1600,
    thumbWidth: 648,
    thumbHeight: 720,
  },
  {
    slug: "camel-art-contest-2022-primary-award-1st-group-e",
    body: "SKELETON: certificate issuer 15",
    title: "SKELETON: certificate title 15",
    result: "SKELETON: certificate result 15",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1058,
    thumbWidth: 720,
    thumbHeight: 476,
  },
  {
    slug: "asset-participation-2019-20",
    body: "SKELETON: certificate issuer 16",
    title: "SKELETON: certificate title 16",
    result: "SKELETON: certificate result 16",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1082,
    thumbWidth: 720,
    thumbHeight: 487,
  },
  {
    slug: "sgvp-summer-camp-2018-guitar-drama",
    body: "SKELETON: certificate issuer 17",
    title: "SKELETON: certificate title 17",
    result: "SKELETON: certificate result 17",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1100,
    height: 1600,
    thumbWidth: 495,
    thumbHeight: 720,
  },
  {
    slug: "aakar-certificate-of-art-2014",
    body: "SKELETON: certificate issuer 18",
    title: "SKELETON: certificate title 18",
    result: "SKELETON: certificate result 18",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 961,
    thumbWidth: 720,
    thumbHeight: 432,
  },
  {
    slug: "edukreme-micromarathon-participation",
    body: "SKELETON: certificate issuer 19",
    title: "SKELETON: certificate title 19",
    result: "SKELETON: certificate result 19",
    date: "SKELETON: date slot",
    scope: "SKELETON: scope slot",
    width: 1600,
    height: 1115,
    thumbWidth: 720,
    thumbHeight: 502,
  },
];

export const certificateNote = "SKELETON: shelf note — how many scans the shelf holds, and what it holds back.";

export function certificateAlt(entry: Certificate) {
  const parts = [entry.title, entry.result, entry.body, entry.date];
  if (entry.scope) parts.push(entry.scope);
  return `${parts.filter(Boolean).join(", ")}. Skeleton slot for the scan description.`;
}
