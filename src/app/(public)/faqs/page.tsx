import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { JsonLd } from "@/components/shared/json-ld";
import { getFaqs, getPageContent } from "@/lib/content";
import { buildPageMetadata, faqPageJsonLd, getGlobalSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("faqs");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function FaqsPage() {
  // Hero comes from the Pages module (FAQs); questions come from the FAQs
  // admin module (scope GLOBAL).
  const [questions, { sections: c }, globalSeo] = await Promise.all([
    getFaqs(),
    getPageContent("faqs"),
    getGlobalSeo(),
  ]);
  const hero = c.hero ?? {};
  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <FaqAccordion questions={questions} />
        </div>
      </section>
      {globalSeo.structuredData ? <JsonLd data={faqPageJsonLd(questions) ?? []} /> : null}
    </>
  );
}
