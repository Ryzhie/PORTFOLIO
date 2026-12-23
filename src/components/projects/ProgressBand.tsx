import { formatDay } from "@/lib/dates";
import type { ProjectEntry } from "@/content/projects";

/**
 * The honest progress band, in place of "what I have of it" for a record
 * whose artefact is still being built. One band, not a section per stage:
 * the phase stated only as the status the record can defend, named slots
 * that stay visibly empty until real evidence exists, the next milestone as
 * a slot rather than a claim, and the day the record was last verified. No
 * stage is picked, no milestone is invented, and nothing here stands in for
 * evidence that has not been filed.
 */
export function ProgressBand({ entry }: { entry: ProjectEntry }) {
  const progress = entry.progress;
  if (!progress) return null;

  const status = entry.status;
  const statusWord = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <section
      aria-labelledby="progress-band"
      className="progress-band page-section mt-8 pt-8"
    >
      <h2
        id="progress-band"
        className="font-mono text-caption uppercase tracking-wide text-ink-muted"
      >
        Where it stands
      </h2>
      {/* The phase runs as the band's opening line, not as a labelled row: the
          status word already names it, so a "Status" label between the heading
          and the sentence was a second label for the same fact. */}
      <p className="mt-4 max-w-measure wrap-long border-b border-rule pb-4 text-body text-ink-secondary">
        <span className="text-ink">{statusWord}.</span> {progress.phase}
      </p>

      <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {progress.slots.map((slot) => (
          <div
            key={slot.name}
            className="flex flex-col border border-dashed border-rule-strong p-8"
          >
            <dt className="font-mono text-caption uppercase tracking-wide text-ink-muted">
              {slot.name}
            </dt>
            <dd className="mt-auto wrap-long pt-8 text-small text-ink-secondary">
              {slot.fills}
            </dd>
          </div>
        ))}

        <div className="flex flex-col border border-dashed border-rule-strong p-8 sm:col-span-2">
          <dt className="font-mono text-caption uppercase tracking-wide text-ink-muted">
            Next milestone
          </dt>
          <dd className="mt-auto wrap-long pt-8 text-small text-ink-secondary">
            {progress.milestone}
          </dd>
        </div>

        <div className="border-b border-rule py-4 sm:col-span-2">
          <dt className="font-mono text-caption uppercase tracking-wide text-ink-muted">
            Last verified
          </dt>
          <dd className="mt-2 text-small text-ink">
            <time dateTime={progress.lastVerified}>
              {formatDay(progress.lastVerified)}
            </time>
          </dd>
        </div>
      </dl>
    </section>
  );
}
