import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { LogoMarquee } from "@/components/home/logo-marquee";
import { AboutSection } from "@/components/home/about-section";
import { ModuleExplorer } from "@/components/home/module-explorer";
import { OutcomesSection } from "@/components/home/outcomes-section";
import {
  TrustedSoftwareSection,
  WhyDanpheSection,
  OpenSourceSection,
  TechnologySection,
} from "@/components/home/feature-sections";
import { GlobeSection } from "@/components/globe/globe-section";
import { Testimonials } from "@/components/home/testimonials";
import { FaqAccordion } from "@/components/shared/faq-accordion";
import { ContactSection } from "@/components/home/contact-section";
import { CTABand } from "@/components/home/cta-band";

export const metadata: Metadata = {
  title: "Danphe Health - a complete solution for HIMS with EMR",
  description:
    "Danphe Health is a complete solution for HIMS with EMR, offering precision in healthcare information management",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <LogoMarquee />
      <AboutSection />
      <ModuleExplorer />
      <OutcomesSection />
      <TrustedSoftwareSection />
      <WhyDanpheSection />
      <OpenSourceSection />
      <TechnologySection />
      <GlobeSection />
      <Testimonials />
      <section className="bg-white py-20 md:py-28" aria-label="FAQ">
        <div className="mx-auto max-w-3xl px-4 lg:px-6">
          <div className="mb-12 text-center">
            <h2 className="font-heading text-3xl font-bold text-danphe-primary md:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-danphe-text">Everything you need to know about DANPHE HMIS</p>
          </div>
          <FaqAccordion />
        </div>
      </section>
      <ContactSection />
      <CTABand />
    </>
  );
}
