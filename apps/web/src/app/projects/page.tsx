import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProjectsGrid } from "@/components/sections/ProjectsGrid";
import { getPublishedProjectCategories, getPublishedProjects } from "@/lib/cms";

export default async function ProjectsPage() {
  const [projects, categories] = await Promise.all([
    getPublishedProjects(),
    getPublishedProjectCategories(),
  ]);

  return (
    <>
      <PageHeader
        label="projects"
        title="Projects"
        description="Web engineering, security tooling, and CTF work, organized by category and core stack."
      />
      <Suspense fallback={null}>
        <ProjectsGrid projects={projects} categories={categories} />
      </Suspense>
    </>
  );
}
