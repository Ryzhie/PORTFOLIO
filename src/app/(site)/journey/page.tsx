import { metadataFor } from "@/content/site";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { siteConfig } from "@/content/site";
import { certificates, certificateNote } from "@/content/certificates";
import { PLATE_PALETTES } from "@/lib/plate-tokens";
import { ToolGlass } from "./_components/ToolGlass";
import { CertificateIndex } from "./_components/CertificateIndex";
import { CertificatePlate } from "./_components/CertificatePlate";
import { ReflectiveCard } from "./_components/ReflectiveCard";
import { SloshGauge, type SloshLevel } from "./_components/SloshGauge";
import { isFilled } from "@/content/shape";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";
import { MeshField } from "@/components/shell/MeshField";
import { emphasize } from "@/lib/emphasis";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";

export const metadata = metadataFor("/journey");

const BAND: Record<string, SloshLevel> = {
  Practised: 3,
  Familiar: 2,
  Exploring: 1,
};

const SKILLS = profileData.skills.groups.flatMap((group) =>
  group.items.map((item) => ({
    name: item.name,
    evidence: item.evidence,
    level: BAND[group.level] ?? 1,
    // An optional pointer to where the object behind the skill lives, when
    // that place is another page (the desk, a project record).
    link: "link" in item ? item.link : undefined,
  }))
);

function SectionHeading({
  id,
  title,
  note,
}: {
  id: string;
  title: string;
  note?: string;
}) {
  return (
    <div>
      <h2 id={id} className="display sw-arrive text-title text-ink sm:text-heading">
        {title}
      </h2>
      {note ? (
        <p className="mt-2 max-w-measure text-small text-ink-muted">{emphasize(note)}</p>
      ) : null}
    </div>
  );
}

export default function JourneyPage() {
  const mail = siteConfig.links[0];
  const { record } = profileData;

  return (
    <div data-page="journey" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="journey" />
      <header>
        <ReflectiveCard
          name={profileData.name}
          role={record.role}
          status={record.status}
          school={record.school}
          recordId={record.id}
          monogram={record.monogram}
        />
        <p className="mt-8 max-w-measure text-small text-ink-secondary">
          How Rishi got here — school, experience and skills, each line at the
          level the evidence supports — and where it is pointed next.{" "}
          {certificates.length} of the original certificates, scanned.
        </p>
      </header>

      <section
        aria-labelledby="education-heading"
        className="page-section mt-8 pt-4"
      >
        <SectionHeading id="education-heading" title="Education" />
        <div className="page-plate mt-8 px-4 py-8 md:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h3 dir="auto" className="wrap-long text-title text-ink">
              {profileData.education.current.institution}
            </h3>
            <p className="text-small text-ink-muted">
              Harrow, London. A-levels in progress.
            </p>
          </div>
          {!isFilled(profileData.education.current.subjects) ? (
            <p className="mt-8 text-small text-ink-muted">
              No subjects recorded yet.
            </p>
          ) : (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {profileData.education.current.subjects.map((s) => (
                <li key={s.subject} className="flex items-baseline gap-4">
                  <span className="w-16 shrink-0 font-mono text-caption text-ink-muted">
                    {s.board}
                  </span>
                  <span dir="auto" className="wrap-long text-small text-ink-secondary">
                    {s.subject}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-8">
          <MarginalNote note={emphasize(profileData.education.gcse.note)}>
            <div>
              <h3 className="text-title text-ink">GCSEs</h3>
              {!isFilled(profileData.education.gcse.results) ? (
                <p className="mt-8 text-small text-ink-muted">
                  No grades recorded yet.
                </p>
              ) : (
                <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
                  {profileData.education.gcse.results.map((r) => (
                    <li
                      key={r.subject}
                      className="flex items-baseline justify-between gap-4 border-b border-rule py-2"
                    >
                      <span dir="auto" className="min-w-0 wrap-long text-small text-ink-secondary">
                        {r.subject}
                      </span>
                      <span className="shrink-0 font-mono text-small text-ink">
                        <Annotated mark="ring">{r.grade}</Annotated>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </MarginalNote>
        </div>
      </section>

      <section
        aria-labelledby="experience-heading"
        className="page-section mt-8 pt-4"
      >
        <SectionHeading id="experience-heading" title="Along the way" />
        <div className="mt-8">
          {!isFilled(profileData.experience) && (
            <p className="border-b border-rule py-4 text-small text-ink-muted">
              Nothing recorded here yet.
            </p>
          )}
          {profileData.experience.map((exp) => (
            <article
              key={exp.organisation}
              className="border-b border-rule py-8 first:pt-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <h3 dir="auto" className="min-w-0 wrap-long text-title text-ink">
                  {exp.organisation}
                </h3>
                <p className="shrink-0 font-mono text-caption text-ink-muted">
                  {exp.period}
                </p>
              </div>
              <p dir="auto" className="mt-1 wrap-long text-small text-data">
                {exp.role}
              </p>
              <ul className="mt-4 space-y-2">
                {exp.points.map((pt, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-small text-ink-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="page-mark mt-2 h-1 w-1 shrink-0 rounded-card"
                    />
                    <span dir="auto" className="wrap-long">
                      {pt}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="skills-heading"
        className="page-section mt-8 pt-4"
      >
        <SectionHeading id="skills-heading" title="Skills" />
        {!isFilled(SKILLS) ? (
          <p className="mt-8 text-small text-ink-muted">
            No skill has been levelled yet.
          </p>
        ) : (
          <div className="mt-8">
            <MarginalNote note={emphasize(profileData.skills.note)}>
              <ul>
                {SKILLS.map((skill, index) => {
                  const id = `skill-${index}`;
                  return (
                    <li key={skill.name} className="skill-row">
                      <div className="min-w-0">
                        <h3 id={id} dir="auto" className="wrap-long text-small text-ink">
                          {skill.name}
                        </h3>
                        <p dir="auto" className="mt-1 wrap-long text-caption text-ink-muted">
                          {skill.evidence}
                          {skill.link ? (
                            <>
                              {" "}
                              <Link
                                href={skill.link.href}
                                className="link-dotted page-link text-ink"
                              >
                                {skill.link.label}
                              </Link>
                              .
                            </>
                          ) : null}
                        </p>
                      </div>
                      <SloshGauge
                        level={skill.level}
                        labelId={id}
                        evidence={skill.evidence}
                        index={index}
                      />
                    </li>
                  );
                })}
              </ul>
            </MarginalNote>
          </div>
        )}
        <div className="mt-8">
          <h3 className="text-small text-ink-muted">
            The bench, as glyphs
          </h3>
          <div className="mt-8 overflow-x-clip">
            <ToolGlass />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="certificates-heading"
        className="page-section mt-8 pt-4"
      >
        <SectionHeading id="certificates-heading" title="Certificates" />
        <div className="mt-8">
          {certificates.length === 0 ? (
            <p className="text-small text-ink-muted">
              No scan has been filed on this page yet.
            </p>
          ) : (
            <>
              <CertificatePlate
                record={{
                  mark: certificates[0].body,
                  title: certificates[0].title,
                  caption: `${certificates[0].result} · ${certificates[0].date}`,
                }}
                themes={PLATE_PALETTES}
              />
              <MarginalNote
                note={`${certificateNote} Two further documents are held back for now: both say only that a special mention was received, and neither names a subject, so there is nothing honest to caption them with.`}
              >
                <div className="mt-16">
                  <CertificateIndex />
                </div>
              </MarginalNote>
            </>
          )}
        </div>
      </section>

      <section
        aria-labelledby="direction-heading"
        className="page-section mt-8 pt-4"
      >
        <SectionHeading
          id="direction-heading"
          title="Direction"
          note={profileData.direction.note}
        />
        {!isFilled(profileData.aspirations) ? (
          <p className="mt-8 text-small text-ink-muted">
            Nothing under consideration yet.
          </p>
        ) : (
          <ul className="mt-8 flex flex-wrap gap-2">
            {profileData.aspirations.map((area) => (
              <li
                key={area}
                dir="auto"
                className="rule-all max-w-full bg-surface px-4 py-2 text-caption text-ink-secondary wrap-long"
              >
                {area}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="page-rule mt-16 flex flex-col gap-4 border-t py-8 sm:flex-row sm:items-baseline sm:justify-between">
        <p className="text-small text-ink-muted">
          <Link
            href={profileData.widerLayer.href}
            className="link-dotted page-link text-ink"
          >
            {profileData.widerLayer.label}
          </Link>
          .
        </p>
        <div className="flex flex-col gap-2 sm:items-baseline sm:text-right">
          <a
            href={mail.href}
            className="tap link-dotted page-link text-small text-ink-secondary"
          >
            {mail.value}
          </a>
          <Revised iso={routeRevised("/journey")} />
        </div>
      </footer>
    </div>
  );
}
