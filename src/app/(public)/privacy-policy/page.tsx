import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { LegalSection, LegalBullet, LegalP } from "@/components/shared/legal-blocks";
import { getPageContent } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("privacy-policy");
}

function lines(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
}
function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

interface PolicySection {
  title: string;
  paragraphs: string[];
  bullets: string[];
}

export default async function PrivacyPolicyPage() {
  // Legal copy comes from the Pages module (Privacy Policy).
  const { sections: c, visible } = await getPageContent("privacy-policy");
  const hero = c.hero ?? {};
  const intro = c.intro ?? {};
  const sectionsData = c.sections ?? {};
  const closing = c.closing ?? {};

  const policySections: PolicySection[] = Array.isArray(sectionsData.sections)
    ? (sectionsData.sections as Record<string, unknown>[])
        .map((s) => ({
          title: text(s.title),
          paragraphs: lines(s.paragraphs),
          bullets: lines(s.bullets),
        }))
        .filter((s) => s.title !== "" || s.paragraphs.length > 0 || s.bullets.length > 0)
    : [];

  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="space-y-10 leading-relaxed text-danphe-text">
            {visible.intro !== false
              ? lines(intro.paragraphs).map((p, i) => <p key={`intro-${i}`}>{p}</p>)
              : null}

            {visible.sections !== false
              ? policySections.map((section, si) => (
                  <LegalSection key={section.title || si} title={section.title}>
                    {section.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    {section.bullets.map((b, i) => (
                      <LegalBullet key={i}>{b}</LegalBullet>
                    ))}
                  </LegalSection>
                ))
              : null}

            {visible.closing !== false && text(closing.text) ? <p>{text(closing.text)}</p> : null}
          </div>
        </div>
      </section>
    </>
  );
}
