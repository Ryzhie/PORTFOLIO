import type { Metadata } from "next";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { AccordionRow } from "@/components/bits/AccordionRow";
import { SpotlightCard } from "@/components/bits/SpotlightCard";
import { ThermalSlip } from "@/components/bits/ThermalSlip";

export const metadata: Metadata = {
  title: "Rishi Patel — CV",
  description:
    "Formal record of Rishi Patel: education, experience, skills, and career aspirations.",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-rail space-y-16 px-4 py-16 md:px-8 ed3-rail">
      <header className="space-y-4 border-b border-rule pb-8">
        <h1 className="display text-display text-ink">{profileData.name}</h1>
        <p className="max-w-measure text-small text-ink-secondary">
          {profileData.headline}{" "}
          <span className="text-ink-muted">
            (Formal layer of{" "}
            <Link href="/about" className="link-dotted text-ink">
              {profileData.identityLink}
            </Link>
            .)
          </span>
        </p>
        <p className="text-caption text-ink-muted">{profileData.location}</p>
      </header>

      {/* Education — perforated record cards */}
      <section className="space-y-4">
        <h2 className="text-heading text-ink">Education</h2>
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="ticket-card space-y-4 p-8">
            <div className="space-y-2 border-b border-dashed border-rule-strong pb-4">
              <p className="text-caption text-ink-muted">
                {profileData.education.current.stage}
              </p>
              <h3 className="text-title text-ink">
                {profileData.education.current.institution}
              </h3>
            </div>
            <ul className="space-y-2 text-small text-ink-secondary">
              {profileData.education.current.subjects.map((sub) => (
                <li key={sub}>{sub}</li>
              ))}
            </ul>
          </div>

          <div className="ticket-card space-y-4 p-8">
            <div className="space-y-2 border-b border-dashed border-rule-strong pb-4">
              <p className="text-caption text-ink-muted">
                GCSE results record
              </p>
              <p className="text-small text-ink-muted">
                {profileData.education.gcseNote}
              </p>
            </div>
            <div className="grid gap-x-4 gap-y-2 text-small sm:grid-cols-2">
              {profileData.education.gcses.map((g) => (
                <div
                  key={g.subject}
                  className="flex items-baseline justify-between gap-2 text-ink-secondary"
                >
                  <span>{g.subject}</span>
                  <span className="font-mono text-ink">{g.grade}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="space-y-4">
        <h2 className="text-heading text-ink">Experience</h2>
        <div className="border-t border-b border-rule">
          {profileData.experience.map((exp, idx) => (
            <AccordionRow
              key={exp.organisation}
              title={exp.organisation}
              subtitle={exp.role}
              meta={exp.period}
              defaultOpen={idx < 2}
            >
              <ul className="list-disc space-y-2 pl-4">
                {exp.points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </AccordionRow>
          ))}
        </div>
      </section>

      {/* Skills */}
      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-heading text-ink">Skills &amp; Exposure</h2>
          <p className="max-w-measure text-small text-ink-muted">
            Grouped honestly to separate regular hands-on use from active
            curiosity.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {profileData.skillGroups.map((group) => (
            <SpotlightCard
              key={group.level}
              className="rule-all bg-surface space-y-4 p-4"
            >
              <h3 className="text-small font-medium text-ink">{group.level}</h3>
              <p className="text-small text-ink-muted">{group.description}</p>
              <ul className="space-y-2 border-t border-rule pt-4 text-small text-ink-secondary">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Aspirations */}
      <section className="space-y-4">
        <h2 className="text-heading text-ink">
          Career Interests &amp; Pathways
        </h2>
        <ul className="flex flex-wrap gap-2">
          {profileData.aspirations.map((area) => (
            <li
              key={area}
              className="rule-all bg-surface px-4 py-2 text-small text-ink-secondary"
            >
              {area}
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-rule pt-8">
        <ThermalSlip />
      </section>
    </div>
  );
}
