import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { DemoForm } from "@/components/pages/demo-form";
import { getPageContent } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("schedule-a-demo");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

export default async function ScheduleADemoPage() {
  // Hero and intro come from the Pages module (Schedule a Demo).
  const { sections: c, visible } = await getPageContent("schedule-a-demo");
  const hero = c.hero ?? {};
  const intro = c.intro ?? {};
  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4">
          {visible.intro !== false ? (
            <p className="mb-8 text-center text-danphe-text-light">{text(intro.text)}</p>
          ) : null}
          <DemoForm />
        </div>
      </section>
    </>
  );
}
