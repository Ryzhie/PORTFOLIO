import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProjectBySlug, projects } from "@/content/projects";
import { projectMetadata } from "@/content/site";
import { StatusBadge } from "@/components/StatusBadge";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  return project ? projectMetadata(project) : {};
}

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-10">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted hover:text-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to archive
      </Link>

      <CrosshairFrame label={project.pendingDisclosure ? "Pending Disclosure" : project.category}>
        <header className="bg-surface p-7 space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-xs text-ink-muted">
              #{project.index}
            </span>
            <StatusBadge status={project.status} />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
              {project.category} · {project.year}
            </span>
          </div>

          <h1 className="font-serif text-5xl text-ink">{project.title}</h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-secondary">
            {project.summary}
          </p>
        </header>
      </CrosshairFrame>

      <div className="space-y-8 text-sm leading-relaxed text-ink-secondary">
        {project.overview && (
          <section className="space-y-2">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Overview
            </h2>
            <p className="max-w-2xl">{project.overview}</p>
          </section>
        )}

        {project.motivation && (
          <section className="space-y-2 rule-t pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Question &amp; Motivation
            </h2>
            <p className="max-w-2xl text-ink-muted italic">{project.motivation}</p>
          </section>
        )}

        {project.decisions && (
          <section className="space-y-2 rule-t pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Design &amp; Technical Decisions
            </h2>
            <ul className="space-y-1.5 text-ink-muted italic">
              {project.decisions.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.challenges && (
          <section className="space-y-2 rule-t pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Challenges &amp; Limitations
            </h2>
            <ul className="space-y-1.5 text-ink-muted italic">
              {project.challenges.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.lessons && (
          <section className="space-y-2 rule-t pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Lessons Learned
            </h2>
            <ul className="space-y-1.5 text-ink-muted italic">
              {project.lessons.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.nextSteps && (
          <section className="space-y-2 rule-t pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Future Development
            </h2>
            <ul className="space-y-1.5 text-ink-muted italic">
              {project.nextSteps.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
