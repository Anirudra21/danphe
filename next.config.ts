import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js hydration + inline bootstrap scripts (no nonce pipeline in dev)
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      // Tailwind + framer-motion inject inline styles
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      // Google Maps embed used on the contact page
      "frame-src 'self' https://www.google.com https://maps.google.com",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // The sandbox preview proxy serves the dev server from a different origin.
  allowedDevOrigins: ["*.space-z.ai"],
  // The sandbox host has ~3.9GB RAM. Turbopack's in-memory compilation cache
  // grows with every compiled route and previously pushed the next-server
  // process to 1.5-3GB RSS, which triggered the kernel OOM killer (the
  // "problem deploying the code" error). This makes Turbopack actively try to
  // stay under ~1.5GB (value in bytes).
  experimental: {
    turbopackMemoryLimit: 1_610_612_736,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // All media (uploaded and static) is served from this origin - no remote
  // image hosts are allowed.
  images: {
    remotePatterns: [],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
