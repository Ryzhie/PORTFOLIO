import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProjectBySlug, projects } from "@/content/projects";
import { projectMetadata } from "@/content/site";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";
import { WarmTooltipGroup } from "@/components/projects/reactbits/WarmTooltip";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { RecordRuler } from "@/components/projects/RecordRuler";
import { RecordSections } from "@/components/projects/RecordSections";
import { RecordNav } from "@/components/projects/RecordNav";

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
    <article className="mx-auto max-w-rail ed3-rail px-8 py-16 md:px-8 md:py-16">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 font-mono text-caption uppercase tracking-wide text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Register index
      </Link>

      <div className="mt-8 md:mt-8">
        <RecordRuler entry={project} />
      </div>

      <div className="mt-8 md:mt-8">
        <CrosshairFrame label={`Record ${project.index}`}>
          <header className="bg-surface p-8 space-y-4 md:p-8">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <StatusLevel status={project.status} />
              <span className="font-mono text-caption uppercase tracking-wide text-ink-muted">
                {project.category} · {project.year}
              </span>
            </div>

            <h1 className="display text-display text-ink md:text-display">
              {project.title}
            </h1>
            <p className="max-w-measure text-body text-ink-secondary">
              {project.summary}
            </p>

            <p className="flex flex-wrap items-baseline gap-x-2 pt-1 font-mono text-caption tracking-wide text-ink-muted">
              <span className="uppercase tracking-wide">Tools</span>
              {project.tags.map((tag, i) => (
                <span key={tag}>
                  {i > 0 && <span aria-hidden="true" className="mr-2">·</span>}
                  {tag}
                </span>
              ))}
            </p>
          </header>
        </CrosshairFrame>
      </div>

      <WarmTooltipGroup>
        <div className="mt-8 md:mt-16">
          <RecordSections entry={project} />
        </div>
      </WarmTooltipGroup>

      <RecordNav entry={project} siblings={projects} />
    </article>
  );
}
