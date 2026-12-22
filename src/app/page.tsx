import Link from "next/link";
import DitherVeil from "@/components/bits/DitherVeil";
import { FadeIn } from "@/components/FadeIn";
import { siteConfig } from "@/content/site";
import { profileData } from "@/content/profile";
import { projects } from "@/content/projects";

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
    body: "Mechatronics and embedded systems, the seam where maths, physics and code meet a physical object.",
    href: "/about",
    link: "Why these",
  },
];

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
            contrast={1.25}
            brightness={0.04}
            revealRadius={170}
            softness={0.88}
            linger={1.0}
            rim={0}
            clickBurst
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 hero-shade"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 hero-foot"
        />

        <div className="mx-auto flex min-h-svh max-w-page flex-col justify-end px-4 pb-16 pt-32 md:px-8 md:pb-24">
          <FadeIn>
            <h1 className="display text-mega text-ink">RYZHE</h1>
          </FadeIn>

          <FadeIn delay={0.06}>
            <p className="mt-4 max-w-measure text-body text-ink-secondary">
              <span className="text-ink">Rishi Patel</span>: Year 12 in Harrow,
              London. I study maths and physics, wire things that probably
              shouldn&rsquo;t work, and write down what I find.
            </p>
          </FadeIn>

          <FadeIn delay={0.12}>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link
                href="/projects"
                className="border-b border-ink pb-1 text-small text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Field notes
              </Link>
              <Link
                href="/profile"
                className="border-b border-rule pb-1 text-small text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                The record
              </Link>
              <a
                href={`mailto:${siteConfig.links[0].value}`}
                className="border-b border-rule pb-1 text-small text-ink-secondary transition-colors hover:border-ink hover:text-ink"
              >
                Write to me
              </a>
            </div>
          </FadeIn>
        </div>

        <p className="pointer-events-none absolute bottom-4 right-4 hidden max-w-brief text-right text-caption text-ink-muted md:block">
          The interference field reacts to the cursor. Move across it.
        </p>
      </section>

      {/* ── IN ONE SENTENCE ──────────────────────────────── */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-24">
          <FadeIn>
            <p className="max-w-measure text-title text-ink">
              Four A-Levels in maths, further maths, physics and computer
              science, and a Rubik&rsquo;s Cube personal best of 15.876
              seconds.{" "}
              <span className="text-ink-secondary">
                The full record, GCSE grades included, is on the CV.
              </span>
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ── NOW ──────────────────────────────────────────── */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
          <FadeIn>
            <h2 className="display max-w-measure text-heading text-ink">
              Three things, at the moment.
            </h2>
          </FadeIn>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {NOW.map((n, i) => (
              <FadeIn key={n.key} delay={0.05 * i}>
                <div className="flex h-full flex-col border-t border-rule pt-4">
                  <p className="text-caption text-ink">{n.key}</p>
                  <p className="mt-4 flex-1 text-small text-ink-secondary">
                    {n.body}
                  </p>
                  <Link
                    href={n.href}
                    className="mt-4 text-small text-ink-muted transition-colors hover:text-ink"
                  >
                    {n.link}
                  </Link>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── FIELD NOTES ──────────────────────────────────── */}
      <section className="border-b border-rule">
        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-20">
          <FadeIn>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-heading text-ink">Field notes</h2>
              <Link
                href="/projects"
                className="text-small text-ink-muted transition-colors hover:text-ink"
              >
                All {projects.length} entries
              </Link>
            </div>
            <p className="mt-4 max-w-measure text-small text-ink-muted">
              Everything here is something I actually did, labelled with how far
              it got. Experiments count. Claims need evidence.
            </p>
          </FadeIn>

          <ul className="mt-8 divide-y divide-rule border-t border-rule">
            {featured.map((p, i) => (
              <FadeIn key={p.slug} delay={0.04 * i}>
                <li>
                  <Link
                    href={`/projects/${p.slug}`}
                    className="group flex items-baseline justify-between gap-8 py-4"
                  >
                    <span>
                      <span className="block text-title text-ink transition-colors group-hover:text-accent">
                        {p.title}
                      </span>
                      <span className="mt-2 block max-w-measure text-small text-ink-muted">
                        {p.summary}
                      </span>
                    </span>
                    <span className="shrink-0 text-caption text-ink-muted">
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
        <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-24">
          <FadeIn>
            <h2 className="display max-w-measure text-heading text-ink">
              If you build things too, I&rsquo;d like to hear about it.
            </h2>
            <div className="mt-8 flex flex-col border-t border-rule sm:flex-row sm:items-stretch">
              {siteConfig.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  className="flex flex-1 items-center border-b border-rule py-4 text-small text-ink-secondary transition-colors hover:text-accent sm:border-b-0 sm:border-r sm:px-4 sm:first:pl-0 sm:last:border-r-0 sm:last:pr-0"
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                >
                  {l.label}
                </a>
              ))}
            </div>
            <p className="mt-8 max-w-measure text-small text-ink-muted">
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
