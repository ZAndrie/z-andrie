import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import {
  Navbar,
  Footer,
  CustomCursor,
  SmoothScroll,
  ScrollProgress,
  BackToTop,
} from "@/components";
import { preloaderInitScript } from "@/lib/preloader";
import { themeInitScript } from "@/lib/theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090909" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://z-andrie.vercel.app"),
  title: "Z Andrie — Software Engineer & Creative Developer",
  description:
    "Portfolio of Z Andrie, a developer and BSIT student from Digos City, Philippines building web applications, interactive interfaces, and modern software.",
  keywords: [
    "Z Andrie",
    "Software Engineer",
    "Full-Stack Developer",
    "Creative Developer",
    "React",
    "Next.js",
    "TypeScript",
    "Digos City",
    "Philippines",
    "Portfolio",
  ],
  authors: [{ name: "Z Andrie", url: "https://z-andrie.vercel.app" }],
  creator: "Z Andrie",
  openGraph: {
    title: "Z Andrie — Software Engineer & Creative Developer",
    description:
      "Web applications, interface craft, and full-stack software by Z Andrie from Digos City, Philippines.",
    type: "website",
    url: "/",
    siteName: "Z Andrie",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Z Andrie — Software Engineer & Creative Developer",
    description:
      "Web applications, interface craft, and full-stack software by Z Andrie.",
    creator: "@ZAndrie",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Z Andrie",
  jobTitle: "Software Engineer & Creative Developer",
  url: "https://z-andrie.vercel.app",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Digos City",
    addressCountry: "Philippines",
  },
  sameAs: [
    "https://github.com/ZAndrie",
    "https://www.linkedin.com/in/z-andrie-barraba-474428401/",
  ],
  knowsAbout: [
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "GSAP",
    "Tailwind CSS",
    "PHP",
    "Laravel",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: preloaderInitScript }} />
      </head>
      <body className="bg-[var(--bg)] text-[var(--fg)] font-sans antialiased flex flex-col min-h-[100dvh] overflow-x-clip relative">
        {/* Quiet Monochrome Dot Canvas */}
        <div
          className="dot-matrix-canvas pointer-events-none fixed inset-0 z-0 opacity-60 select-none"
          aria-hidden="true"
        />

        {/* Restrained Paper Grain */}
        <div
          className="grain-overlay pointer-events-none fixed inset-0 z-[998] opacity-50"
          aria-hidden="true"
        />

        <SmoothScroll />
        <CustomCursor />
        <ScrollProgress />
        <Navbar />
        <main className="flex-1 flex flex-col w-full overflow-x-clip relative z-10">
          {children}
        </main>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}
