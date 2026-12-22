"use client";

import { useState } from "react";
import { EditorialRail } from "@/components/shared/EditorialRail";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { ProjectDetailsOverlay } from "@/components/ui/ProjectDetailsOverlay";
import { projects as fallbackProjects } from "@/data/projects";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";
import { ProjectData } from "@/types";

export function ProjectsPreviewSection({
  projects = fallbackProjects,
}: {
  projects?: ProjectData[];
}) {
  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeProject,
    setActiveItem: setActiveProject,
    paramName: "project",
  });

  const featured = [...projects]
    .filter((project) => project.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
  const remaining = projects.filter((project) => !project.featured);
  const railProjects = [...featured, ...remaining].slice(0, 8);

  return (
    <>
      <EditorialRail
        id="projects"
        title="Selected builds"
        description="Production web systems, security tooling, and applied engineering work."
        viewAllHref="/projects"
        viewAllLabel="All projects"
        className="bg-[var(--color-bg-secondary)]"
      >
        {railProjects.map((project, index) => (
          <div key={project.id} className="w-[84%] shrink-0 snap-start sm:w-[54%] lg:w-[41%]">
            <ProjectCard
              project={project}
              eagerImage={index < 2}
              onOpenDetails={setActiveProject}
            />
          </div>
        ))}
      </EditorialRail>

      <ProjectDetailsOverlay project={activeProject} onClose={handleCloseOverlay} />
    </>
  );
}
