import { metadataFor, siteConfig } from "@/content/site";
import { RyzheMark } from "@/components/RyzheMark";
import { MeshField } from "@/components/shell/MeshField";
import { FoldSend } from "@/components/home/FoldSend";
import { CopyLink } from "./CopyLink";
import { PageMark } from "./LinkMarks";
import { SocialList } from "./SocialRow";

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
 * the add-to-contacts key is the loud 56px action; on desktop the rows are
 * standard links and the copy affordance leads. Detection is
 * `pointer: coarse` plus a platform UA hint — never a device-model string.
 */

export const metadata = metadataFor("/socials");

const CARD_LINE =
  "Year 12 student in Harrow. I build software, take things apart, and write down what I find.";

/* The site's own pages, in the order they are worth opening. The address a
   row prints is the route itself: on a card it is the thing someone types if
   the tap fails. Writing and the shelf live in the Gallery; the formal
   record is the Journey. */
const SITE_ROWS = [
  { href: "/gallery", label: "Gallery" },
  { href: "/explorations", label: "Explorations" },
  { href: "/journey", label: "Journey" },
] as const;

export default function SocialsPage() {
  const address = new URL(siteConfig.url).host;
  const cardUrl = `${siteConfig.url}/socials`;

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
            Rishi Patel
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

        <nav aria-labelledby="links-elsewhere">
          <h2 id="links-elsewhere" className="links-group text-caption">
            Elsewhere
          </h2>
          <ul className="links-list">
            <SocialList />
          </ul>
        </nav>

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
          <p className="font-mono text-caption text-ink-muted">{address}</p>
        </div>
      </section>
    </div>
  );
}
