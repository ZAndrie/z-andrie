import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isVercel = process.env.VERCEL === "1";

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://raw.githubusercontent.com https://cdn.jsdelivr.net https://opengraph.githubassets.com https://avatars.githubusercontent.com https://github.com https://utfs.io https://*.ufs.sh https://images.unsplash.com https://s.wordpress.com https://*.wp.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://api.uploadthing.com https://*.uploadthing.com https://*.ingest.uploadthing.com https://utfs.io https://*.ufs.sh https://formsubmit.co",
  "frame-src 'self' blob: https://raw.githubusercontent.com https://cdn.jsdelivr.net https://utfs.io https://*.ufs.sh",
  ...(isVercel ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspDirectives },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 3600,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
      },
      {
        protocol: "https",
        hostname: "**.ufs.sh",
      },
      {
        protocol: "https",
        hostname: "opengraph.githubassets.com",
      },
      {
        protocol: "https",
        hostname: "raw.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "github.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "s.wordpress.com",
      },
      {
        protocol: "https",
        hostname: "**.wp.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      // Admin, Login & API endpoints must never be cached at CDN or browser edges
      {
        source: "/(admin|login|api)(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, max-age=0, must-revalidate",
          },
        ],
      },
      // Static portfolio photography & downloadable assets cached aggressively at edge
      {
        source: "/(bg-nature\\.jpg|profile-editorial\\.png|download/.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Note: Do NOT override Cache-Control on App Router HTML/RSC routes here —
      // Next.js ISR (`export const revalidate = 120`) manages deployment-atomic Vercel Edge
      // caching and sends `max-age=0, must-revalidate` so browsers never load stale chunk HTML.
    ];
  },
};

export default nextConfig;
