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
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-10">
      <header className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Archive
        </p>
        <h1 className="font-serif text-5xl text-ink">Projects</h1>
        <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
          A structured archive of practical work and investigations, clearly
          distinguished by status (completed, ongoing, experimental, planned).
          Each entry says how far it actually got. Experiments are labelled as experiments.
        </p>
      </header>

      <ProjectsFilterClient items={projects} />
    </div>
  );
}
