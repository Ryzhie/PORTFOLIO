import type { Metadata } from "next";
import { projects } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RegisterHeader } from "@/components/projects/RegisterHeader";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "A register of practical work — each entry filed with how far it actually got.",
};

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-[860px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <RegisterHeader />
      <ProjectRegister entries={projects} active="All" />
    </div>
  );
}
