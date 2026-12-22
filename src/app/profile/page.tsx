import { metadataFor } from "@/content/site";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { siteConfig } from "@/content/site";
import { certificates, certificateNote } from "@/content/certificates";
import { FadeIn } from "@/components/FadeIn";
import { ToolGlass } from "./_components/ToolGlass";
import { CertificateShelf } from "./_components/CertificateShelf";
import { ReflectiveCard } from "./_components/ReflectiveCard";
import { SloshGauge, type SloshLevel } from "./_components/SloshGauge";

export const metadata = metadataFor("/profile");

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
      <h2 id={id} className="display text-title text-ink sm:text-heading">
        {title}
      </h2>
      {note ? (
        <p className="mt-2 max-w-measure text-small text-ink-muted">{note}</p>
      ) : null}
    </div>
  );
}

export default function ProfilePage() {
  const mail = siteConfig.links[0];
  const { record } = profileData;

  return (
    <div className="mx-auto max-w-rail px-8 py-16 ed3-rail md:px-16 md:py-16">
      <header>
        <FadeIn>
          <ReflectiveCard
            name={profileData.name}
            role={record.role}
            status={record.status}
            school={record.school}
            recordId={record.id}
            monogram={record.monogram}
          />
        </FadeIn>
        <FadeIn delay={0.05}>
          <p className="mt-8 max-w-measure text-small text-ink-secondary">
            This page is the formal layer of RYZHE: education, experience and
            skills, stated at their true level, and{" "}
            {certificates.length} of the original certificates, scanned. The
            wider layer of the same person lives at{" "}
            <Link
              href={profileData.widerLayer.href}
              className="link-dotted text-ink"
            >
              {profileData.widerLayer.label}
            </Link>
            .
          </p>
        </FadeIn>
      </header>

      <section
        aria-labelledby="education-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <FadeIn>
          <SectionHeading id="education-heading" title="Education" />
        </FadeIn>
        <FadeIn delay={0.05}>
          <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-0">
            <div className="md:pr-8">
              <h3 className="text-title text-ink">
                {profileData.education.current.institution}
              </h3>
              <p className="mt-2 text-small text-ink-muted">
                Harrow, London. A-levels in progress.
              </p>
              <ul className="mt-8 space-y-4">
                {profileData.education.current.subjects.map((s) => (
                  <li key={s.subject} className="flex items-baseline gap-4">
                    <span className="w-16 shrink-0 font-mono text-caption text-ink-muted">
                      {s.board}
                    </span>
                    <span className="text-small text-ink-secondary">
                      {s.subject}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:border-l md:border-rule md:pl-8">
              <h3 className="text-title text-ink">GCSEs</h3>
              <p className="mt-2 text-small text-ink-muted">
                {profileData.education.gcse.note}
              </p>
              <ul className="mt-8 grid gap-x-8 sm:grid-cols-2">
                {profileData.education.gcse.results.map((r) => (
                  <li
                    key={r.subject}
                    className="flex items-baseline justify-between gap-4 border-b border-rule py-2"
                  >
                    <span className="min-w-0 text-small text-ink-secondary">
                      {r.subject}
                    </span>
                    <span className="font-mono text-small text-ink">
                      {r.grade}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </FadeIn>
      </section>

      <section
        aria-labelledby="experience-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <FadeIn>
          <SectionHeading id="experience-heading" title="Experience" />
        </FadeIn>
        <FadeIn delay={0.05}>
          <div className="mt-8">
            {profileData.experience.map((exp) => (
              <article
                key={exp.organisation}
                className="border-b border-rule py-8 first:pt-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                  <h3 className="text-title text-ink">{exp.organisation}</h3>
                  <p className="font-mono text-caption text-ink-muted">
                    {exp.period}
                  </p>
                </div>
                <p className="mt-1 text-small text-data">{exp.role}</p>
                <ul className="mt-4 space-y-2">
                  {exp.points.map((pt, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-small text-ink-secondary"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-card bg-accent"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </FadeIn>
      </section>

      <section
        aria-labelledby="certificates-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <FadeIn>
          <SectionHeading
            id="certificates-heading"
            title="Certificates"
            note={`${certificateNote} Two further documents are held back for now: both say only that a special mention was received, and neither names a subject, so there is nothing honest to caption them with.`}
          />
        </FadeIn>
        <FadeIn delay={0.05}>
          <div className="mt-8">
            <CertificateShelf />
          </div>
        </FadeIn>
      </section>

      <section
        aria-labelledby="skills-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <FadeIn>
          <SectionHeading
            id="skills-heading"
            title="Skills"
            note={profileData.skills.note}
          />
        </FadeIn>
        <FadeIn delay={0.05}>
          <ul className="mt-8">
            {SKILLS.map((skill, index) => {
              const id = `skill-${index}`;
              return (
                <li
                  key={skill.name}
                  className="skill-row"
                >
                  <div className="min-w-0">
                    <h3 id={id} className="text-small text-ink">
                      {skill.name}
                    </h3>
                    <p className="mt-1 text-caption text-ink-muted">
                      {skill.evidence}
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
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="mt-16 border-t border-rule pt-8">
            <h3 className="text-small text-ink-muted">
              The bench, as glyphs
            </h3>
            <div className="mt-8 overflow-x-clip">
              <ToolGlass />
            </div>
          </div>
        </FadeIn>
      </section>

      <section
        aria-labelledby="direction-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <FadeIn>
          <SectionHeading
            id="direction-heading"
            title="Direction"
            note={profileData.direction.note}
          />
        </FadeIn>
        <FadeIn delay={0.05}>
          <ul className="mt-8 flex flex-wrap gap-2">
            {profileData.aspirations.map((area) => (
              <li
                key={area}
                className="rule-all bg-surface px-4 py-2 text-caption text-ink-secondary"
              >
                {area}
              </li>
            ))}
          </ul>
        </FadeIn>
      </section>

      <FadeIn>
        <footer className="mt-16 flex flex-col gap-4 border-t border-rule py-8 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="text-small text-ink-muted">
            The same person, off the record:{" "}
            <Link
              href={profileData.widerLayer.href}
              className="link-dotted text-ink"
            >
              {profileData.widerLayer.label}
            </Link>
            .
          </p>
          <a
            href={mail.href}
            className="link-dotted text-small text-ink-secondary"
          >
            {mail.value}
          </a>
        </footer>
      </FadeIn>
    </div>
  );
}
