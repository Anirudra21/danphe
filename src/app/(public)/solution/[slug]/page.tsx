import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck, Check } from "lucide-react";
import { MODULES } from "@/data/modules";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { JsonLd } from "@/components/shared/json-ld";
import { getModules, getModuleFaqs, getFaqs, getSettings } from "@/lib/content";
import { sanitizeModuleDescription } from "@/lib/module-server";
import {
  buildPageMetadata,
  breadcrumbJsonLd,
  faqPageJsonLd,
  softwareApplicationJsonLd,
  getGlobalSeo,
} from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MODULES.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const modules = await getModules();
  const mod = modules.find((m) => m.slug === slug);
  if (!mod) return {};
  const descriptionText = mod.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return buildPageMetadata("solution", {
    path: `/solution/${mod.slug}`,
    // Dynamic pages: the module's own title/tagline/SEO fields win; the
    // "solution" PageSeo row only provides og/robots/keywords fallbacks.
    skipPageTitleOverrides: true,
    titleFallback: mod.seoTitle || mod.title,
    descriptionFallback: mod.seoDescription || mod.tagline || descriptionText.slice(0, 158),
  });
}

export default async function SolutionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [modules, moduleFaqs, settings, globalSeo] = await Promise.all([
    getModules(),
    getModuleFaqs(slug),
    getSettings(),
    getGlobalSeo(),
  ]);
  const mod = modules.find((m) => m.slug === slug);
  if (!mod) notFound();

  // The admin description is sanitized rich text (HTML); the static fallback
  // is plain text. Sanitize on output so only the allow-listed tags render.
  const descriptionHtml = sanitizeModuleDescription(mod.description);
  // Fall back to the global FAQs when this module has none of its own.
  const faqs = moduleFaqs.length > 0 ? moduleFaqs : await getFaqs();

  const base = settings.url.replace(/\/$/, "");
  const structuredData: Record<string, unknown>[] = globalSeo.structuredData
    ? [
        softwareApplicationJsonLd({
          name: mod.title,
          description: mod.tagline,
          url: `${base}/solution/${mod.slug}`,
          siteName: settings.name,
        }),
        breadcrumbJsonLd([
          { name: "Home", path: `${base}/` },
          { name: "Solutions", path: `${base}/solutions` },
          { name: mod.title, path: `${base}/solution/${mod.slug}` },
        ]),
      ].concat(faqs.length > 0 ? [faqPageJsonLd(faqs) as Record<string, unknown>] : [])
    : [];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-danphe-primary via-danphe-dark to-danphe-primary py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -top-24 -left-24 h-72 w-72 animate-pulse rounded-full bg-danphe-accent/15 blur-3xl" />
          <div className="absolute -right-32 -bottom-32 h-96 w-96 animate-pulse rounded-full bg-danphe-primary-light/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4">
          <div>
            <Link
              className="mb-6 inline-flex items-center gap-1.5 text-sm text-white/70 transition-colors hover:text-white"
              href="/solutions"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to Solutions
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Image
              src={mod.icon}
              alt={mod.title}
              width={48}
              height={48}
              className="h-12 w-12 brightness-0 invert"
              priority
            />
            <div>
              <h1 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">{mod.title}</h1>
              <p className="mt-2 text-white/80 sm:text-lg">{mod.tagline}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Overview */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <div
                className="mb-6 leading-relaxed text-danphe-text [&_p]:mb-3 [&_p:last-child]:mb-0"
                dangerouslySetInnerHTML={{ __html: descriptionHtml }}
              />
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-danphe-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-danphe-primary-light"
                  href="/schedule-a-demo"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden />
                  Schedule a Demo
                </Link>
              </div>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl shadow-xl">
              <Image
                src={mod.image}
                alt={mod.imageAlt || mod.title}
                loading="lazy"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" aria-hidden />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Features</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mod.features.map((feature) => (
              <div
                key={feature}
                className="flex flex-col gap-6 rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start gap-3 p-4">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                  <span className="text-sm text-danphe-text">{feature}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="mb-10 text-center">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" aria-hidden />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">FAQ&apos;s</h2>
          </div>
          <FaqAccordion questions={faqs} />
          <p className="mt-10 text-center text-sm text-danphe-text-light">
            Still have a questions? If you cannot find answer to your question in our FAQ, you can always{" "}
            <Link href="/contact" className="font-medium text-danphe-accent hover:underline">
              contact us
            </Link>{" "}
            . We will answer to you shortly
          </p>
        </div>
      </section>

      {structuredData.length > 0 ? <JsonLd data={structuredData} /> : null}
    </>
  );
}
