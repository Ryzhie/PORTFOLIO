import { PLATE_PALETTES } from "@/lib/plate-tokens";
import { certificateAlt, type Certificate } from "@/content/certificates";
import { CertificatePlate } from "./CertificatePlate";
import "./cert-feature.css";

/**
 * The featured certificate, two ways: the engraved plate the section is
 * anchored by, and the real scan it is engraved from, side by side. The plate
 * is the rendered art; the scan is the evidence. On narrow screens the pair
 * stacks, plate first, so the scan still sits directly beside the plate it
 * belongs to.
 */
export function CertificateFeature({ record }: { record: Certificate }) {
  const facts = [
    record.title,
    record.result,
    record.body,
    record.scope && record.scope !== record.body ? record.scope : "",
    record.date,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="cert-feature">
      <figure className="cert-feature__item cert-feature__plate">
        <CertificatePlate
          record={{
            mark: record.body,
            title: record.title,
            caption: `${record.result} · ${record.date}`,
          }}
          themes={PLATE_PALETTES}
        />
        <figcaption className="cert-feature__caption">
          <span className="cert-feature__label font-mono text-caption text-ink-muted">
            Engraved plate
          </span>
          <span className="cert-feature__note text-small text-ink-secondary">
            The record as an engraved plate.
          </span>
        </figcaption>
      </figure>

      <figure className="cert-feature__item cert-feature__scan">
        <a
          className="cert-feature__scan-frame"
          href={`/certificates/${record.slug}.webp`}
          target="_blank"
          rel="noreferrer"
          aria-label={`${facts}. Open the scan in a new tab.`}
        >
          <img
            src={`/certificates/${record.slug}.webp`}
            width={record.width}
            height={record.height}
            alt={certificateAlt(record)}
            loading="lazy"
            decoding="async"
          />
        </a>
        <figcaption className="cert-feature__caption">
          <span className="cert-feature__label font-mono text-caption text-ink-muted">
            The scan
          </span>
          <span className="cert-feature__note text-small text-ink-secondary">
            {facts}.
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
