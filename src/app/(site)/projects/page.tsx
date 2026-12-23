import { metadataFor } from "@/content/site";
import { projects } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RegisterHeader } from "@/components/projects/RegisterHeader";
import { FoldGradientMount } from "@/components/shell/FoldGradientMount";

export const metadata = metadataFor("/projects");

export default function ProjectsPage() {
  return (
    <div data-page="projects" className="mx-auto max-w-rail ed3-rail px-4 py-16 md:px-8">
      <FoldGradientMount mode="projects" />
      <RegisterHeader />
      <ProjectRegister entries={projects} />
    </div>
  );
}
