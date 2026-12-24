import { metadataFor, siteConfig } from "@/content/site";
import { RyzheMark } from "@/components/RyzheMark";
import { MeshField } from "@/components/shell/MeshField";
import { FoldSend } from "@/components/home/FoldSend";
import { CopyLink } from "./CopyLink";
import { PageMark } from "./LinkMarks";
import { SocialRow } from "./SocialRow";

import "./links.css";

/**
 * /socials — the card, in the site's shell.
 *
 * The page an NFC business card opens: someone taps a phone against it at a
 * networking event and has about eight seconds. So it is one object, one
 * sentence, and every destination the site actually has — the contact routes,
 * the social accounts, and the pages worth reading — with the two things a
 * person does at an event on top: save the contact, copy the URL.
 *
 * The styling is print rather than interface: an inked plate with the
 * signature cut out of it, the destinations ruled onto the stock with
 * hairlines, and a perforated stub carrying the address. Nothing here fetches
 * an image, and the only script beside the copy button is the phone's
 * app-first attempt on the two schemes that answer — the rows are links
 * first, so the card paints before any script arrives.
 *
 * Dynamic by device: on a phone the Instagram and X rows try the app first
 * with the web URL as the fallback (the link itself, so no-JS is unchanged);
 * the add-to-contacts key is the loud 56px action and the copy key beneath it
 * is the labelled, quieter one. Detection is `pointer: coarse` plus a platform
 * UA hint — never a device-model string.
 */

export const metadata = metadataFor("/socials");

const CARD_LINE =
  "SKELETON: card line — the one sentence the card carries.";

/* The site's own pages, in the order they are worth opening. The address a
   row prints is the route itself: on a card it is the thing someone types if
   the tap fails. Writing and the shelf live in the Gallery; the formal
   record is the Journey. The route names stay — they are the card's chrome;
   the record copy around them is skeleton. */
const SITE_ROWS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/explorations", label: "Explorations" },
  { href: "/journey", label: "Journey" },
] as const;

/** The value a row prints, as a skeleton slot; the href stays the real route. */
const ROW_VALUE = "SKELETON: card value slot";

/* The accounts, grouped by what a person does with them: how to write to
   RYZHE, where the work and the record live, where things get published, and
   what gets listened to. The labels are `siteConfig.links`'s own — a row
   without a group here is a destination the card silently drops, so the type
   below fails the build on a label that does not exist. */
const GROUPS = [
  { title: "Contact", labels: ["Email"] },
  { title: "Professional", labels: ["GitHub", "LinkedIn"] },
  { title: "Publishing", labels: ["Medium", "Instagram", "X"] },
  { title: "Listening", labels: ["Spotify"] },
] as const satisfies readonly { title: string; labels: readonly (typeof siteConfig.links)[number]["label"][] }[];

export default function SocialsPage() {
  const cardUrl = `${siteConfig.url}/socials`;
  const grouped = GROUPS.map((group) => ({
    ...group,
    links: siteConfig.links.filter((link) =>
      (group.labels as readonly string[]).includes(link.label)
    ),
  }));

  return (
    <div data-page="socials" className="links-page">
      <MeshField variant="socials" />
      <section className="links-card" aria-labelledby="card-name">
        {/* The plate carries the mark, and the photo sits in its corner the way
            a portrait is glued to a printed card. The file is a crop of the
            recolour he chose — 192×240 for a 96×120 placement, so a 2× phone
            screen still gets a sharp one and the route pays 10 KB, not 60. */}
        <div className="links-plate">
          <RyzheMark weight="medium" className="links-mark" />
          <img
            className="links-portrait"
            src="/portrait/recolour-card.webp"
            width={192}
            height={240}
            alt="Rishi Patel"
            loading="eager"
            decoding="async"
          />
        </div>

        <div className="links-letter">
          <h1 id="card-name" className="text-heading text-ink">
            SKELETON: card name
          </h1>
          <p className="mt-2 text-body text-ink-secondary">{CARD_LINE}</p>
        </div>

        <div className="links-keys">
          <FoldSend
            href="/socials/card.vcf"
            download="rishi-patel.vcf"
            fallback=""
            label="Add to contacts"
            pendingLabel="Saving"
            successLabel="Saved"
            retryLabel="Try again"
            width={360}
            height={56}
            radius={10}
            stretch
            srOnlyStatus
            successStatus="Contact card downloaded."
            failureStatus="Could not download the contact card."
            className="links-add"
          />
          <CopyLink url={cardUrl} />
        </div>

        {/* The destinations, grouped by what each one is for. One nav and one
            heading per group — the same shape the card always had, now named
            for what a visitor does with it. */}
        {grouped.map((group) => (
          <nav key={group.title} aria-labelledby={`links-group-${group.title.toLowerCase()}`}>
            <h2
              id={`links-group-${group.title.toLowerCase()}`}
              className="links-group text-caption"
            >
              {group.title}
            </h2>
            <ul className="links-list">
              {group.links.map((link) => (
                <li key={link.label}>
                  <SocialRow label={link.label} href={link.href} value={ROW_VALUE} />
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <nav aria-labelledby="links-here">
          <h2 id="links-here" className="links-group text-caption">
            On the site
          </h2>
          <ul className="links-list">
            {SITE_ROWS.map((row) => (
              <li key={row.href}>
                <a
                  href={row.href}
                  data-pressable=""
                  className="links-row"
                >
                  <span className="links-row__head">
                    <PageMark />
                    <span className="text-title text-ink">{row.label}</span>
                  </span>
                  <span className="links-value font-mono text-small">
                    {row.href}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="links-stub">
          <p className="font-mono text-caption text-ink-muted">
            SKELETON: address stub — the address printed on the perforated stub.
          </p>
        </div>
      </section>
    </div>
  );
}
