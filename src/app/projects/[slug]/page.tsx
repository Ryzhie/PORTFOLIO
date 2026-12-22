import { notFound } from "next/navigation";
import Link from "next/link";
import { getProjectBySlug, projects } from "@/content/projects";
import { projectMetadata } from "@/content/site";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";
import { WarmTooltipGroup } from "@/components/projects/reactbits/WarmTooltip";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { WhatIHave } from "@/components/projects/WhatIHave";
import { RecordSections } from "@/components/projects/RecordSections";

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
  // A dynamic route needs at least one prerendered param, and the register is
  // allowed to be empty. The placeholder resolves to notFound().
  return projects.length > 0
    ? projects.map((p) => ({ slug: p.slug }))
    : [{ slug: "no-records" }];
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

  // Fields that were never filed say so in one line, rather than the header
  // carrying three empty slots.
  const unfiledMeta = [
    project.category ? null : "Category",
    project.year ? null : "year",
  ].filter(Boolean);

  return (
    <article data-page="projects" className="mx-auto max-w-rail ed3-rail px-4 py-16 md:px-8">
      <Link
        href="/projects"
        className="tap text-caption text-ink-muted transition-colors hover:text-ink"
      >
        All projects
      </Link>

      <div className="mt-8 md:mt-8">
        <CrosshairFrame>
          <header className="bg-surface p-8 space-y-4 md:p-8">
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <StatusLevel status={project.status} />
              {project.category && (
                <span className="text-caption text-ink-muted">
                  {project.category}
                </span>
              )}
              {project.year && (
                <time
                  dateTime={project.year}
                  className="font-mono text-caption tracking-wide text-ink-muted"
                >
                  {project.year}
                </time>
              )}
              {unfiledMeta.length > 0 && (
                <span className="text-caption text-ink-muted">
                  {`${unfiledMeta.join(" and ")} not on file`}
                </span>
              )}
            </div>

            <h1 dir="auto" className="display wrap-long text-display text-ink md:text-display">
              {project.title}
            </h1>
            <p dir="auto" className="max-w-measure wrap-long text-body text-ink-secondary">
              {project.summary}
            </p>

            {project.tags.length > 0 && (
              <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-1 font-mono text-caption tracking-wide text-ink-muted">
                <span className="uppercase tracking-wide">Tools</span>
                <span dir="auto" className="wrap-long text-ink-secondary">
                  {project.tags.join(", ")}
                </span>
              </p>
            )}
          </header>
        </CrosshairFrame>
      </div>

      <WhatIHave entry={project} />

      <WarmTooltipGroup>
        <div className="mt-8 md:mt-16">
          <RecordSections entry={project} />
        </div>
      </WarmTooltipGroup>

      <footer className="mt-16 border-t border-rule pt-8">
        <Link
          href="/projects"
          className="tap link-dotted text-caption text-ink-muted transition-colors hover:text-ink"
        >
          All projects
        </Link>
      </footer>
    </article>
  );
}
