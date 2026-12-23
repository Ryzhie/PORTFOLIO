import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { firstSentence } from "@/lib/summary";
import { homeModule } from "@/content/home";

/**
 * The entry-point moment: after the hero, the page says where a visit starts.
 * Two doors — the work on the desk, the record behind it — and the one project
 * being built now, named the way the record names it: the approved description
 * sentence and the status word, and nothing else. No phase, milestone, date,
 * framework or feature is claimed here that the record does not carry, and the
 * row is absent entirely if the register has no entry to point at.
 *
 * The thread grammar stays: the violet-blue rail, a node per row, the mark
 * opening the section. The doors are clear acrylic shells — a 4% fill, a lit
 * rim and a static specular, no blur — so the fold gradient reads through them
 * without costing a backdrop filter on scroll.
 */

export function Entrance() {
  const krypton = getProjectBySlug("krypt-on");

  return (
    <section aria-labelledby="start-heading" className="home-section">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-start="mark" aria-hidden="true" />

          <div className="thread-row thread-mark">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <h2
                id="start-heading"
                className="display sw-arrive max-w-brief text-display text-ink"
              >
                Where to start
              </h2>
              <p className="mt-4 max-w-measure text-caption text-ink-muted md:mt-8">
                {homeModule.who}
              </p>
            </div>
          </div>

          <div className="thread-row mt-16 md:mt-32">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <div className="home-doors">
                <Link href="/explorations" className="home-door glass sw-rise">
                  <span className="home-door-ball" aria-hidden="true" />
                  <span className="home-door-title display block text-heading text-ink">
                    Explore the work
                  </span>
                  <span className="mt-4 block max-w-measure text-small text-ink-secondary">
                    Open questions taken to a bench, and the hobbies with no
                    mark scheme.
                  </span>
                  <span className="home-door-line" aria-hidden="true" />
                </Link>

                <Link href="/journey" className="home-door glass sw-rise">
                  <span className="home-door-ball" aria-hidden="true" />
                  <span className="home-door-title display block text-heading text-ink">
                    Read the record
                  </span>
                  <span className="mt-4 block max-w-measure text-small text-ink-secondary">
                    School, experience and skills, each line at the level the
                    evidence supports.
                  </span>
                  <span className="home-door-line" aria-hidden="true" />
                </Link>
              </div>

              {krypton && (
                <div className="home-feature glass sw-rise mt-4">
                  <div className="home-feature-copy">
                    <StatusLevel status={krypton.status} />
                    <Link
                      href={`/projects/${krypton.slug}`}
                      className="page-row group block pt-2"
                    >
                      <span className="page-row-ink display block text-heading text-ink">
                        {krypton.title}
                      </span>
                      <span className="mt-4 block max-w-measure text-body text-ink-secondary">
                        {firstSentence(krypton.summary)}
                      </span>
                    </Link>
                  </div>
                  <div className="home-feature-orb" aria-hidden="true">
                    <span className="home-orb home-orb-feature" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
