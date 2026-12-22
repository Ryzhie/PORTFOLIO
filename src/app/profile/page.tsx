import { metadataFor } from "@/content/site";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { siteConfig } from "@/content/site";
import FlipCard from "@/components/FlipCard";
import AccordionGallery from "@/components/AccordionGallery";
import { ToolGlass } from "./_components/ToolGlass";

export const metadata = metadataFor("/profile");

const CERT_SLIPS = [
  {
    image: "/certificates/ukmt-intermediate-2025.svg",
    label: "UKMT Intermediate · 2025",
  },
  {
    image: "/certificates/ukmt-senior-2025.svg",
    label: "UKMT Senior · 2025",
  },
  {
    image: "/certificates/ukmt-senior-2026.svg",
    label: "UKMT Senior · 2026",
  },
  { image: "/certificates/bebras-2024.svg", label: "UK Bebras · 2024" },
  {
    image: "/certificates/participation.svg",
    label: "Participation certificates",
  },
];

const LEVEL_ACCENT: Record<string, string> = {
  Practised: "text-amber",
  Familiar: "text-teal",
  Exploring: "text-accent",
};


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
        <p className="mt-4 max-w-measure text-small text-ink-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}

export default function ProfilePage() {
  const mail = siteConfig.links[0];

  return (
    <div className="mx-auto max-w-rail px-8 py-16 ed3-rail md:px-16 md:py-16">
      {/* ── header ─────────────────────────────────────────── */}
      <header>
        <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
          The record · {profileData.location}
        </p>
        <h1 className="display mt-4 text-mega text-ink">
          {profileData.name}
        </h1>
        <p className="mt-4 max-w-measure text-small text-ink-secondary">
          {profileData.headline} The wider layer of the same person — the
          curiosity and the half-finished experiments — lives at{" "}
          <Link
            href={profileData.widerLayer.href}
            className="link-dotted text-ink"
          >
            {profileData.widerLayer.label}
          </Link>
          .
        </p>
      </header>

      {/* ── education ─────────────────────────────────── */}
      <section
        aria-labelledby="education-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <SectionHeading
          id="education-heading"
          title="Education"
        />
        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-0">
          <div className="md:pr-8">
            <p className="font-mono text-caption uppercase tracking-wide text-accent">
              {profileData.education.current.stage}
            </p>
            <h3 className="mt-2 text-title text-ink">
              {profileData.education.current.institution}
            </h3>
            <ul className="mt-8 space-y-4">
              {profileData.education.current.subjects.map((s) => (
                <li key={s.subject} className="flex items-baseline gap-4">
                  <span className="w-16 shrink-0 font-mono text-caption uppercase tracking-wide text-ink-muted">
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
            <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
              GCSE
            </p>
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
      </section>

      {/* ── experience ────────────────────────────────── */}
      <section
        aria-labelledby="experience-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <SectionHeading
          id="experience-heading"
          title="Experience"
        />
        <div className="mt-8">
          {profileData.experience.map((exp) => (
            <article key={exp.organisation} className="border-b border-rule py-8 first:pt-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <h3 className="text-title text-ink">{exp.organisation}</h3>
                <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
                  {exp.period}
                </p>
              </div>
              <p className="mt-1 font-mono text-caption text-data">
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
                      className="mt-2 h-1 w-1 shrink-0 rounded-card bg-accent"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* ── certificates ──────────────────────────────── */}
      <section
        aria-labelledby="certificates-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <SectionHeading
          id="certificates-heading"
          title="Certificates"
          note={profileData.certificates.note}
        />
        <AccordionGallery
          items={CERT_SLIPS}
          defaultIndex={0}
          trigger="click"
          height={330}
          gap={8}
          radius={6}
          tilt={0}
          parallax={0}
          grayscale={false}
          accentColor="var(--color-signal)"
          overlayColor="var(--bg-canvas)"
          textColor="var(--text-ink)"
        />
      </section>

      {/* ── skills ────────────────────────────────────── */}
      <section
        aria-labelledby="skills-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <SectionHeading
          id="skills-heading"
          title="Skills"
          note={profileData.skills.note}
        />
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {profileData.skills.groups.map((g) => (
            <div key={g.level} className="border-t border-rule pt-4">
              <h3 className="font-mono text-caption uppercase tracking-wide text-ink">
                {g.level}
              </h3>
              <div className="mt-4 flex flex-col items-start gap-4">
                {g.items.map((s) => (
                  <FlipCard
                    key={s.name}
                    width={224}
                    height={148}
                    radius={8}
                    tilt={false}
                    glare={false}
                    shadow={false}
                    hoverScale={1.02}
                    background="var(--bg-surface)"
                    color="var(--text-ink)"
                    ariaLabel={`${s.name} — turn for level and evidence`}
                    front={
                      <div className="flex h-full w-full flex-col justify-between p-4">
                        <span className="font-mono text-caption uppercase tracking-wide text-ink-muted">
                          Skill
                        </span>
                        <span className="text-small text-ink">
                          {s.name}
                        </span>
                        <span className="font-mono text-caption text-ink-muted">
                          turn → level &amp; evidence
                        </span>
                      </div>
                    }
                    back={
                      <div className="flex h-full w-full flex-col justify-between p-4">
                        <span
                          className={["font-mono text-caption uppercase tracking-wide", LEVEL_ACCENT[g.level]].join(" ")}
                        >
                          {g.level}
                        </span>
                        <p className="text-caption text-ink-secondary">
                          {s.evidence}
                        </p>
                      </div>
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-16 border-t border-rule pt-8">
          <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
            The bench, as glyphs
          </p>
          <div className="mt-8 overflow-x-clip">
            <ToolGlass />
          </div>
        </div>
      </section>

      {/* ── direction ─────────────────────────────────── */}
      <section
        aria-labelledby="direction-heading"
        className="mt-16 border-t border-rule pt-8"
      >
        <SectionHeading
          id="direction-heading"
          title="Direction"
          note={profileData.direction.note}
        />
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
      </section>

      {/* ── closing ────────────────────────────────────────── */}
      <footer className="mt-16 flex flex-col gap-4 border-t border-rule py-8 sm:flex-row sm:items-baseline sm:justify-between">
        <p className="font-mono text-caption uppercase tracking-wide text-ink-muted">
          End of record · RYZHE
        </p>
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 text-small">
          <Link
            href={profileData.widerLayer.href}
            className="text-ink-muted transition-colors hover:text-ink"
          >
            {profileData.widerLayer.label} — {profileData.widerLayer.note}
          </Link>
          <a
            href={mail.href}
            className="group inline-flex items-center gap-2 text-ink-secondary transition-colors hover:text-accent"
          >
            {mail.label}
          </a>
        </div>
      </footer>
    </div>
  );
}
