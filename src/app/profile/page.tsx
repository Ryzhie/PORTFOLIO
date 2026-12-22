import type { Metadata } from "next";
import Link from "next/link";
import { profileData } from "@/content/profile";
import { siteConfig } from "@/content/site";
import { CertificateShelf } from "./_components/CertificateShelf";
import { SkillCards } from "./_components/SkillCards";
import { ToolGlass } from "./_components/ToolGlass";

export const metadata: Metadata = {
  title: "Profile",
  description:
    "The record of Rishi Patel: A levels and GCSE grades, work experience, certificates and skills, each stated at the level it is actually at.",
};

const { education, experience, certificates, direction, widerLayer } = profileData;
const mail = siteConfig.links[0];

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-[920px] px-6 py-12 md:px-10 md:py-20">
      <header className="max-w-[62ch]">
        <h1 className="display text-[clamp(2.5rem,6.5vw,4rem)] text-ink">
          {profileData.name}
        </h1>
        <p className="mt-6 text-[16px] leading-[1.65] text-ink-secondary">
          {profileData.intro}
        </p>
      </header>

      <section aria-labelledby="education-heading" className="mt-16">
        <h2
          id="education-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          Education
        </h2>

        <div className="mt-6 grid border border-[var(--doc-rule)] bg-[var(--doc-paper)] text-[var(--doc-ink)] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="p-6 sm:p-8 md:border-r md:border-[var(--doc-rule)]">
            <h3 className="text-[19px] leading-tight text-[var(--doc-ink)]">
              {education.current.institution}
            </h3>
            <p className="mt-1 text-[13px] text-[var(--doc-muted)]">
              {profileData.location}. {education.current.stage}.
            </p>

            <table className="mt-7 w-full text-[14px]">
              <caption className="sr-only">
                A level subjects and exam boards
              </caption>
              <tbody>
                {education.current.subjects.map((subject) => (
                  <tr
                    key={subject.subject}
                    className="border-t border-[var(--doc-rule)]"
                  >
                    <td className="py-2 pr-4">{subject.subject}</td>
                    <td className="py-2 text-right text-[12.5px] text-[var(--doc-muted)]">
                      {subject.board}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[var(--doc-rule)] p-6 sm:p-8 md:border-t-0">
            <h3 className="text-[19px] leading-tight text-[var(--doc-ink)]">
              GCSEs
            </h3>
            <p className="mt-1 text-[13px] text-[var(--doc-muted)]">
              {education.gcse.note}
            </p>

            <ul className="mt-6 grid gap-x-8 sm:grid-cols-2">
              {education.gcse.results.map((result) => (
                <li
                  key={result.subject}
                  className="flex items-baseline justify-between gap-3 border-t border-[var(--doc-rule)] py-[7px] text-[14px]"
                >
                  <span>{result.subject}</span>
                  <span className="font-mono text-[15px] tabular-nums">
                    {result.grade}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="experience-heading" className="mt-16">
        <h2
          id="experience-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          Experience
        </h2>

        <div className="mt-5">
          {experience.map((entry) => (
            <article
              key={entry.organisation}
              className="border-t border-rule py-6 first:border-t-0 first:pt-1"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 className="text-[17px] text-ink">{entry.organisation}</h3>
                <p className="text-[12.5px] text-ink-muted">{entry.period}</p>
              </div>
              <p className="mt-1 text-[13.5px] text-ink-secondary">
                {entry.role}
              </p>
              <ul className="mt-3 max-w-[62ch] list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-secondary marker:text-ink-muted">
                {entry.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="certificates-heading" className="mt-16">
        <h2
          id="certificates-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          Certificates
        </h2>
        <p className="mt-3 max-w-[62ch] text-[13.5px] leading-relaxed text-ink-muted">
          {certificates.note}
        </p>
        <CertificateShelf />
      </section>

      <section aria-labelledby="skills-heading" className="mt-16">
        <h2
          id="skills-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          Skills
        </h2>
        <p className="mt-3 max-w-[62ch] text-[14.5px] leading-relaxed text-ink-secondary">
          {profileData.skills.note}
        </p>
        <SkillCards />

        <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6 border-t border-rule pt-7">
          <p className="max-w-[42ch] text-[13.5px] leading-relaxed text-ink-muted">
            {profileData.tools.note}
          </p>
          <div className="overflow-x-clip">
            <ToolGlass />
          </div>
        </div>
      </section>

      <section aria-labelledby="direction-heading" className="mt-16">
        <h2
          id="direction-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          {direction.heading}
        </h2>
        <p className="mt-3 max-w-[62ch] text-[14.5px] leading-relaxed text-ink-secondary">
          {direction.note}
        </p>
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
          {profileData.aspirations.map((area) => (
            <li
              key={area}
              className="border-t border-rule py-2.5 text-[14px] text-ink-secondary"
            >
              {area}
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-16 border-t border-rule pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="text-[14px] text-ink-secondary">
            The same person, off the record:{" "}
            <Link href={widerLayer.href} className="link-dotted text-ink">
              {widerLayer.label}
            </Link>
            .
          </p>
          <a href={mail.href} className="link-dotted text-[14px] text-ink">
            {mail.value}
          </a>
        </div>
      </footer>
    </div>
  );
}
