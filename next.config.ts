import type { NextConfig } from "next";

const supabaseProjectRef = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "jzocixgehzbzqbwkfzil.supabase.co";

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
      `img-src 'self' data: blob: https://${supabaseProjectRef}`,
      "font-src 'self' data:",
      // Google Maps embed used on the contact page
      "frame-src 'self' https://www.google.com https://maps.google.com",
      `connect-src 'self' https://${supabaseProjectRef}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    // Only the project's own Supabase storage hostname is allowed as a remote
    // image source (uploaded logos/module images resolve to this host).
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseProjectRef,
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
