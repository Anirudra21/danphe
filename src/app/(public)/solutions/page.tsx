import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { ModuleGrid } from "@/components/solutions/module-grid";
import { getPageContent, getAdditionalModules, getModules, getPlans } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("solutions");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function SolutionsPage() {
  // Section headings come from the Pages module (Solutions); modules,
  // additional modules and plans come from their own admin modules.
  const [modules, additionalModules, plans, { sections: c, visible }] = await Promise.all([
    getModules(),
    getAdditionalModules(),
    getPlans(),
    getPageContent("solutions"),
  ]);

  const hero = c.hero ?? {};
  const core = c.core ?? {};
  const additional = c.additional ?? {};
  const plansSection = c.plans ?? {};

  return (
    <>
      <PageHero
        title={text(hero.title)}
        subtitle={text(hero.subtitle)}
        cta={text(hero.ctaLabel) !== ""}
      />

      {/* Explore our HIMS Module */}
      {visible.core !== false ? <ModuleGrid modules={modules} heading={text(core.heading)} tagline={text(core.tagline)} /> : null}

      {/* Additional Modules */}
      {visible.additional !== false ? (
        <section className="bg-danphe-bg-light py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(additional.heading)}</h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {additionalModules.map((m) => (
                <div
                  key={m.title}
                  className="flex h-full flex-col gap-6 rounded-xl border border-danphe-border bg-card py-6 shadow-sm"
                >
                  <div className="p-6">
                    <h3 className="mb-3 text-lg font-bold text-danphe-primary">{m.title}</h3>
                    <p className="text-sm leading-relaxed text-danphe-text-light">{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Find the Platform that is Right for You */}
      {visible.plans !== false ? (
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" aria-hidden />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(plansSection.heading)}</h2>
              {text(plansSection.subtitle) ? (
                <p className="mt-3 text-danphe-text-light">{text(plansSection.subtitle)}</p>
              ) : null}
            </div>
            <div className="grid gap-8 lg:grid-cols-2">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={
                    plan.highlight
                      ? "flex flex-col gap-6 rounded-xl border border-danphe-accent/50 bg-danphe-accent/5 py-6 shadow-sm"
                      : "flex flex-col gap-6 rounded-xl border border-danphe-border bg-card py-6 shadow-sm"
                  }
                >
                  <div className="p-6 sm:p-8">
                    <h3 className={`mb-6 text-xl font-bold ${plan.highlight ? "text-danphe-accent" : "text-danphe-primary"}`}>
                      {plan.name}
                    </h3>
                    <ul className={`space-y-3 ${plan.highlight ? "" : "max-h-96 overflow-y-auto pr-2 scrollbar-thin"}`}>
                      {plan.items.map((item) => (
                        <li key={item} className="flex gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                          <span className="text-sm text-danphe-text">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
