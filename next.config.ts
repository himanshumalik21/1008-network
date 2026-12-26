import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "avatar.vercel.sh" },
      { protocol: "https", hostname: "assets.1008.network" },
    ],
  },
  async headers() {
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://images.unsplash.com https://avatar.vercel.sh https://assets.1008.network https://www.google-analytics.com https://www.googletagmanager.com",
      "font-src 'self' data:",
      "media-src 'self'",
      "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com",
      ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Permitted-Cross-Domain-Policies",
            value: "none",
          },
        ],
      },
      ...(process.env.NODE_ENV === "production" ? [{
        source: "/_next/static/:path*",
        headers: [{
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        }],
      }] : []),
    ];
  },
  async redirects() {
    return [
      ...[
        ["/get-started", "/community?auth=signup"],
        ["/about", "/"],
        ["/studio", "/#venture-studio"],
        ["/build", "/#venture-studio"],
        ["/network", "/community?pillar=network"],
        ["/network/post", "/community?pillar=network&compose=1"],
        ["/network/join", "/community?pillar=network&compose=1"],
        ["/network/register", "/community?auth=signup"],
        ["/network/opp-:slug", "/community?pillar=network"],
        ["/capital", "/community?pillar=capital"],
        ["/capital/post", "/community?pillar=capital&compose=1"],
        ["/capital/join", "/community?pillar=capital&compose=1"],
        ["/gigs", "/community?pillar=gigs"],
        ["/gigs/post", "/community?pillar=gigs&compose=1"],
      ].map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
};

export default nextConfig;
