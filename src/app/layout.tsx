import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getSettings } from "@/lib/content";

/**
 * Root layout: document shell only (html/body + toasts). Public pages get
 * their chrome from (public)/layout.tsx; the admin area renders AdminShell -
 * neither leaks into the other.
 */

export async function generateMetadata(): Promise<Metadata> {
  // Default SEO metadata comes from Site Settings (editable in the admin);
  // falls back to the static defaults when the database is unavailable.
  const s = await getSettings();
  return {
    title: {
      default: s.seo.title,
      template: `%s - ${s.name}`,
    },
    description: s.seo.description,
    authors: [{ name: s.company }],
    keywords: [
      "Danphe Health",
      "HIMS",
      "healthcare information management system",
      "Top HIMS system in Nepal",
      "Complete HIMS Solution in Nepal",
      "OPD management system in Nepal",
      "Payroll management system in Nepal",
    ],
    metadataBase: new URL(s.url),
    alternates: { canonical: "/" },
    openGraph: {
      title: s.seo.title,
      description: s.seo.description,
      url: s.url,
      siteName: s.name,
      type: "website",
      images: [{ url: s.seo.ogImage, width: 1200, height: 630, alt: `${s.name} - HIMS with EMR` }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@DanpheHealth",
      title: s.seo.title,
      description: s.seo.description,
      images: [s.seo.ogImage],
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
