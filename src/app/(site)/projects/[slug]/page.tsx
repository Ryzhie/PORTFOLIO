import { notFound } from "next/navigation";
import Link from "next/link";
import { getProjectBySlug, projects } from "@/content/projects";
import { projectMetadata } from "@/content/site";
import { FlagshipRecord } from "@/components/projects/FlagshipRecord";
import { RecordPlate } from "@/components/projects/RecordPlate";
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

  if (project.record) {
    return (
      <FlagshipRecord
        entry={project}
        index={projects.findIndex((p) => p.slug === project.slug)}
        related={projects.filter((p) => p.slug !== project.slug)}
      />
    );
  }

  return (
    <article data-page="projects" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <p className="flex min-h-11 items-center">
        <Link
          href="/projects"
          data-back-to-index
          className="tap text-caption text-ink-muted transition-colors hover:text-ink"
        >
          All projects
        </Link>
      </p>

      <RecordPlate entry={project} />

      <div data-record-body>
        <RecordSections entry={project} />
      </div>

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
