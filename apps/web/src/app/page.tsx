import { AboutSection } from "@/components/sections/AboutSection";
import { CertificatesSection } from "@/components/sections/CertificatesSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { ProjectsPreviewSection } from "@/components/sections/ProjectsPreviewSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import {
  getPublishedCertificates,
  getPublishedProjects,
  getPublishedSkillsAndValues,
  getSiteProfileAndLinks,
} from "@/lib/cms";
import { getStatTicker } from "@/lib/constants";

export default async function Home() {
  const profilePromise = getSiteProfileAndLinks();
  const [
    projects,
    { skills, securityValues },
    certificates,
    { profile, socialLinks },
    statTicker,
  ] = await Promise.all([
    getPublishedProjects(),
    getPublishedSkillsAndValues(),
    getPublishedCertificates(),
    profilePromise,
    profilePromise.then(({ profile: siteProfile }) =>
      getStatTicker(siteProfile.static_stats),
    ),
  ]);

  return (
    <>
      <HeroSection profile={profile} stats={statTicker} />
      <ProjectsPreviewSection projects={projects} />
      <AboutSection profile={profile} securityValues={securityValues} />
      <SkillsSection skills={skills} projects={projects} />
      <CertificatesSection certificates={certificates} />
      <ContactSection
        socialLinks={socialLinks}
        staticStats={profile.static_stats}
        availabilityText={profile.contact_availability_text}
        focusText={profile.contact_focus_text}
      />
    </>
  );
}
