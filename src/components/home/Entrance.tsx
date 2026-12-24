import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { firstSentence } from "@/lib/summary";
import { homeModule } from "@/content/home";
import { ThreadMark } from "./ThreadMark";

/**
 * The entry-point moment: after the word and the sentence, the page says where
 * a visit starts. Two doors — the work on the desk, the record behind it — and
 * the one project being built now, named the way the record names it: the
 * approved description sentence and the status word, and nothing else. No
 * phase, milestone, date, framework or feature is claimed here that the record
 * does not carry, and the row is absent entirely if the register has no entry
 * to point at.
 *
 * It is the thread's first section, and it sits inside the hero's first
 * viewport rather than below it: the hierarchy is word, then sentence, then
 * doors, and a door the visitor has to scroll to find is not the tertiary of
 * anything. The who-line lives here too — it is evidence, not a headline, so it
 * is findable rather than announced.
 */

/* The featured line is the record's own first sentence, read from the entry
   so the record stays the one home of the wording. The shared helper in
   `src/lib/summary.ts` cuts it, so the register rows and this door can never
   drift apart. */

export function Entrance() {
  const krypton = getProjectBySlug("krypt-on");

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
              <span className="mt-2 block max-w-measure text-small text-ink-secondary">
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
              <span className="mt-2 block max-w-measure text-small text-ink-secondary">
                School, experience and skills, each line at the level the
                evidence supports.
              </span>
            </span>
          </Link>
        </li>

        {krypton && (
          <li className="border-t border-rule">
            {/* The status sits outside the link, in the record header's own
                order — status, title, description — so its help cursor never
                stands between the pointer and the door. */}
            <div className="thread-row py-4">
              <span aria-hidden="true" className="thread-node mt-1" />
              <div className="thread-body">
                <StatusLevel status={krypton.status} />
                <Link href={`/projects/${krypton.slug}`} className="page-row group block pt-2">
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

      <p className="thread-row mt-8 md:mt-16">
        <span aria-hidden="true" className="thread-indent" />
        <span className="thread-body max-w-measure text-caption text-ink-muted">
          {homeModule.who}
        </span>
      </p>
    </div>
  );
}
