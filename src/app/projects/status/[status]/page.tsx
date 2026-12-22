import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ProjectStatus } from "@/content/projects";
import { projects, projectStatuses } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RegisterHeader } from "@/components/projects/RegisterHeader";

export function generateStaticParams() {
  return projectStatuses
    .filter((s): s is Exclude<ProjectStatus, "All"> => s !== "All")
    .map((status) => ({ status }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ status: string }>;
}): Promise<Metadata> {
  const { status } = await params;
  return {
    title: `${status.charAt(0).toUpperCase()}${status.slice(1)} — Projects`,
    description: `Project records filed under the status “${status}”.`,
  };
}

export default async function FilteredProjectsPage({
  params,
}: {
  params: Promise<{ status: string }>;
}) {
  const { status } = await params;
  const valid = projectStatuses.filter((s): s is Exclude<ProjectStatus, "All"> => s !== "All");
  if (!valid.includes(status as Exclude<ProjectStatus, "All">)) notFound();
  const entries = projects.filter((p) => p.status === status);

  return (
    <div className="mx-auto max-w-[860px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <RegisterHeader />
      <ProjectRegister entries={entries} active={status as ProjectStatus} />
    </div>
  );
}
