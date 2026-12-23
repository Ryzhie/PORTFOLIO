import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { firstSentence } from "@/lib/summary";
import { homeModule } from "@/content/home";
import "./entrance-thinking.css";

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
 * rim and a static specular, no blur — with a knob and a lit foot line, so the
 * fold gradient reads through them without costing a backdrop filter on
 * scroll.
 */

export function Entrance() {
  const krypton = getProjectBySlug("krypt-on");

  return (
    <section aria-labelledby="start-heading" className="home-section home-entrance">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-start="mark" aria-hidden="true" />

          <div className="thread-row thread-mark et-head">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body et-head-body">
              <h2
                id="start-heading"
                className="display sw-arrive max-w-brief text-display text-ink"
              >
                Where to start
              </h2>
              <p className="max-w-measure text-caption text-ink-muted">
                {homeModule.who}
              </p>
            </div>
          </div>

          <div className="thread-row et-doors-row">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <ul className="et-doors">
                <li className="et-door-item">
                  <Link href="/explorations" className="et-door sw-rise">
                    <span className="et-door-head" aria-hidden="true">
                      <span className="et-door-orb" />
                      <span className="et-door-rule" />
                    </span>
                    <span className="et-door-title display text-heading text-ink">
                      Explore the work
                    </span>
                    <span className="sr-only">: </span>
                    <span className="et-door-copy max-w-measure text-small text-ink-secondary">
                      Open questions taken to a bench, and the hobbies with no
                      mark scheme.
                    </span>
                    <span className="et-door-foot" aria-hidden="true">
                      <span className="et-door-line" />
                    </span>
                  </Link>
                </li>

                <li className="et-door-item">
                  <Link href="/journey" className="et-door sw-rise">
                    <span className="et-door-head" aria-hidden="true">
                      <span className="et-door-orb" />
                      <span className="et-door-rule" />
                    </span>
                    <span className="et-door-title display text-heading text-ink">
                      Read the record
                    </span>
                    <span className="sr-only">: </span>
                    <span className="et-door-copy max-w-measure text-small text-ink-secondary">
                      School, experience and skills, each line at the level the
                      evidence supports.
                    </span>
                    <span className="et-door-foot" aria-hidden="true">
                      <span className="et-door-line" />
                    </span>
                  </Link>
                </li>
              </ul>

              {krypton && (
                <article className="et-feature glass sw-rise">
                  <div className="et-feature-copy">
                    <StatusLevel status={krypton.status} />
                    <Link
                      href={`/projects/${krypton.slug}`}
                      className="et-feature-link group block"
                    >
                      <span className="et-feature-title display text-heading text-ink">
                        {krypton.title}
                      </span>
                      <span className="sr-only">: </span>
                      <span className="et-feature-summary block max-w-measure text-body text-ink-secondary">
                        {firstSentence(krypton.summary)}
                      </span>
                    </Link>
                  </div>
                  <div className="et-feature-art" aria-hidden="true">
                    <span className="et-orb et-feature-orb" />
                    <span className="et-orb et-feature-orb-sm" />
                  </div>
                </article>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
