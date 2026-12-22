import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { OWNER_NAME, SITE_URL } from "@/lib/constants";
import { getSiteProfileAndLinks } from "@/lib/cms";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Gerald Manurung | Software & Security Engineer",
    template: "%s | Gerald",
  },
  description:
    "Portfolio of Gerald Manurung, a Software & Security Engineer building resilient, secure web systems.",
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "N4ko7eULRcSChLP4-vVMp88DVoMRqwV-A91XEBRoLUg",
  },
  icons: {
    icon: "/assets/logo.png",
    apple: "/assets/logo.png",
  },
  openGraph: {
    title: "Gerald Manurung | Software & Security Engineer",
    description:
      "Modern engineering and security portfolio with focused projects and practical research.",
    url: SITE_URL,
    siteName: OWNER_NAME,
    type: "website",
    images: [
      {
        url: "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/profile/portrait-gerald.webp",
        width: 650,
        height: 975,
        alt: "Gerald Manurung — Software & Security Engineer",
        type: "image/webp",
      },
    ],
  },
};

function resolveAbsoluteUrl(url: string): string {
  try {
    return new URL(url, SITE_URL).toString();
  } catch {
    return "https://nislwsftpilrqilcvcie.supabase.co/storage/v1/object/public/portfolio-media/profile/portrait-gerald.webp";
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile, socialLinks } = await getSiteProfileAndLinks();

  const personJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Gerald Manurung",
    url: SITE_URL,
    image: resolveAbsoluteUrl(profile.portrait_url),
    jobTitle: profile.hero_subtitle,
    sameAs: socialLinks.map((link) => link.href),
  });

  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: personJsonLd }}
        />
      </head>
      <body className="min-h-full bg-[var(--color-bg)] text-[var(--color-text-primary)]">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <MotionProvider>
          <Navbar />
          <main id="main-content">{children}</main>
          <Footer socialLinks={socialLinks} />
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
