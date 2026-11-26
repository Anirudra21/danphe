import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { DemoForm } from "@/components/pages/demo-form";

export const metadata: Metadata = {
  title: "Schedule a Demo",
  description:
    "Schedule a personalized demo of Danphe Health HIMS with EMR. Our dedicated sales associate will contact you within 24 hours.",
  alternates: { canonical: "/schedule-a-demo" },
};

export default function ScheduleADemoPage() {
  return (
    <>
      <PageHero
        title="Schedule a demo"
        subtitle="Thank you for your interest! We would be delighted to learn more about your practice and provide you with comprehensive information about Danphe."
      />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4">
          <p className="mb-8 text-center text-danphe-text-light">
            Kindly complete the form, and our dedicated sales associate will contact you within the next 24 hours
          </p>
          <DemoForm />
        </div>
      </section>
    </>
  );
}
