import { metadataFor } from "@/content/site";
import { projects } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RegisterHeader } from "@/components/projects/RegisterHeader";

export const metadata = metadataFor("/projects");

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-rail ed3-rail px-8 py-16 md:px-8 md:py-16">
      <RegisterHeader />
      <ProjectRegister entries={projects} active="All" />
    </div>
  );
}
