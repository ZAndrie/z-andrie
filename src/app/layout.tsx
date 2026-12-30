import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Newsreader,
} from "next/font/google";
import "./globals.css";
import {
  Navbar,
  Footer,
  CustomCursor,
  CustomScrollbar,
  SmoothScroll,
  ScrollProgress,
  BackToTop,
  SiteBackdrop,
} from "@/components";
import { preloaderInitScript } from "@/lib/preloader";
import { themeInitScript } from "@/lib/theme";

const scrollbarInitScript = `try{var p=location.pathname||"";if(p.indexOf("/admin")!==0&&p.indexOf("/login")!==0){document.documentElement.dataset.customScrollbar="true";}}catch(e){}`;

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-studio-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-studio-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-studio-mono",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-editorial",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://z-andrie.vercel.app"),
  title: "Z Andrie — Full-Stack & Creative Developer",
  description:
    "Portfolio of Z Andrie, a full-stack developer and BSIT student from Digos City, Philippines building fast, enduring web applications and calm digital interfaces.",
  keywords: [
    "Z Andrie",
    "Full-Stack Developer",
    "Creative Developer",
    "Web Designer",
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
    title: "Z Andrie — Full-Stack & Creative Developer",
    description:
      "Fast, enduring web applications and calm digital interfaces by Z Andrie.",
    type: "website",
    url: "/",
    siteName: "z. andrie.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Z Andrie — Full-Stack & Creative Developer",
    description:
      "Fast, enduring web applications and calm digital interfaces by Z Andrie.",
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
  jobTitle: "Full-Stack & Creative Developer",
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
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${newsreader.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: scrollbarInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: preloaderInitScript }} />
      </head>
      <body className="bg-[var(--bg)] text-[var(--fg)] font-sans antialiased flex flex-col min-h-[100dvh] overflow-x-clip relative">
        <SiteBackdrop />
        <SmoothScroll />
        <CustomCursor />
        <CustomScrollbar />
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
