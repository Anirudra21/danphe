import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Preloader } from "@/components/layout/preloader";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingButtons } from "@/components/layout/floating-buttons";
import { SITE } from "@/data/site";

export const metadata: Metadata = {
  title: {
    default: "Danphe Health - a complete solution for HIMS with EMR",
    template: "%s - Danphe Health",
  },
  description: SITE.description,
  authors: [{ name: SITE.company }],
  keywords: [
    "Danphe Health",
    "HIMS",
    "healthcare information management system",
    "Top HIMS system in Nepal",
    "Complete HIMS Solution in Nepal",
    "OPD management system in Nepal",
    "Payroll management system in Nepal",
  ],
  metadataBase: new URL(SITE.url),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Danphe Health - a complete solution for HIMS with EMR",
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.name,
    type: "website",
    images: [{ url: "/images/og/og-image.png", width: 1200, height: 630, alt: "Danphe Health - HIMS with EMR" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@DanpheHealth",
    title: "Danphe Health - a complete solution for HIMS with EMR",
    description: SITE.description,
    images: ["/images/og/og-image.png"],
  },
  icons: { icon: "/favicon.ico" },
};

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
        <Preloader />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-full focus:bg-danphe-accent focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-glow-accent"
        >
          Skip to content
        </a>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
        <FloatingButtons />
        <Toaster />
      </body>
    </html>
  );
}
