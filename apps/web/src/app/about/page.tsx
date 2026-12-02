import { DetailedAboutSection } from "@/components/sections/DetailedAboutSection";
import { LongSkillsSection } from "@/components/sections/LongSkillSection";
import { getPublishedAboutData, getPublishedSkillsAndValues } from "@/lib/cms";

export default async function AboutPage() {
  const [{ profile, sections }, { skills }] = await Promise.all([
    getPublishedAboutData(),
    getPublishedSkillsAndValues(),
  ]);

  return (
    <>
      <DetailedAboutSection profile={profile} sections={sections} />
      <LongSkillsSection skills={skills} />
    </>
  );
}
