import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { FaqAccordion } from "@/components/shared/faq-accordion";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Everything you need to know about DANPHE HMIS — frequently asked questions.",
  alternates: { canonical: "/faqs" },
};

export default function FaqsPage() {
  return (
    <>
      <PageHero title="Frequently Asked Questions" subtitle="Everything you need to know about DANPHE HMIS" />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <FaqAccordion />
        </div>
      </section>
    </>
  );
}
