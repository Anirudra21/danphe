import type { Metadata } from "next";
import { Mail, ArrowRight, Building2, MapPin, Briefcase } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { getPageContent, getJobOpenings } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("careers");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function CareersPage() {
  // Content comes from the database (Pages module → Careers); jobs come from
  // the Job Openings tab of the same module.
  const [{ sections: c, visible }, jobs] = await Promise.all([getPageContent("careers"), getJobOpenings()]);

  const hero = c.hero ?? {};
  const intro = c.intro ?? {};
  const positions = c.positions ?? {};

  const contactEmail = text(intro.contactEmail);
  const primary = { label: text(intro.primaryLabel), href: text(intro.primaryHref) };
  const secondary = { label: text(intro.secondaryLabel), href: text(intro.secondaryHref) };
  const applyEmail = text(positions.applyEmail);
  const applyLabel = text(positions.applyLabel);

  return (
    <>
      <PageHero
        title={text(hero.title)}
        subtitle={
          text(hero.subtitle) ? (
            <span className="text-2xl font-medium text-danphe-accent-light sm:text-3xl">{text(hero.subtitle)}</span>
          ) : null
        }
      />

      {visible.intro !== false ? (
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal>
                <div>
                  <p className="mb-6 leading-relaxed text-danphe-text">{text(intro.p1)}</p>
                  <p className="mb-8 leading-relaxed text-danphe-text-light">
                    {text(intro.p2)}
                    {contactEmail ? (
                      <>
                        {" "}
                        <a href={`mailto:${contactEmail}`} className="font-medium text-danphe-accent hover:underline">
                          {contactEmail}
                        </a>
                      </>
                    ) : null}
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    {primary.label && primary.href ? (
                      <a
                        href={primary.href}
                        className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-danphe-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light"
                      >
                        <Mail className="mr-2 h-4 w-4" aria-hidden />
                        {primary.label}
                      </a>
                    ) : null}
                    {secondary.label && secondary.href ? (
                      <a
                        href={secondary.href}
                        className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-danphe-border px-4 py-2 text-sm font-medium text-danphe-primary transition-all hover:bg-danphe-bg-alt"
                      >
                        {secondary.label}
                        <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
                      </a>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}

      {visible.positions !== false && jobs.length > 0 ? (
        <section className="bg-danphe-bg-light py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(positions.heading)}</h2>
              {text(positions.subtitle) ? <p className="mt-3 text-danphe-text-light">{text(positions.subtitle)}</p> : null}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job, i) => (
                <Reveal key={job.title + i} delay={i * 0.08}>
                  <div className="h-full rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-shadow hover:shadow-lg">
                    <div className="p-6">
                      <h3 className="mb-4 text-lg font-bold text-danphe-primary">{job.title}</h3>
                      <div className="mb-4 space-y-2 text-sm text-danphe-text-light">
                        {job.department ? (
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                            <span>{job.department}</span>
                          </div>
                        ) : null}
                        {job.location ? (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                            <span>{job.location}</span>
                          </div>
                        ) : null}
                        {job.type ? (
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                            <span>{job.type}</span>
                          </div>
                        ) : null}
                      </div>
                      <p className="mb-5 text-sm leading-relaxed text-danphe-text-light">{job.description}</p>
                      <a
                        href={`mailto:${job.email || applyEmail}?subject=${encodeURIComponent(`Application for ${job.title}`)}`}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-danphe-primary px-3 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light"
                      >
                        {applyLabel}
                      </a>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
