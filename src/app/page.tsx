import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { projects } from "@/content/projects";
import { writingEntries } from "@/content/writing";
import { profileData } from "@/content/profile";
import { siteConfig } from "@/content/site";
import { StatusBadge } from "@/components/StatusBadge";
import { ScrollRuler, type RulerSection } from "@/components/bits/ScrollRuler";
import { ScrambleText } from "@/components/bits/ScrambleText";
import { SpotlightCard } from "@/components/bits/SpotlightCard";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";
import { SpecimenBoard } from "@/components/bits/SpecimenBoard";
import { AccordionRow } from "@/components/bits/AccordionRow";
import { CubeTimer } from "@/components/bits/CubeTimer";
import { ThermalSlip } from "@/components/bits/ThermalSlip";
import { HomeWritingTabs } from "@/components/HomeWritingTabs";
import { FadeIn } from "@/components/FadeIn";
import { SourcePeel } from "@/components/bits/SourcePeel";

const RULER_SECTIONS: RulerSection[] = [
  { id: "hero", label: "Intro" },
  { id: "numbers", label: "Benchmarks" },
  { id: "projects", label: "Projects" },
  { id: "writing", label: "Writing" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Dispatch" },
];

export default function HomePage() {
  return (
    <div className="relative">
      <SourcePeel />
      {/* Left-edge scroll-spy ruler inspired by matthewtrent.me */}
      <ScrollRuler sections={RULER_SECTIONS} />

      {/* HERO + SPECIMEN BOARD */}
      <section id="hero" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 pt-10 pb-12 md:px-10 md:pt-14">
          <FadeIn>
            {/* Dithered square monogram portrait slot */}
            <div className="mb-6 flex items-center gap-4">
              <div className="relative flex h-20 w-20 items-center justify-center border border-rule-strong bg-surface overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 dither-grid text-ink-muted/35"
                />
                <span className="relative z-10 font-serif text-4xl text-ink tracking-tight">
                  R<span className="text-accent">.</span>
                </span>
                <span className="absolute bottom-1 right-1 font-mono text-[8px] uppercase tracking-widest text-ink-muted">
                  00
                </span>
              </div>
              <div className="space-y-1">
                <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  Living Archive · Year 12
                </p>
                <p className="font-mono text-[11px] text-ink-muted">
                  Press <kbd className="kbd-cap">t</kbd> to switch Dark / Paper
                  mode · <kbd className="kbd-cap">p</kbd> Projects ·{" "}
                  <kbd className="kbd-cap">r</kbd> Profile
                </p>
              </div>
            </div>

            {/* Single-line crisp editorial H1 */}
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              <ScrambleText text="RYZHE" animateOnMount />{" "}
              <span className="font-normal text-ink-muted">
                (/rise/) / {siteConfig.owner} /{" "}
                <Link href="/profile" className="link-dotted text-ink-secondary">
                  UK
                </Link>
              </span>
            </h1>

            <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
              Personal digital identity—not a company or agency. Exploring how
              computer science, engineering, physics, mathematics, and philosophy
              connect, documented honestly as I learn and build.
            </p>

            {/* Two-column TL;DR index inspired by matthewtrent.me */}
            <ul className="mt-6 grid gap-x-8 gap-y-2.5 sm:grid-cols-2 text-xs sm:text-[13px] text-ink-secondary">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Edexcel Maths, Further Maths, Physics &amp; CS (A-Levels)
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Exploring{" "}
                  <Link href="/profile" className="link-dotted text-ink">
                    degree apprenticeships ↗
                  </Link>{" "}
                  &amp; mechatronics
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Rubik’s Cube PB:{" "}
                  <span className="font-mono text-ink">15.876s</span> (sub-30s
                  3×3)
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Tinkering with Linux/Arch, Python, Arduino, Pi &amp; local AI
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Experience at{" "}
                  <a href="#experience" className="link-dotted text-ink">
                    TransMach &amp; HaveIt Innovations ↗
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-ink shrink-0" />
                <span>
                  Side curiosities: self-taught guitar, sketching &amp; reading
                </span>
              </li>
            </ul>

            {/* Tactile Draggable & Zoomable Specimen Board */}
            <div className="mt-10">
              <SpecimenBoard />
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="hatch-band" aria-hidden="true" />

      {/* BENCHMARKS & MINI CUBE TIMER */}
      <section id="numbers" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Snapshot &amp; Benchmarks
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Verified Facts Only
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { val: "15.876s", label: "3×3 Cube Personal Best" },
                { val: "<30s", label: "Typical 3×3 Solve" },
                { val: "4", label: "Current A-Levels (Yr 12)" },
                { val: "9", label: "GCSEs (pending check)" },
              ].map((stat) => (
                <SpotlightCard
                  key={stat.label}
                  className="rule-all bg-surface p-4"
                >
                  <p className="font-mono text-2xl font-medium tracking-tight text-ink tabular-nums">
                    {stat.val}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">{stat.label}</p>
                </SpotlightCard>
              ))}
            </div>

            <div className="mt-4">
              <CubeTimer />
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="ed3-hr" />

      {/* PROJECTS — CROSSHAIR FRAMES */}
      <section id="projects" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-8 flex items-baseline justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-ink">
                  Projects Archive
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Descriptions withheld until owner confirms public disclosure.
                </p>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-accent"
              >
                <span>Filter all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-8">
              {projects.map((project) => (
                <div key={project.slug} className="grid gap-4 md:grid-cols-12">
                  {/* Chronological Year Rail */}
                  <div className="md:col-span-2 flex md:flex-col items-baseline gap-2 md:pt-1">
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      {project.year}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted/70">
                      #{project.index}
                    </span>
                  </div>

                  <div className="md:col-span-10">
                    <CrosshairFrame label={project.pendingDisclosure ? "Pending Disclosure" : project.category}>
                      <SpotlightCard className="bg-surface p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/projects/${project.slug}`}
                              className="group inline-flex items-center gap-2"
                            >
                              <h3 className="font-serif text-3xl text-ink group-hover:text-accent transition-colors">
                                <ScrambleText text={project.title} />
                              </h3>
                              <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-accent" />
                            </Link>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                              {project.category}
                            </p>
                          </div>
                          <StatusBadge status={project.status} />
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
                          {project.summary}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 rule-t">
                          <div className="flex flex-wrap gap-1.5">
                            {project.tags.map((tag) => (
                              <span
                                key={tag}
                                className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted rule-all px-2 py-0.5"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <Link
                            href={`/projects/${project.slug}`}
                            className="link-dotted text-xs text-ink-secondary"
                          >
                            Open template ↗
                          </Link>
                        </div>
                      </SpotlightCard>
                    </CrosshairFrame>
                  </div>
                </div>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="ed3-hr" />

      {/* WRITING — INLINE TABS + DOTTED LEADERS */}
      <section id="writing" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Writing &amp; Notes
              </h2>
              <Link
                href="/writing"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-accent"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <HomeWritingTabs items={writingEntries} />
          </FadeIn>
        </div>
      </section>

      <div className="hatch-band" aria-hidden="true" />

      {/* EXPERIENCE — EXPANDABLE LEFT-RAIL ACCORDION */}
      <section id="experience" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Experience
              </h2>
              <Link
                href="/profile"
                className="link-dotted text-xs text-ink-muted"
              >
                Full Rishi Patel CV ↗
              </Link>
            </div>

            <div className="rule-t rule-b">
              {profileData.experience.map((exp, idx) => (
                <AccordionRow
                  key={exp.organisation}
                  title={exp.organisation}
                  subtitle={exp.role}
                  meta={exp.period}
                  defaultOpen={idx === 0}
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
          </FadeIn>
        </div>
      </section>

      <div className="ed3-hr" />

      {/* EDUCATION — PERFORATED ADMISSION-TICKET CARDS */}
      <section id="education" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Education
              </h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Verify GCSEs before publishing
              </span>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {/* Ticket 1: A-Levels */}
              <div className="ticket-card p-6 space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-rule-strong pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                      Current · Sixth Form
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
                <p className="pt-2 font-mono text-[10px] tracking-[0.3em] text-ink-muted/60">
                  |||| ||| || |||| | |||
                </p>
              </div>

              {/* Ticket 2: GCSEs */}
              <div className="ticket-card p-6 space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-rule-strong pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                      Preliminary Record
                    </p>
                    <h3 className="mt-1 font-serif text-2xl text-ink">
                      GCSE Qualifications
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-accent border border-accent/40 px-1.5 py-0.5">
                    9 SUBJ
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {profileData.education.gcses.map((g) => (
                    <div
                      key={g.subject}
                      className="flex items-baseline justify-between gap-1 text-ink-secondary"
                    >
                      <span className="truncate">{g.subject}</span>
                      <span className="font-mono text-ink">{g.grade}</span>
                    </div>
                  ))}
                </div>
                <p className="pt-1 font-mono text-[10px] tracking-[0.3em] text-ink-muted/60">
                  ||| | |||| || ||| ||||
                </p>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <div className="ed3-hr" />

      {/* SKILLS & EXPOSURE — HONEST TIERS */}
      <section id="skills" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10">
          <FadeIn>
            <div className="mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Skills &amp; Exploration
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Clear separation between hands-on practice and active curiosity.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {profileData.skillGroups.map((group) => (
                <SpotlightCard
                  key={group.level}
                  className="rule-all bg-surface p-5 space-y-3"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                    {group.level}
                  </p>
                  <p className="text-[11px] leading-relaxed text-ink-muted">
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
          </FadeIn>
        </div>
      </section>

      <div className="hatch-band" aria-hidden="true" />

      {/* DISPATCH / PRINTED SLIP CONTACT */}
      <section id="contact" className="scroll-mt-24">
        <div className="mx-auto max-w-[820px] ed3-rail px-6 py-14 md:px-10">
          <FadeIn>
            <div className="mb-8 text-center space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                Dispatch
              </p>
              <h2 className="font-serif text-4xl text-ink">
                Get in touch (or grab a link)
              </h2>
              <p className="text-xs text-ink-muted">
                Click any row to copy. All placeholders stay editable in{" "}
                <code className="font-mono text-ink-secondary">src/content/site.ts</code>.
              </p>
            </div>

            <ThermalSlip />
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
