import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { LegalSection, LegalP } from "@/components/shared/legal-blocks";
import { getPageContent } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("terms-and-conditions");
}

function lines(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
}
function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function TermsAndConditionsPage() {
  // Legal copy comes from the Pages module (Terms & Conditions).
  const { sections: c, visible } = await getPageContent("terms-and-conditions");
  const hero = c.hero ?? {};
  const body = c.body ?? {};

  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="space-y-10 leading-relaxed text-danphe-text">
            {visible.body !== false ? (
              <LegalSection title={text(body.sectionTitle)}>
                {lines(body.paragraphs).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {lines(body.leadIn).map((p, i) => (
                  <p key={`lead-${i}`}>{p}</p>
                ))}
                {lines(body.bullets).length > 0 ? (
                  <ul className="list-none space-y-3 pl-0">
                    {lines(body.bullets).map((b, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {text(body.closingLabel) || text(body.closingText) ? (
                  <LegalP label={text(body.closingLabel)}>{text(body.closingText)}</LegalP>
                ) : null}
              </LegalSection>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
