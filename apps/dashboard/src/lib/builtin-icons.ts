import type { IconType } from "react-icons";
import { FaJava } from "react-icons/fa";
import {
  FiDatabase,
  FiGithub,
  FiGlobe,
  FiLinkedin,
  FiMail,
  FiShield,
  FiTwitter,
  FiYoutube,
} from "react-icons/fi";
import {
  SiBurpsuite,
  SiCloudflare,
  SiCplusplus,
  SiCss,
  SiDocker,
  SiElastic,
  SiExpress,
  SiFirebase,
  SiGit,
  SiGnubash,
  SiGo,
  SiGooglecloud,
  SiHivemq,
  SiHtml5,
  SiJavascript,
  SiLaravel,
  SiLinux,
  SiMarkdown,
  SiMysql,
  SiN8N,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiOpensearch,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiSupabase,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
  SiVite,
  SiWireshark,
} from "react-icons/si";

export const BUILTIN_SKILL_ICONS: Record<string, IconType> = {
  SiHtml5,
  SiCss,
  SiJavascript,
  SiCplusplus,
  SiPython,
  SiTypescript,
  SiGnubash,
  FaJava,
  SiPhp,
  FiDatabase,
  SiReact,
  SiNextdotjs,
  SiNodedotjs,
  SiExpress,
  SiLaravel,
  SiTailwindcss,
  SiWireshark,
  SiBurpsuite,
  SiGit,
  SiDocker,
  SiN8N,
  SiVite,
  SiGo,
  SiNginx,
  SiHivemq,
  SiSupabase,
  SiMysql,
  SiPostgresql,
  SiRedis,
  SiFirebase,
  SiVercel,
  SiGooglecloud,
  SiOpensearch,
  SiCloudflare,
  SiMarkdown,
  SiLinux,
  SiElastic,
};

export const BUILTIN_SKILL_ICON_NAMES = Object.keys(BUILTIN_SKILL_ICONS);

export const BUILTIN_SOCIAL_ICONS: Record<string, IconType> = {
  github: FiGithub,
  linkedin: FiLinkedin,
  mail: FiMail,
  globe: FiGlobe,
  twitter: FiTwitter,
  youtube: FiYoutube,
  shield: FiShield,
};

export const BUILTIN_SOCIAL_ICON_NAMES = Object.keys(BUILTIN_SOCIAL_ICONS);

export function resolveDashboardIconColor(color: string | null | undefined): string {
  if (!color || color.startsWith("var(--brand-")) {
    return "var(--color-accent)";
  }
  return color;
}
