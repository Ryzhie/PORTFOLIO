import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import DitherVeil from "@/components/bits/DitherVeil";
import { FadeIn } from "@/components/FadeIn";
import { metadataFor, siteConfig } from "@/content/site";
import { profileData } from "@/content/profile";
import { projects } from "@/content/projects";

const TREES = [
  { label: "Courses", value: "4 A-Levels" },
  { label: "Cube PB", value: "15.876s" },
  { label: "GCSEs", value: "10 grades" },
  { label: "Languages", value: "3 spoken" },
];

const NOW = [
  {
    key: "Studying",
    body: "Edexcel Maths and Further Maths, AQA Physics, OCR Computer Science. Year 12.",
    href: "/profile",
    link: "See the record",
  },
  {
    key: "Building",
    body: "A Linux install I keep breaking on purpose, an Arduino bench that mostly works, and this archive.",
    href: "/projects",
    link: "Field notes",
  },
  {
    key: "Chasing",
    body: "Mechatronics and embedded systems — the seam where maths, physics and code meet a physical object.",
    href: "/about",
    link: "Why these",
  },
];

export const metadata = metadataFor("/");

export default function HomePage() {
  const featured = projects.filter((p) => !p.pendingDisclosure).slice(0, 3);

  return (
    <div>
      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-b border-rule">
        <div className="absolute inset-0 -z-10">
          <DitherVeil
            src="/hero-field.png"
            pattern="floyd"
            pixelSize={2}
            inkColor="#07070A"
            paperColor="#8A7CD8"
            contrast={1.25}
            brightness={0.04}
            revealRadius={170}
            softness={0.88}
            linger={1.0}
            rimColor="#4BA3C3"
            rim={0}
            clickBurst
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--bg-canvas)_6%,rgba(7,7,10,0.86)_38%,rgba(7,7,10,0.18)_68%,transparent_88%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-[linear-gradient(to_top,var(--bg-canvas),transparent)]"
        />

        <div className="mx-auto flex min-h-[86svh] max-w-[1180px] flex-col justify-end px-6 pb-14 pt-28 md:px-10 md:pb-20">
          <FadeIn>
            <p className="mb-6 flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-ink-muted">
              <span className="h-px w-8 bg-ink-muted/60" />
              Living archive · opening entry
            </p>
          </FadeIn>

          <FadeIn delay={0.06}>
            <h1 className="display text-[clamp(4.5rem,15vw,12rem)] text-ink">
              RYZHE
            </h1>
          </FadeIn>

          <FadeIn delay={0.12}>
            <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-ink-secondary sm:text-base">
              <span className="text-ink">Rishi Patel</span> — Year 12 in Harrow,
              London. I study maths and physics, wire things that probably
              shouldn&rsquo;t work, and write down what I find.
            </p>
          </FadeIn>

          <FadeIn delay={0.18}>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link
                href="/projects"
                className="group inline-flex items-center gap-2 border-b border-ink pb-1 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Field notes
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/profile"
                className="border-b border-rule pb-1 text-sm text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                The record
              </Link>
              <a
                href={`mailto:${siteConfig.links[0].value}`}
                className="border-b border-rule pb-1 text-sm text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                Write to me
              </a>
            </div>
          </FadeIn>
        </div>

        <p className="pointer-events-none absolute bottom-6 right-6 hidden max-w-[22ch] text-right font-mono text-[10px] leading-relaxed text-ink-muted/70 md:block">
          Fig. 01 — interference field. Move the cursor across it.
        </p>
      </section>

      {/* ── NUMBERS STRIP ────────────────────────────────── */}
      <section className="border-b border-rule">
        <dl className="mx-auto grid max-w-[1180px] grid-cols-2 divide-rule px-6 md:grid-cols-4 md:divide-x md:px-10">
          {TREES.map((t, i) => (
            <div
              key={t.label}
              className={`py-6 ${i < 2 ? "border-b border-rule md:border-b-0" : ""} ${i % 2 === 0 ? "pr-4" : "pl-4 md:pl-6"} ${i >= 2 ? "md:pl-6" : ""}`}
            >
              <dt className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
                {t.label}
              </dt>
              <dd className="mt-1.5 text-2xl text-ink">{t.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── NOW ──────────────────────────────────────────── */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-20">
          <FadeIn>
            <h2 className="display max-w-[24ch] text-3xl text-ink sm:text-4xl">
              Three things, at the moment.
            </h2>
          </FadeIn>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {NOW.map((n, i) => (
              <FadeIn key={n.key} delay={0.05 * i}>
                <div className="flex h-full flex-col border-t border-rule pt-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-accent">
                    {n.key}
                  </p>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-secondary">
                    {n.body}
                  </p>
                  <Link
                    href={n.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-[13px] text-ink-muted transition-colors hover:text-ink"
                  >
                    {n.link}
                    <ArrowUpRight size={12} />
                  </Link>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── FIELD NOTES ──────────────────────────────────── */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-20">
          <FadeIn>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-3xl text-ink sm:text-4xl">
                Field notes
              </h2>
              <Link
                href="/projects"
                className="text-[13px] text-ink-muted transition-colors hover:text-ink"
              >
                All {projects.length} entries
              </Link>
            </div>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-ink-muted">
              Everything here is something I actually did, labelled with how far
              it got. Experiments count. Claims need evidence.
            </p>
          </FadeIn>

          <ul className="mt-10 divide-y divide-rule border-t border-rule">
            {featured.map((p, i) => (
              <FadeIn key={p.slug} delay={0.04 * i}>
                <li>
                  <Link
                    href={`/projects/${p.slug}`}
                    className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-5 py-5 transition-colors"
                  >
                    <span className="font-mono text-[11px] text-ink-muted">
                      {p.index}
                    </span>
                    <span>
                      <span className="block text-lg text-ink transition-colors group-hover:text-accent">
                        {p.title}
                      </span>
                      <span className="mt-1 block max-w-[62ch] text-sm leading-relaxed text-ink-muted">
                        {p.summary}
                      </span>
                    </span>
                    <span className="text-right font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      {p.status}
                    </span>
                  </Link>
                </li>
              </FadeIn>
            ))}
          </ul>
        </div>
      </section>

      {/* ── DISPATCH ─────────────────────────────────────── */}
      <section>
        <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-24">
          <FadeIn>
            <h2 className="display max-w-[30ch] text-3xl text-ink sm:text-4xl">
              If you build things too, I&rsquo;d like to hear about it.
            </h2>
            <div className="mt-10 flex flex-col gap-px border-t border-rule sm:flex-row sm:items-stretch">
              {siteConfig.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  className="group flex flex-1 items-center justify-between gap-3 border-b border-rule py-4 pr-4 text-sm transition-colors hover:text-accent sm:border-b-0 sm:border-r sm:px-4 sm:first:pl-0 sm:last:border-r-0"
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                >
                  <span className="text-ink-secondary transition-colors group-hover:text-accent">
                    {l.label}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="text-ink-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </a>
              ))}
            </div>
            <p className="mt-8 max-w-[52ch] text-sm leading-relaxed text-ink-muted">
              {profileData.aspirations.length} directions under consideration;
              degree apprenticeships are one of them. Always glad to compare
              notes with people who are better at something than I am.
            </p>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
