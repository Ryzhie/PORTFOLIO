import { formatDay } from "@/lib/dates";
import type { ProjectEntry } from "@/content/projects";
import "./records.css";

/**
 * The honest progress band, in place of "what I have of it" for a record
 * whose artefact is still being built. The slots sit in the one acrylic
 * recess the grammar allows, separated by 1px inset rules; the dashed outline
 * belongs to the register pull's emptied slot and appears nowhere else. The
 * phase is stated only as the status the record can defend, no stage is
 * picked, no milestone is invented.
 */
export function ProgressBand({ entry }: { entry: ProjectEntry }) {
  const progress = entry.progress;
  if (!progress) return null;

  const statusWord = entry.status.charAt(0).toUpperCase() + entry.status.slice(1);
  const four = progress.slots.length === 4;

  return (
    <div className="band">
      <p className="band-phase wrap-long text-body">
        <span className="band-phase-word">{statusWord}.</span> {progress.phase}
      </p>

      <dl className={`band-slots${four ? " band-slots--four" : ""}`}>
        {progress.slots.map((slot) => (
          <div key={slot.name} className="band-slot">
            <dt className="band-name font-mono text-caption">{slot.name}</dt>
            <dd className="band-fills wrap-long text-small">{slot.fills}</dd>
          </div>
        ))}

        <div className="band-slot band-slot--wide">
          <dt className="band-name font-mono text-caption">Next milestone</dt>
          <dd className="band-fills wrap-long text-small">{progress.milestone}</dd>
        </div>
      </dl>

      <dl className="band-verified">
        <dt className="band-name font-mono text-caption">Last verified</dt>
        <dd className="band-value text-small">
          <time dateTime={progress.lastVerified}>{formatDay(progress.lastVerified)}</time>
        </dd>
      </dl>
    </div>
  );
}
