import { metadataFor, siteConfig } from "@/content/site";
import { RyzheMark } from "@/components/RyzheMark";
import { CloudField } from "@/components/shell/CloudField";
import "./links.css";

/**
 * /links — the card.
 *
 * The page an NFC business card opens: someone taps a phone against it at a
 * networking event and has about eight seconds. So it is one object, one
 * sentence and four destinations, and it is the lightest route on the site —
 * no canvas, no image, no client component of its own, nothing to fetch.
 *
 * The styling is print rather than interface: a halftone band behind the
 * signature, an inked card edge, the destinations ruled onto the stock with
 * hairlines, and a perforated stub carrying the address a screenshot needs.
 */

export const metadata = metadataFor("/links");

const CARD_LINE =
  "Year 12 student in Harrow. I build software, take things apart, and write down what I find.";

/*
 * Instagram is the one destination this page does not print. There is no handle
 * in `siteConfig.links`, and a card cannot carry an address it was not given —
 * so the slot stays empty rather than guessed. Adding `{ label: "Instagram",
 * value, href }` to `siteConfig.links` puts a fifth row on the card and a
 * fifth link in the footer with no change here.
 */

export default function LinksPage() {
  const address = new URL(siteConfig.url).host;

  return (
    <div data-page="links" className="links-page">
      <CloudField variant="links" />
      <section className="links-card" aria-labelledby="card-name">
        <div className="links-letter">
          <div className="links-ink">
            <RyzheMark weight="medium" className="links-mark" />
          </div>
          <h1 id="card-name" className="display mt-4 text-heading text-ink">
            Rishi Patel
          </h1>
          <p className="mt-2 text-body text-ink-secondary">{CARD_LINE}</p>
        </div>

        <nav aria-label="Contact and profiles">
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
          </ul>
        </nav>

        <div className="links-stub">
          <p className="font-mono text-caption text-ink-muted">{address}</p>
        </div>
      </section>
    </div>
  );
}
