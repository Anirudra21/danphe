import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { getFaqs } from "@/lib/content";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Everything you need to know about DANPHE HMIS — frequently asked questions.",
  alternates: { canonical: "/faqs" },
};

export default async function FaqsPage() {
  // FAQs come from the database (editable in the admin); static data is the
  // fallback when the database is unreachable.
  const questions = await getFaqs();
  return (
    <>
      <PageHero title="Frequently Asked Questions" subtitle="Everything you need to know about DANPHE HMIS" />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <FaqAccordion questions={questions} />
        </div>
      </section>
    </>
  );
}
