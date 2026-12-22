import { metadataFor } from "@/content/site";
import { projects } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RegisterHeader } from "@/components/projects/RegisterHeader";

export const metadata = metadataFor("/projects");

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-[860px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <RegisterHeader />
      <ProjectRegister entries={projects} active="All" />
    </div>
  );
}
