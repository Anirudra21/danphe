import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { ModuleGrid } from "@/components/solutions/module-grid";
import { getAdditionalModules, getModules, getPlans } from "@/lib/content";

export const metadata: Metadata = {
  title: "Solutions — HIMS with EMR Modules",
  description:
    "Explore Danphe Health HIMS modules: Patient Administration, OPD, IPD, OT, SSF, Pathology, Pharmacy, Inventory and Queue Management — plus radiology, finance, HR, emergency, telehealth and insurance modules.",
  alternates: { canonical: "/solutions" },
};

export default async function SolutionsPage() {
  // Modules, additional modules and plans come from the database (editable
  // in the admin); static data is the fallback.
  const [modules, additionalModules, plans] = await Promise.all([
    getModules(),
    getAdditionalModules(),
    getPlans(),
  ]);
  return (
    <>
      <PageHero
        title="Unleash Efficiency with Our HIMS Modules!"
        subtitle="Discover streamlined healthcare finances with our revolutionary HIMS billing modules—ensuring precision, efficiency, and compliance for healthcare providers."
        cta
      />

      {/* Explore our HIMS Module */}
      <ModuleGrid modules={modules} />

      {/* Additional Modules */}
      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Additional Modules</h2>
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

      {/* Find the Platform that is Right for You */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" aria-hidden />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">
              Find the Platform that is Right for You
            </h2>
            <p className="mt-3 text-danphe-text-light">
              Align it with your audience, content, and goals for maximum impact and growth.
            </p>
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
    </>
  );
}
