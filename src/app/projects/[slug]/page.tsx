import { notFound } from "next/navigation";
import Link from "next/link";
import { getProjectBySlug, projects } from "@/content/projects";
import { StatusBadge } from "@/components/StatusBadge";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";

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
    <article className="mx-auto max-w-rail space-y-8 px-4 py-16 md:px-8 ed3-rail">
      <Link
        href="/projects"
        className="inline-block text-small text-ink-muted transition-colors hover:text-ink"
      >
        Back to projects
      </Link>

      <CrosshairFrame label={project.category}>
        <header className="space-y-4 bg-surface p-8">
          <div className="flex flex-wrap items-center gap-4">
            <StatusBadge status={project.status} />
            <span className="text-caption text-ink-muted">
              {project.category}, {project.year}
            </span>
          </div>

          <h1 className="display text-display text-ink">{project.title}</h1>
          <p className="max-w-measure text-body text-ink-secondary">
            {project.summary}
          </p>
        </header>
      </CrosshairFrame>

      <div className="space-y-8 text-body text-ink-secondary">
        {project.overview && (
          <section className="space-y-2">
            <h2 className="text-body font-medium text-ink">Overview</h2>
            <p className="max-w-measure">{project.overview}</p>
          </section>
        )}

        {project.motivation && (
          <section className="space-y-2 border-t border-rule pt-8">
            <h2 className="text-body font-medium text-ink">
              Question &amp; Motivation
            </h2>
            <p className="max-w-measure text-ink-muted">{project.motivation}</p>
          </section>
        )}

        {project.decisions && (
          <section className="space-y-2 border-t border-rule pt-8">
            <h2 className="text-body font-medium text-ink">
              Design &amp; Technical Decisions
            </h2>
            <ul className="max-w-measure list-disc space-y-2 pl-4 text-ink-muted">
              {project.decisions.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.challenges && (
          <section className="space-y-2 border-t border-rule pt-8">
            <h2 className="text-body font-medium text-ink">
              Challenges &amp; Limitations
            </h2>
            <ul className="max-w-measure list-disc space-y-2 pl-4 text-ink-muted">
              {project.challenges.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.lessons && (
          <section className="space-y-2 border-t border-rule pt-8">
            <h2 className="text-body font-medium text-ink">Lessons Learned</h2>
            <ul className="max-w-measure list-disc space-y-2 pl-4 text-ink-muted">
              {project.lessons.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {project.nextSteps && (
          <section className="space-y-2 border-t border-rule pt-8">
            <h2 className="text-body font-medium text-ink">
              Future Development
            </h2>
            <ul className="max-w-measure list-disc space-y-2 pl-4 text-ink-muted">
              {project.nextSteps.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
