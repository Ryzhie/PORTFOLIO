import type { Metadata } from "next";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { AccordionRow } from "@/components/bits/AccordionRow";
import { SpotlightCard } from "@/components/bits/SpotlightCard";
import { ThermalSlip } from "@/components/bits/ThermalSlip";

export const metadata: Metadata = {
  title: "Rishi Patel — Profile",
  description:
    "Formal professional profile of Rishi Patel: education, experience, skills, and career aspirations.",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-14">
      <header className="space-y-4 rule-b pb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Professional Profile · {profileData.location}
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-5xl text-ink">{profileData.name}</h1>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted border border-rule px-2.5 py-1">
            CV PDF: [Add when ready]
          </span>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
          {profileData.headline}{" "}
          <span className="text-ink-muted">
            (Formal layer of{" "}
            <Link href="/about" className="link-dotted text-ink">
              {profileData.identityLink}
            </Link>
            .)
          </span>
        </p>
      </header>

      {/* Education — Perforated Tickets */}
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-ink">Education</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="ticket-card p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-dashed border-rule-strong pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                  {profileData.education.current.stage}
                </p>
                <h3 className="mt-1 font-serif text-2xl text-ink">
                  {profileData.education.current.institution}
                </h3>
              </div>
              <span className="font-mono text-[10px] text-ink-muted border border-rule px-1.5 py-0.5">
                YR 12
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-ink-secondary">
              {profileData.education.current.subjects.map((sub) => (
                <li key={sub} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  {sub}
                </li>
              ))}
            </ul>
          </div>

          <div className="ticket-card p-6 space-y-4">
            <div className="border-b border-dashed border-rule-strong pb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                GCSE Results Record
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {profileData.education.gcseNote}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {profileData.education.gcses.map((g) => (
                <div key={g.subject} className="flex items-baseline justify-between gap-1 text-ink-secondary">
                  <span className="truncate">{g.subject}</span>
                  <span className="font-mono text-ink">{g.grade}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="space-y-4 rule-t pt-10">
        <h2 className="text-lg font-semibold text-ink">Experience</h2>
        <div className="rule-t rule-b">
          {profileData.experience.map((exp, idx) => (
            <AccordionRow
              key={exp.organisation}
              title={exp.organisation}
              subtitle={exp.role}
              meta={exp.period}
              defaultOpen={idx < 2}
            >
              <ul className="space-y-1.5">
                {exp.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 rounded-full bg-accent shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </AccordionRow>
          ))}
        </div>
      </section>

      {/* Skills */}
      <section className="space-y-4 rule-t pt-10">
        <div>
          <h2 className="text-lg font-semibold text-ink">Skills &amp; Exposure</h2>
          <p className="text-xs text-ink-muted mt-1">
            Grouped honestly to separate regular hands-on use from active curiosity.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {profileData.skillGroups.map((group) => (
            <SpotlightCard key={group.level} className="rule-all bg-surface p-5 space-y-3">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                {group.level}
              </h3>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {group.description}
              </p>
              <ul className="space-y-1.5 pt-2 rule-t text-xs text-ink-secondary">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Aspirations */}
      <section className="space-y-4 rule-t pt-10">
        <h2 className="text-lg font-semibold text-ink">Career Interests &amp; Pathways</h2>
        <div className="flex flex-wrap gap-2">
          {profileData.aspirations.map((area) => (
            <span key={area} className="rule-all bg-surface px-3 py-1.5 text-xs text-ink-secondary">
              {area}
            </span>
          ))}
        </div>
      </section>

      <section className="rule-t pt-10">
        <ThermalSlip />
      </section>
    </div>
  );
}
