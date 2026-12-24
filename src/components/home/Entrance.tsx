import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { firstSentence } from "@/lib/summary";
import { homeModule } from "@/content/home";
import { ThreadMark } from "./ThreadMark";

/**
 * The entry-point moment: after the word and the sentence, the page says where
 * a visit starts. Two doors — the work on the desk, the record behind it.
 *
 * It is the thread's first section, and it sits inside the hero's first
 * viewport rather than below it: the hierarchy is word, then sentence, then
 * doors, and a door the visitor has to scroll to find is not the tertiary of
 * anything. The featured project and the who-line continue the same thread
 * immediately below the hero (`Featured`), because the first viewport has to
 * end above the floating dock — the dock is chrome and the hero is content, so
 * the content is the thing that moves.
 */

export function Entrance() {
  return (
    <div className="thread-frame hero-doors">
      <span className="thread-rail" data-start="mark" aria-hidden="true" />

      <ThreadMark>
        <h2 id="start-heading" className="display max-w-brief text-display text-ink">
          Where to start
        </h2>
      </ThreadMark>

      <ul className="mt-4 md:mt-8">
        <li>
          {/* The whole door is the target: the row is the link, so the
              pointer lands anywhere on it and the title answers. */}
          <Link href="/explorations" className="page-row thread-row py-4">
            <span aria-hidden="true" className="thread-node mt-1" />
            <span className="thread-body">
              <span className="page-row-ink block text-title font-medium text-ink">
                Explore the work
              </span>
              <span className="mt-2 block max-w-brief text-small text-ink-secondary">
                Open questions taken to a bench, and the hobbies with no mark
                scheme.
              </span>
            </span>
          </Link>
        </li>

        <li className="border-t border-rule">
          <Link href="/journey" className="page-row thread-row py-4">
            <span aria-hidden="true" className="thread-node mt-1" />
            <span className="thread-body">
              <span className="page-row-ink block text-title font-medium text-ink">
                Read the record
              </span>
              <span className="mt-2 block max-w-brief text-small text-ink-secondary">
                School, experience and skills, each line at the level the
                evidence supports.
              </span>
            </span>
          </Link>
        </li>
      </ul>
    </div>
  );
}

/**
 * The rest of *Where to start*: the one project being built now, named the way
 * the record names it — the approved description sentence and the status word,
 * and nothing else — and the who-line, which is evidence rather than a
 * headline, so it is findable rather than announced.
 *
 * It continues the same thread frame and the same rail, one step below the
 * hero, so it reads as the same section rather than a second one. The row is
 * absent entirely if the register has no entry to point at.
 */
export function Featured() {
  const krypton = getProjectBySlug("krypt-on");

  return (
    <section aria-label="Where to start, continued">
      <div className="mx-auto max-w-page px-4 md:px-8">
        <div className="thread-frame hero-featured">
          <span className="thread-rail" aria-hidden="true" />

          {krypton && (
            <div className="thread-row py-4">
              <span aria-hidden="true" className="thread-node mt-1" />
              <div className="thread-body">
                <StatusLevel status={krypton.status} />
                <Link href={`/projects/${krypton.slug}`} className="page-row group block pt-2">
                  <span className="page-row-ink block text-title font-medium text-ink">
                    {krypton.title}
                  </span>
                  <span className="mt-2 block max-w-brief text-body text-ink-secondary">
                    {firstSentence(krypton.summary)}
                  </span>
                </Link>
              </div>
            </div>
          )}

          <p className="thread-row mt-8 md:mt-16">
            <span aria-hidden="true" className="thread-indent" />
            <span className="thread-body max-w-measure text-caption text-ink-muted">
              {homeModule.who}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
