import Link from "next/link";
import { getProjectBySlug } from "@/content/projects";
import { firstSentence } from "@/lib/summary";
import { SlipHead } from "./SlipHead";

/**
 * Branch 01 — where a visit starts. Two doors, one dead-square leaf each on
 * the branch's own rail. The whole row is the target.
 */
export function Entrance() {
  return (
    <section className="slip-section slip-doors" aria-labelledby="start-heading">
      <SlipHead address="01" headingId="start-heading">
        Where to start
      </SlipHead>

      <ol className="slip-leaves slip-leaves--links">
        <li>
          <Link href="/explorations" className="slip-leaf slip-leaf--link slip-leaf--door page-row">
            <span className="slip-leaf-node" aria-hidden="true" />
            <span className="slip-leaf-addr font-mono text-caption">01-1</span>
            <span className="slip-leaf-title page-row-ink display text-display font-medium text-ink">
              Explore the work
            </span>
          </Link>
        </li>
        <li>
          <Link href="/journey" className="slip-leaf slip-leaf--link slip-leaf--door page-row">
            <span className="slip-leaf-node" aria-hidden="true" />
            <span className="slip-leaf-addr font-mono text-caption">01-2</span>
            <span className="slip-leaf-title page-row-ink display text-display font-medium text-ink">
              Read the record
            </span>
          </Link>
        </li>
      </ol>
    </section>
  );
}

/**
 * Branch 02 — the one project being built now, named the way the record names
 * it: the approved sentence and a dossier of real values (status, phase, last
 * verified). The leaf spans the frame as the record's cover plate: the name
 * and sentence on the left, the dossier table on the right. No gauge, no
 * badge. The branch is absent if the register has no entry to point at.
 */
export function Featured() {
  const krypton = getProjectBySlug("krypt-on");
  if (!krypton) return null;

  return (
    <section className="slip-section slip-featured" aria-labelledby="featured-heading">
      <SlipHead address="02" headingId="featured-heading">
        {krypton.title}
      </SlipHead>

      <ol className="slip-leaves">
        <li>
          <Link
            href={`/projects/${krypton.slug}`}
            className="slip-leaf slip-leaf--link slip-leaf--note slip-leaf--featured page-row"
          >
            <span className="slip-leaf-node" aria-hidden="true" />
            <span className="slip-leaf-body">
              <span className="slip-leaf-addr font-mono text-caption">02-1</span>{" "}
              <span className="slip-leaf-copy page-row-ink text-body text-ink-secondary">
                {firstSentence(krypton.summary)}
              </span>
            </span>
            <dl className="slip-dossier slip-dossier--plate">
              <div className="slip-dossier-row">
                <dt className="text-caption text-ink-muted">Status</dt>
                <dd className="font-mono text-caption text-ink">{krypton.status}</dd>
              </div>
              {krypton.progress?.phase && (
                <div className="slip-dossier-row">
                  <dt className="text-caption text-ink-muted">Phase</dt>
                  <dd className="font-mono text-caption text-ink">
                    {krypton.progress.phase}
                  </dd>
                </div>
              )}
              {krypton.progress?.lastVerified && (
                <div className="slip-dossier-row">
                  <dt className="text-caption text-ink-muted">Last verified</dt>
                  <dd className="font-mono text-caption text-ink">
                    {krypton.progress.lastVerified}
                  </dd>
                </div>
              )}
            </dl>
          </Link>
        </li>
      </ol>
    </section>
  );
}
