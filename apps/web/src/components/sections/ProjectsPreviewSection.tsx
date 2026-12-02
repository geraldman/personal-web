"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Button } from "@/components/ui/Button";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { ProjectDetailsOverlay } from "@/components/ui/ProjectDetailsOverlay";
import { ProjectCardSkeleton } from "@/components/ui/ProjectCardSkeleton";
import { projects as fallbackProjects } from "@/data/projects";
import { ProjectData } from "@/types";
import { useOverlayHistory } from "@/hooks/useOverlayHistory";

export function ProjectsPreviewSection({
  projects = fallbackProjects,
}: {
  projects?: ProjectData[];
}) {
  const cardsRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(cardsRef, { once: true, amount: 0.15 });
  const [shouldRenderCards, setShouldRenderCards] = useState(false);
  const [activeProject, setActiveProject] = useState<ProjectData | null>(null);

  const { handleCloseOverlay } = useOverlayHistory({
    activeItem: activeProject,
    setActiveItem: setActiveProject,
    paramName: "project",
  });

  useEffect(() => {
    if (isInView) {
      setShouldRenderCards(true);
    }
  }, [isInView]);

  const featured = [...projects]
    .filter((project) => project.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
    .slice(0, 3);

  return (
    <AnimatedSection id="projects" className="bg-[var(--color-bg-secondary)]">
      <div className="container-width">
        <SectionHeader
          label="projects"
          title="Selected builds and security work"
          description="A few representative projects across product engineering, security tooling, and CTF work."
        />

        <div ref={cardsRef} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {shouldRenderCards
            ? featured.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  eagerImage={index === 0}
                  onOpenDetails={setActiveProject}
                />
              ))
            : Array.from({ length: 3 }).map((_, index) => (
                <ProjectCardSkeleton key={`projects-preview-skeleton-${index}`} />
              ))}
        </div>

        <ProjectDetailsOverlay project={activeProject} onClose={handleCloseOverlay} />

        <div className="mt-8">
          <Button href="/projects" variant="primary">
            View All Projects
          </Button>
        </div>
      </div>
    </AnimatedSection>
  );
}
