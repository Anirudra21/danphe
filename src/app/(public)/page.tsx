import type { Metadata } from "next";
import { Fragment } from "react";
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
import {
  getFaqs,
  getHeroContent,
  getMarqueeClients,
  getModules,
  getTestimonials,
  getGlobeCountries,
  getHomeSections,
  getAboutContent,
  getCtaContent,
  getSettings,
} from "@/lib/content";

export const metadata: Metadata = {
  // absolute: the home title must match the reference exactly, without the
  // layout's "- <site name>" template suffix.
  title: { absolute: "Danphe Health - a complete solution for HIMS with EMR" },
  description:
    "Danphe Health is a complete solution for HIMS with EMR, offering precision in healthcare information management",
  alternates: { canonical: "/" },
};

/** Default section order (used when the database is unreachable). */
const DEFAULT_ORDER = [
  "hero",
  "marquee",
  "about",
  "modules",
  "outcomes",
  "trusted",
  "why",
  "opensource",
  "technology",
  "globe",
  "testimonials",
  "faq",
  "contact",
  "cta",
] as const;

export default async function HomePage() {
  // All content comes from the database (editable in the admin); every getter
  // falls back to the static defaults when the database is unreachable.
  const [hero, marqueeClients, modules, testimonials, countries, sections, about, cta, faqQuestions, settings] =
    await Promise.all([
      getHeroContent(),
      getMarqueeClients(),
      getModules(),
      getTestimonials(),
      getGlobeCountries(),
      getHomeSections(),
      getAboutContent(),
      getCtaContent(),
      getFaqs(),
      getSettings(),
    ]);

  // Section visibility + order from the admin (fallback: all, default order).
  // Hidden sections (visible=false, toggled in the admin) are filtered out.
  const ordered =
    sections.length > 0
      ? sections
          .filter((s) => s.visible)
          .sort((a, b) => a.order - b.order)
          .map((s) => s.key)
      : [...DEFAULT_ORDER];
  // Drop unknown keys.
  const keys = ordered.filter((k) => DEFAULT_ORDER.includes(k as (typeof DEFAULT_ORDER)[number]));

  const renderSection = (key: string) => {
    switch (key) {
      case "hero":
        return (
          <Hero
            badge={hero.badge}
            heading={hero.heading}
            subtitle={hero.subtitle}
            ctaPrimary={hero.ctaPrimary}
            ctaSecondary={hero.ctaSecondary}
            stats={hero.stats}
          />
        );
      case "marquee":
        return <LogoMarquee clients={marqueeClients} />;
      case "about":
        return <AboutSection points={about.points} />;
      case "modules":
        return <ModuleExplorer modules={modules} />;
      case "outcomes":
        return <OutcomesSection />;
      case "trusted":
        return <TrustedSoftwareSection />;
      case "why":
        return <WhyDanpheSection />;
      case "opensource":
        return <OpenSourceSection />;
      case "technology":
        return <TechnologySection />;
      case "globe":
        return <GlobeSection countries={countries} />;
      case "testimonials":
        return <Testimonials testimonials={testimonials} />;
      case "faq":
        return (
          <section className="bg-white py-20 md:py-28" aria-label="FAQ">
            <div className="mx-auto max-w-3xl px-4 lg:px-6">
              <div className="mb-12 text-center">
                <h2 className="font-heading text-3xl font-bold text-danphe-primary md:text-4xl">
                  Frequently Asked Questions
                </h2>
                <p className="mt-3 text-danphe-text">Everything you need to know about DANPHE HMIS</p>
              </div>
              <FaqAccordion questions={faqQuestions} />
            </div>
          </section>
        );
      case "contact":
        return <ContactSection email={settings.email} mapEmbed={settings.mapEmbed} />;
      case "cta":
        return <CTABand badge={cta.badge} heading={cta.heading} text={cta.text} />;
      default:
        return null;
    }
  };

  return (
    <>
      {keys.map((key) => (
        <Fragment key={key}>{renderSection(key)}</Fragment>
      ))}
    </>
  );
}
