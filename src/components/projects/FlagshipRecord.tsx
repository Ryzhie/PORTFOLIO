import Link from "next/link";
import { formatDay } from "@/lib/dates";
import { emphasize } from "@/lib/emphasis";
import { firstSentence } from "@/lib/summary";
import type { ProjectEntry } from "@/content/projects";
import { StatusArc } from "./StatusArc";
import { FigureCorners } from "./figureCorners";
import "./flagship.css";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * The flagship record (/projects/krypt-on) — direction-v3 §4: the register
 * line, the heading plate and its one sentence, the status band, and the
 * record stages hung off the thin cyan rail.
 *
 * Only stages the record can defend are rendered: a stage appears when the
 * data holds its prose or a filed field, an open field is never shown, and a
 * stage with nothing filed stays out of the page until it has something real.
 *
 * Materials: the heading is the page's one Plate (one hairline, corner
 * brackets, tinted page paper); the status band and the stage spine sit on
 * the Ground (rules and spacing only); the band's one disclosure is the page's
 * only Instrument. The page renders on the server with no script: the
 * disclosure is a native <details> and the addresses follow the rendered order.
 */
export function FlagshipRecord({
  entry,
  index,
  related,
}: {
  entry: ProjectEntry;
  index: number;
  related: ProjectEntry[];
}) {
  const record = entry.record;
  if (!record) return null;
  const progress = entry.progress;

  const evidenceStage = record.stages.find((stage) => stage.key === "evidence");
  const evidenceFiled =
    evidenceStage?.fields?.filter((field) => field.value !== undefined).length ?? 0;

  const filedStages = record.stages
    .map((stage) => ({
      ...stage,
      fields: stage.fields?.filter((field) => field.value !== undefined),
    }))
    .filter((stage) => stage.body !== undefined || (stage.fields?.length ?? 0) > 0);

  return (
    <article data-page="projects" className="record" aria-labelledby="record-title">
      <div className="record-wrap">
        <p className="record-back">
          <Link href="/projects" data-back-to-index className="tap link-dotted text-caption text-ink-muted">
            All projects
          </Link>
        </p>

        <header className="record-head page-plate">
          <FigureCorners />
          <div className="record-register font-mono text-caption">
            <span className="record-ref">#{pad(index + 1)}</span>
            <StatusArc status={entry.status} />
            <span className="record-programme">{record.programme}</span>
          </div>
          <h1 id="record-title" className="record-title display text-display page-ink">
            {entry.title}
          </h1>
          <p className="record-lede text-title text-ink">{emphasize(entry.summary)}</p>
        </header>

        <section className="record-band" aria-labelledby="record-status">
          <h2 id="record-status" className="sr-only">
            Record status
          </h2>
          <dl className="record-band-grid">
            <div className="record-band-cell record-band-cell--phase">
              <dt className="record-label font-mono text-caption">Phase</dt>
              <dd className="record-band-value text-small">{progress ? progress.phase : entry.status}</dd>
            </div>
            <div className="record-band-cell">
              <dt className="record-label font-mono text-caption">Last updated</dt>
              <dd className="record-band-value text-small">
                {progress ? (
                  <time dateTime={progress.lastVerified}>{formatDay(progress.lastVerified)}</time>
                ) : (
                  "Not on file"
                )}
              </dd>
            </div>
            <div className="record-band-cell">
              <dt className="record-label font-mono text-caption">Evidence level</dt>
              <dd className="record-band-value record-evidence font-mono text-caption">
                {evidenceFiled === 0 ? "None filed" : `${evidenceFiled} filed`}
              </dd>
            </div>
          </dl>

          {progress && (
            <details className="record-waiting">
              <summary className="record-waiting-summary tap">
                <span className="record-waiting-node" aria-hidden="true" />
                <span className="record-waiting-title text-small">What the record will hold</span>
                <span className="record-waiting-count font-mono text-caption">
                  {pad(progress.slots.length)}
                </span>
                <span className="record-waiting-toggle" aria-hidden="true" />
              </summary>
              <div className="record-waiting-body">
                <dl className="record-slots">
                  {progress.slots.map((slot) => (
                    <div key={slot.name} className="record-slot">
                      <dt className="record-slot-name font-mono text-caption">{slot.name}</dt>
                      <dd className="record-slot-fill text-small">{slot.fills}</dd>
                    </div>
                  ))}
                  <div className="record-slot">
                    <dt className="record-slot-name font-mono text-caption">Next milestone</dt>
                    <dd className="record-slot-fill text-small">{progress.milestone}</dd>
                  </div>
                </dl>
              </div>
            </details>
          )}
        </section>

        <ol className="record-stages">
          {filedStages.map((stage, i) => (
            <li key={stage.key} className="record-stage">
              <span className="record-node" aria-hidden="true" />
              <span className="record-branch" aria-hidden="true" />
              <div className="record-stage-inner">
                <h2 className="record-stage-title">
                  <span className="record-address font-mono text-caption">{pad(i + 1)}</span>
                  <span className="display text-heading">{stage.title}</span>
                </h2>
                {stage.body && <p className="record-prose text-body wrap-long">{emphasize(stage.body)}</p>}
                {stage.fields && stage.fields.length > 0 && (
                  <dl className="record-fields">
                    {stage.fields.map((field) => (
                      <div key={field.name} className="record-field">
                        <dt className="record-field-name font-mono text-caption">{field.name}</dt>
                        <dd className="record-field-value text-small wrap-long">{field.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </li>
          ))}

          {related.length > 0 && (
            <li className="record-stage">
              <span className="record-node" aria-hidden="true" />
              <span className="record-branch" aria-hidden="true" />
              <div className="record-stage-inner">
                <h2 className="record-stage-title">
                  <span className="record-address font-mono text-caption">
                    {pad(filedStages.length + 1)}
                  </span>
                  <span className="display text-heading">Related</span>
                </h2>
                <ul className="record-related">
                  {related.map((other) => (
                    <li key={other.slug}>
                      <Link href={`/projects/${other.slug}`} className="record-related-link">
                        <span className="record-related-title text-title">{other.title}</span>
                        <span className="record-related-desc text-small text-ink-secondary">
                          {firstSentence(other.summary)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          )}
        </ol>

        <footer className="record-foot">
          <Link href="/projects" className="tap link-dotted text-caption text-ink-muted">
            All projects
          </Link>
        </footer>
      </div>
    </article>
  );
}
