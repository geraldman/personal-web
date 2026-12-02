import { PageHeader } from "@/components/shared/PageHeader";
import { ProjectsGrid } from "@/components/sections/ProjectsGrid";
import { getPublishedProjects } from "@/lib/cms";

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();

  return (
    <>
      <PageHeader
        label="projects"
        title="Projects"
        description="Web engineering, security tooling, and CTF work, organized by category."
      />
      <ProjectsGrid projects={projects} />
    </>
  );
}
