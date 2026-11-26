import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getSettings } from "@/lib/content";
import { getGlobalSeo } from "@/lib/seo";

/**
 * Root layout: document shell only (html/body + toasts). Public pages get
 * their chrome from (public)/layout.tsx; the admin area renders AdminShell -
 * neither leaks into the other.
 *
 * Metadata here provides the GLOBAL defaults (title template, description,
 * keywords, OG/Twitter fallbacks) - every value is admin-managed via the SEO
 * module. Page-level metadata (generateMetadata) overrides these per route.
 */

export async function generateMetadata(): Promise<Metadata> {
  const [s, seo] = await Promise.all([getSettings(), getGlobalSeo()]);
  return {
    title: {
      default: seo.defaultTitle,
      template: `%s - ${s.name}`,
    },
    description: seo.defaultDescription,
    authors: [{ name: s.company }],
    keywords: seo.keywords,
    metadataBase: new URL(s.url),
    alternates: { canonical: "/" },
    openGraph: {
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      url: s.url,
      siteName: s.name,
      type: "website",
      images: [{ url: seo.ogImage, width: 1200, height: 630, alt: `${s.name} - ${s.tagline}` }],
    },
    twitter: {
      card: seo.twitterCard,
      ...(seo.twitterHandle ? { site: seo.twitterHandle } : {}),
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      images: [seo.ogImage],
    },
    icons: { icon: s.favicon || "/favicon.ico" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#082f49",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
