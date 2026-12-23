import { metadataFor, siteConfig } from "@/content/site";
import Link from "next/link";
import { aboutPage } from "@/content/about";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";
import { ContactDock } from "@/components/about/ContactDock";
import { ProfileCard } from "@/components/about/ProfileCard";
import { MeshField } from "@/components/shell/MeshField";
import { emphasize } from "@/lib/emphasis";

export const metadata = metadataFor("/about");

const mail = siteConfig.links[0];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="page-section mt-16 grid gap-8 pt-16 md:grid-cols-12"
    >
      <div className="md:col-span-4">
        <h2 id={id} className="display sw-arrive text-title text-ink sm:text-heading">
          {title}
        </h2>
      </div>
      <div className="md:col-span-8">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div data-page="about" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="about" />
      {/* ── header ─────────────────────────────────────────── */}
      <header className="grid gap-8 md:grid-cols-12 md:items-end md:gap-16">
        <div className="md:col-span-7">
          <h1 className="display text-mega page-ink">RYZHE</h1>
          <p className="mt-2 text-small text-ink-muted">
            {aboutPage.pronunciation}
          </p>
          <p className="prose-archive mt-8 text-body text-ink-secondary">
            {emphasize(aboutPage.identity.lede)}
          </p>
          <p className="prose-archive mt-4 max-w-measure text-small text-ink-muted">
            {aboutPage.identity.note}
          </p>
          <div className="page-rule mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t pt-4">
            {aboutPage.identity.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="link-dotted page-link tap text-small text-ink-secondary hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        {/* The plate breaks the grid to the right trim on a wide page: the
            portrait is mounted to the paper's edge, not held inside the
            column, and everything else on the page stays inside it. */}
        <div className="md:col-span-5 md:-mr-8 md:pb-2">
          <ProfileCard
            src="/portrait/recolour-800.webp"
            srcSet="/portrait/recolour-800.webp 800w, /portrait/recolour-1600.webp 1600w"
            alt="Illustrated portrait of Rishi Patel, shaded in halftone with a rim light traced along the silhouette."
          />
        </div>
      </header>

      {/* ── the story ──────────────────────────────────────── */}
      <Section id="story-heading" title={aboutPage.story.title}>
        <div className="prose-archive space-y-4 text-body text-ink-secondary">
          {aboutPage.story.paragraphs.map((paragraph) => (
            <p key={paragraph}>{emphasize(paragraph)}</p>
          ))}
        </div>
      </Section>

      {/* ── how I work ─────────────────────────────────────── */}
      <Section id="method-heading" title={aboutPage.method.title}>
        {/* The method ledger sits on the page's own stock — the one surface
            on this page that takes the hue in the paper rather than in a
            rule. */}
        <div className="page-plate grid gap-8 px-4 py-8 sm:grid-cols-2 md:px-8">
          {aboutPage.method.items.map((item) => (
            <div key={item.title} className="border-t border-rule pt-4">
              <h3 className="display text-title text-ink">{item.title}</h3>
              <p className="mt-2 max-w-brief text-small text-ink-muted">
                {emphasize(item.example)}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── direction ──────────────────────────────────────── */}
      <Section id="direction-heading" title={aboutPage.direction.title}>
        <div className="prose-archive space-y-4 text-body text-ink-secondary">
          {aboutPage.direction.paragraphs.map((paragraph) => (
            <p key={paragraph}>{emphasize(paragraph)}</p>
          ))}
        </div>
        <div className="page-rule mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t pt-4">
          {aboutPage.direction.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="link-dotted page-link tap text-small text-ink-secondary hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </Section>

      {/* ── exchange ───────────────────────────────────────── */}
      <section
        aria-labelledby="exchange-heading"
        className="page-section mt-16 pt-16"
      >
        <h2
          id="exchange-heading"
          className="display text-heading text-ink md:max-w-rail md:text-display"
        >
          {aboutPage.exchange.line}
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-12">
          <div className="prose-archive space-y-4 text-body text-ink-secondary md:col-span-8 md:col-start-5">
            {aboutPage.exchange.paragraphs.map((paragraph) => (
              <p key={paragraph}>{emphasize(paragraph)}</p>
            ))}
            <p>
              <a
                href={mail.href}
                className="link-dotted page-link page-ink-hover tap text-ink"
              >
                {mail.value}
              </a>
            </p>
            <div className="page-rule flex flex-wrap gap-x-8 gap-y-2 border-t pt-4">
              <Link
                href={aboutPage.exchange.link.href}
                className="link-dotted page-link tap text-small text-ink-secondary hover:text-ink"
              >
                {aboutPage.exchange.link.label}
              </Link>
            </div>
          </div>
        </div>
        <ContactDock />
      </section>

      <footer className="page-rule mt-16 border-t pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-small text-ink-muted">A living snapshot.</p>
            <Revised iso={routeRevised("/about")} />
          </div>
          <Link
            href="/journey"
            className="tap link-dotted page-link text-small text-ink-secondary"
          >
            The formal record — Rishi Patel
          </Link>
        </div>
      </footer>
    </div>
  );
}
