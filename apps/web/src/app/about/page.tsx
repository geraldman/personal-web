import { DetailedAboutSection } from "@/components/sections/DetailedAboutSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import {
  getPublishedAboutData,
  getPublishedProjects,
  getPublishedSkillsAndValues,
} from "@/lib/cms";

export default async function AboutPage() {
  const [{ profile, sections }, { skills }, projects] = await Promise.all([
    getPublishedAboutData(),
    getPublishedSkillsAndValues(),
    getPublishedProjects(),
  ]);

  return (
    <>
      <DetailedAboutSection profile={profile} sections={sections} />
      <SkillsSection skills={skills} projects={projects} />
    </>
  );
}
