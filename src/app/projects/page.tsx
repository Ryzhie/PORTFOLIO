import type { Metadata } from "next";
import { projects } from "@/content/projects";
import { ProjectsFilterClient } from "@/components/ProjectsFilterClient";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "A living archive of practical work, technical investigations, and ongoing experiments.",
};

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-rail space-y-8 px-4 py-16 md:px-8 ed3-rail">
      <header className="space-y-4">
        <h1 className="display text-display text-ink">Projects</h1>
        <p className="max-w-measure text-small text-ink-secondary">
          A structured archive of practical work and investigations, clearly
          distinguished by status (completed, ongoing, experimental, planned).
          Each entry says how far it actually got. Experiments are labelled as
          experiments.
        </p>
      </header>

      <ProjectsFilterClient items={projects} />
    </div>
  );
}
