import type { Metadata } from "next";
import { Fragment } from "react";
import Image from "next/image";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { getPageContent, getTeamMembers } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("company");
}

interface StatItem {
  value: number;
  suffix: string;
  label: string;
}

interface CardItem {
  title: string;
  body: string;
}

interface SolutionGroup {
  title: string;
  intro: string;
  features: string[];
}

function lines(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
}
function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}
function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
function objs(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter((i): i is Record<string, unknown> => typeof i === "object" && i !== null) : [];
}

function SectionDivider() {
  return <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" />;
}

export default async function CompanyPage() {
  // All content comes from the database (editable in the admin Pages module).
  const [{ sections: c, visible }, team] = await Promise.all([getPageContent("company"), getTeamMembers()]);

  const hero = c.hero ?? {};
  const about = c.about ?? {};
  const choose = c.choose ?? {};
  const pillars = c.pillars ?? {};
  const teamSection = c.team ?? {};
  const solutions = c.solutions ?? {};
  const support = c.support ?? {};
  const cta = c.cta ?? {};

  const heroTitleLines = lines(hero.title);
  const stats = objs(pillars.stats).map((s) => ({
    value: num(s.value),
    suffix: text(s.suffix),
    label: text(s.label),
  })) as StatItem[];
  const chooseCards = objs(choose.cards).map((card) => ({
    title: text(card.title),
    body: text(card.body),
  })) as CardItem[];
  const solutionGroups = objs(solutions.groups).map((g) => ({
    title: text(g.title),
    intro: text(g.intro),
    features: lines(g.features),
  })) as SolutionGroup[];

  const ctaPrimary = { label: text(cta.primaryLabel), href: text(cta.primaryHref) };
  const ctaSecondary = { label: text(cta.secondaryLabel), href: text(cta.secondaryHref) };

  return (
    <>
      <PageHero
        title={heroTitleLines.length > 0 ? heroTitleLines.map((line, i) => <Fragment key={i}>{i > 0 ? <br className="hidden sm:block" /> : null}{line}</Fragment>) : null}
        subtitle={text(hero.subtitle)}
      />

      {/* About */}
      {visible.about !== false ? (
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal>
                <div className="mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
                <h2 className="mb-4 text-2xl font-bold text-danphe-primary sm:text-3xl">{text(about.heading)}</h2>
                {text(about.lead) ? (
                  <p className="mb-4 leading-relaxed text-danphe-text-light">{text(about.lead)}</p>
                ) : null}
                <p className="leading-relaxed text-danphe-text-light">{text(about.body)}</p>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="grid grid-cols-2 gap-4">
                  {text(about.image1) ? (
                    <Image
                      alt={text(about.image1Alt)}
                      src={text(about.image1)}
                      width={400}
                      height={300}
                      loading="lazy"
                      className="rounded-xl shadow-lg"
                    />
                  ) : null}
                  {text(about.image2) ? (
                    <Image
                      alt={text(about.image2Alt)}
                      src={text(about.image2)}
                      width={400}
                      height={300}
                      loading="lazy"
                      className="mt-8 rounded-xl shadow-lg"
                    />
                  ) : null}
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}

      {/* Choose Danphe For */}
      {visible.choose !== false && chooseCards.length > 0 ? (
        <section className="bg-danphe-bg-light py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <SectionDivider />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(choose.heading)}</h2>
              {text(choose.subtitle) ? <p className="mt-3 text-danphe-text-light">{text(choose.subtitle)}</p> : null}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {chooseCards.map((card, i) => (
                <Reveal key={card.title || i} delay={i * 0.08}>
                  <div className="h-full rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-shadow hover:shadow-lg">
                    <div className="p-6">
                      <h3 className="mb-3 text-lg font-bold text-danphe-primary">{card.title}</h3>
                      <p className="text-sm leading-relaxed text-danphe-text-light">{card.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Pillars of strength */}
      {visible.pillars !== false && stats.length > 0 ? (
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <SectionDivider />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(pillars.heading)}</h2>
              {text(pillars.subtitle) ? <p className="mt-3 text-danphe-text-light">{text(pillars.subtitle)}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {stats.map((p, i) => (
                <Reveal key={p.label || i} delay={i * 0.08}>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-danphe-accent sm:text-4xl">
                      {p.value}
                      {p.suffix}
                    </p>
                    <p className="mt-2 text-sm text-danphe-text-light">{p.label}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Team */}
      {visible.team !== false && team.length > 0 ? (
        <section className="bg-danphe-bg-light py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <SectionDivider />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(teamSection.heading)}</h2>
              {text(teamSection.subtitle) ? <p className="mt-3 text-danphe-text-light">{text(teamSection.subtitle)}</p> : null}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((member, i) => (
                <Reveal key={member.name + i} delay={i * 0.08}>
                  <div className="group h-full overflow-hidden rounded-xl border border-danphe-border bg-card py-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                    <div className="relative mx-auto mt-5 h-28 w-28 overflow-hidden rounded-full ring-3 ring-danphe-accent/20 ring-offset-2 transition-all duration-300 group-hover:ring-danphe-accent/50 sm:h-32 sm:w-32">
                      {member.photo ? (
                        <Image
                          alt={member.name}
                          src={member.photo}
                          fill
                          sizes="128px"
                          loading="lazy"
                          className="object-cover object-top"
                        />
                      ) : null}
                    </div>
                    <div className="p-4 pb-5">
                      <h3 className="text-sm font-bold text-danphe-primary sm:text-base">{member.name}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-line text-danphe-text-light sm:text-sm">
                        {member.role}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Solutions & services overview */}
      {visible.solutions !== false && solutionGroups.length > 0 ? (
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-12 text-center">
              <SectionDivider />
              <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">{text(solutions.heading)}</h2>
              {text(solutions.subtitle) ? <p className="mt-3 text-danphe-text-light">{text(solutions.subtitle)}</p> : null}
            </div>
            <div className="mb-12 space-y-12">
              {solutionGroups.map((group, gi) => (
                <Reveal key={group.title || gi} delay={gi * 0.05}>
                  <h3 className="mb-4 text-xl font-bold text-danphe-primary">{group.title}</h3>
                  <p className="mb-4 leading-relaxed text-danphe-text-light">{group.intro}</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {group.features.map((f) => (
                      <div key={f} className="flex items-center gap-2 rounded-lg bg-danphe-bg-light p-3">
                        <CheckIcon />
                        <span className="text-sm text-danphe-text">{f}</span>
                      </div>
                    ))}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Support services */}
      {visible.support !== false ? (
        <section className="bg-danphe-bg-light py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal>
                <div>
                  <div className="mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
                  <h2 className="mb-4 text-2xl font-bold text-danphe-primary sm:text-3xl">{text(support.heading)}</h2>
                  <p className="mb-6 leading-relaxed text-danphe-text-light">{text(support.body)}</p>
                  {text(support.lead) ? <p className="mb-6 font-medium text-danphe-primary">{text(support.lead)}</p> : null}
                  <ul className="space-y-3">
                    {lines(support.items).map((item) => (
                      <li key={item} className="flex gap-3">
                        <CheckIcon className="mt-0.5 h-5 w-5" />
                        <span className="leading-relaxed text-danphe-text">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <Reveal delay={0.15}>
                {text(support.image) ? (
                  <Image
                    alt={text(support.imageAlt)}
                    src={text(support.image)}
                    width={600}
                    height={450}
                    loading="lazy"
                    className="rounded-xl shadow-lg"
                  />
                ) : null}
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}

      {/* CTA */}
      {visible.cta !== false ? (
        <section className="relative overflow-hidden bg-gradient-to-br from-danphe-primary via-danphe-dark to-danphe-primary py-20 sm:py-28">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute -top-24 -left-24 h-72 w-72 animate-pulse rounded-full bg-danphe-accent/15 blur-3xl" />
            <div className="absolute -right-32 -bottom-32 h-96 w-96 animate-pulse rounded-full bg-danphe-primary-light/15 blur-3xl" />
          </div>
          <div className="relative mx-auto max-w-7xl px-4 text-center">
            <h2 className="mb-4 text-2xl font-bold text-white sm:text-3xl">{text(cta.heading)}</h2>
            <p className="mx-auto mb-8 max-w-2xl text-white/80 sm:text-lg">{text(cta.text)}</p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              {ctaPrimary.label && ctaPrimary.href ? (
                <a
                  href={ctaPrimary.href}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-danphe-primary px-6 text-sm font-medium text-white transition-all hover:bg-danphe-primary-light"
                >
                  {ctaPrimary.label}
                </a>
              ) : null}
              {ctaSecondary.label && ctaSecondary.href ? (
                <a
                  href={ctaSecondary.href}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/30 px-6 text-sm font-medium text-white transition-all hover:bg-white/10"
                >
                  {ctaSecondary.label}
                </a>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-4 w-4 shrink-0 text-danphe-accent"}
      aria-hidden="true"
    >
      <path d="M21.801 10A10 10 0 1 1 17 3.335" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}
