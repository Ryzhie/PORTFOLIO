import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProjectBySlug, projects } from "@/content/projects";
import { CrosshairFrame } from "@/components/bits/CrosshairFrame";
import { WarmTooltipGroup } from "@/components/projects/reactbits/WarmTooltip";
import { StatusLevel } from "@/components/projects/StatusLevel";
import { RecordRuler } from "@/components/projects/RecordRuler";
import { RecordSections } from "@/components/projects/RecordSections";
import { RecordNav } from "@/components/projects/RecordNav";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.summary,
  };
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
    <article className="mx-auto max-w-[860px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Register index
      </Link>

      <div className="mt-8 md:mt-10">
        <RecordRuler entry={project} />
      </div>

      <div className="mt-8 md:mt-10">
        <CrosshairFrame label={`Record ${project.index}`}>
          <header className="bg-surface p-6 space-y-5 md:p-9">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <StatusLevel status={project.status} />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                {project.category} · {project.year}
              </span>
            </div>

            <h1 className="display text-4xl text-ink md:text-5xl">
              {project.title}
            </h1>
            <p className="max-w-[62ch] text-base leading-relaxed text-ink-secondary">
              {project.summary}
            </p>

            <p className="flex flex-wrap items-baseline gap-x-2 pt-1 font-mono text-[10px] tracking-[0.04em] text-ink-muted">
              <span className="uppercase tracking-[0.18em]">Tools</span>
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
        <div className="mt-10 md:mt-14">
          <RecordSections entry={project} />
        </div>
      </WarmTooltipGroup>

      <RecordNav entry={project} siblings={projects} />
    </article>
  );
}
