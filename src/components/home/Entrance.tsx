import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { StatusLevel } from "@/components/projects/StatusLevel";

/**
 * The entry-point moment, the masterplan's P1-1: after the hero, the page
 * says where a visit starts. Two doors — the work on the desk, the record
 * behind it — and the one project being built now, named the way the record
 * names it: the approved description sentence and the status word, and
 * nothing else. No phase, milestone, date, framework or feature is claimed
 * here that the record does not carry, and the row is absent entirely if the
 * register has no entry to point at.
 *
 * The rows are the page's own thread grammar — the violet rail, a node per
 * row, the mark opening the section — so the moment reads as the first
 * section of the page rather than a banner bolted under the hero. It becomes
 * the thread's first section: the rail that started at "How I think" now
 * starts here, and that section's rail simply continues it.
 */

/* The featured line is the record's own first sentence, read from the entry
   so the record stays the one home of the wording. The record's second
   sentence speaks for the record page itself ("this page records …") and does
   not travel. If the record's wording changes shape, the masterplan gate
   pins the expected sentence and fails loudly rather than letting the two
   drift apart. */
function firstSentence(text: string): string {
  const cut = text.indexOf(". ");
  return cut === -1 ? text : text.slice(0, cut + 1);
}

export function Entrance() {
  const krypton = getProjectBySlug("krypt-on");

  return (
    <section aria-labelledby="start-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <span className="thread-rail" data-start="mark" aria-hidden="true" />

          <div className="thread-row thread-mark">
            <span className="thread-indent" aria-hidden="true" />
            <h2
              id="start-heading"
              className="display sw-arrive max-w-brief text-display text-ink"
            >
              Where to start
            </h2>
          </div>

          <ul className="mt-16 md:mt-32">
            <li>
              {/* The whole door is the target: the row is the link, so the
                  pointer lands anywhere on it and the title answers. */}
              <Link
                href="/explorations"
                className="page-row thread-row py-8 md:py-16"
              >
                <span aria-hidden="true" className="thread-node mt-1" />
                <span className="thread-body">
                  <span className="page-row-ink block text-title font-medium text-ink">
                    Explore the work
                  </span>
                  <span className="mt-2 block max-w-measure text-small text-ink-secondary">
                    Open questions taken to a bench, and the hobbies with no
                    mark scheme.
                  </span>
                </span>
              </Link>
            </li>

            <li className="border-t border-rule">
              <Link
                href="/journey"
                className="page-row thread-row py-8 md:py-16"
              >
                <span aria-hidden="true" className="thread-node mt-1" />
                <span className="thread-body">
                  <span className="page-row-ink block text-title font-medium text-ink">
                    Read the record
                  </span>
                  <span className="mt-2 block max-w-measure text-small text-ink-secondary">
                    School, experience and skills, each line at the level the
                    evidence supports — and where it is pointed next.
                  </span>
                </span>
              </Link>
            </li>

            {krypton && (
              <li className="border-t border-rule">
                {/* The status sits outside the link, in the record header's
                    own order — status, title, description — so its help
                    cursor never stands between the pointer and the door. */}
                <div className="thread-row py-8 md:py-16">
                  <span aria-hidden="true" className="thread-node mt-1" />
                  <div className="thread-body">
                    <StatusLevel status={krypton.status} />
                    <Link
                      href={`/projects/${krypton.slug}`}
                      className="page-row group block pt-2"
                    >
                      <span className="page-row-ink block text-title font-medium text-ink">
                        {krypton.title}
                      </span>
                      <span className="mt-2 block max-w-measure text-body text-ink-secondary">
                        {firstSentence(krypton.summary)}
                      </span>
                    </Link>
                  </div>
                </div>
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
