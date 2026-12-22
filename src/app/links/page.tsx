import Link from "next/link";
import { metadataFor, siteConfig } from "@/content/site";
import { RyzheMark } from "@/components/RyzheMark";
import { CloudField } from "@/components/shell/CloudField";
import { CopyLink } from "./CopyLink";
import "./links.css";

/**
 * /links — the card.
 *
 * The page an NFC business card opens: someone taps a phone against it at a
 * networking event and has about eight seconds. So it is one object, one
 * sentence, and every destination the site actually has — the four contact
 * routes, the honest gap where Instagram would be, and the four pages worth
 * reading — with the two things a person does at an event on top: save the
 * contact, copy the URL.
 *
 * The styling is print rather than interface: an inked plate with the
 * signature cut out of it, the destinations ruled onto the stock with
 * hairlines, and a perforated stub carrying the address. Nothing here fetches
 * an image, and the only script is the copy button, so the card is painted
 * before the shell's JavaScript arrives.
 */

export const metadata = metadataFor("/links");

const CARD_LINE =
  "Year 12 student in Harrow. I build software, take things apart, and write down what I find.";

/* The site's own pages, in the order they are worth opening. The address a
   row prints is the route itself: on a card it is the thing someone types if
   the tap fails. */
const SITE_ROWS = [
  { href: "/writing", label: "Writing" },
  { href: "/library", label: "Library" },
  { href: "/explorations", label: "Explorations" },
  { href: "/profile", label: "Profile" },
] as const;

/*
 * Instagram is the one destination this card does not print as a link. There
 * is no handle in `siteConfig.links`, and a card cannot carry an address it
 * was not given — so the row stays, saying so, rather than being filled with a
 * guess. Adding `{ label: "Instagram", value, href }` to `siteConfig.links`
 * puts a real fifth row here and a fifth link in the footer with no change in
 * this file.
 */

export default function LinksPage() {
  const address = new URL(siteConfig.url).host;
  const cardUrl = `${siteConfig.url}/links`;

  return (
    <div data-page="links" className="links-page">
      <CloudField variant="links" />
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
          <a
            href="/links/card.vcf"
            download="rishi-patel.vcf"
            data-pressable=""
            className="links-key text-small"
          >
            Add to contacts
          </a>
          <CopyLink url={cardUrl} />
        </div>

        <nav aria-labelledby="links-elsewhere">
          <h2 id="links-elsewhere" className="links-group text-caption">
            Elsewhere
          </h2>
          <ul className="links-list">
            {siteConfig.links.map((link) => {
              const external = link.href.startsWith("http");
              return (
                <li key={link.label}>
                  <a
                    href={link.href}
                    data-pressable=""
                    className="links-row"
                    {...(external
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                  >
                    <span className="block text-title text-ink">
                      {link.label}
                    </span>
                    <span className="links-value font-mono text-small">
                      <bdi>{link.value}</bdi>
                    </span>
                  </a>
                </li>
              );
            })}
            <li>
              <div className="links-row links-row--empty">
                <span className="block text-title text-ink-muted">
                  Instagram
                </span>
                <span className="links-value font-mono text-small">
                  not published
                </span>
              </div>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="links-here">
          <h2 id="links-here" className="links-group text-caption">
            On the site
          </h2>
          <ul className="links-list">
            {SITE_ROWS.map((row) => (
              <li key={row.href}>
                <Link
                  href={row.href}
                  prefetch={false}
                  data-pressable=""
                  className="links-row"
                >
                  <span className="block text-title text-ink">
                    {row.label}
                  </span>
                  <span className="links-value font-mono text-small">
                    {row.href}
                  </span>
                </Link>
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
