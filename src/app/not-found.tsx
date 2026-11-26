import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, SearchX } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getSettings } from "@/lib/content";

export default async function NotFound() {
  // Same admin-managed settings the public layout passes to the chrome.
  const s = await getSettings();
  const logo = s.logo || "/images/brand/logo.png";

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        settings={{
          email: s.email,
          phone: s.phone,
          phoneDisplay: s.phoneDisplay,
          socials: s.socials,
          logo: s.logo,
        }}
      />
      <main className="flex-1">
        <section className="mesh-gradient-hero flex min-h-[80vh] items-center justify-center py-24">
          <div className="mx-auto max-w-xl px-4 text-center">
            <Image
              src={logo}
              alt={s.name || "Danphe Health"}
              width={235}
              height={88}
              style={{ width: "auto" }}
              className="mx-auto mb-8 h-12 w-auto brightness-0 invert"
            />
            <div className="mb-6 flex items-center justify-center gap-3">
              <SearchX className="h-10 w-10 text-danphe-accent-light" aria-hidden />
              <span className="font-heading text-6xl font-bold text-white">404</span>
            </div>
            <h1 className="mb-4 text-2xl font-bold text-white sm:text-3xl">Page not found</h1>
            <p className="mb-8 text-white/70">
              The page you are looking for doesn&rsquo;t exist or has been moved. Let&rsquo;s get you back
              on track.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-danphe-accent px-6 py-3 text-sm font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to Home
              </Link>
              <Link
                href="/solutions"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                Explore Solutions
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer
        settings={{
          address: s.address,
          phoneDisplay: s.phoneDisplay,
          phone: s.phone,
          email: s.email,
          copyright: s.copyright,
          socials: s.socials,
        }}
      />
    </div>
  );
}
