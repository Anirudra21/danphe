import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { JsonLd } from "@/components/shared/json-ld";
import { getPageContent, getNewsPosts, getSettings } from "@/lib/content";
import { buildPageMetadata, newsArticleJsonLd, getGlobalSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("news-events");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function formatDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00Z`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
  }
  return raw;
}

export default async function NewsEventsPage() {
  // Hero and labels come from the Pages module (News & Events); the posts
  // come from the News Posts tab of the same module.
  const [{ sections: c, visible }, posts, settings, globalSeo] = await Promise.all([
    getPageContent("news-events"),
    getNewsPosts(),
    getSettings(),
    getGlobalSeo(),
  ]);

  const hero = c.hero ?? {};
  const postedInLabel = text(hero.postedInLabel) || "Posted in:";
  const postedByLabel = text(hero.postedByLabel) || "Posted by:";

  return (
    <>
      <PageHero title={text(hero.title)} subtitle={text(hero.subtitle)} />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-8 sm:grid-cols-2">
            {posts.map((item, i) => {
              const linkProps = item.link
                ? { href: item.link, target: "_blank" as const, rel: "noopener noreferrer" }
                : undefined;
              const card = (
                <article className="h-full overflow-hidden rounded-xl border border-danphe-border bg-card py-0 shadow-sm transition-shadow hover:shadow-lg">
                  {item.image ? (
                    <div className="relative aspect-[16/9]">
                      <Image
                        alt={item.imageAlt || item.title}
                        src={item.image}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
                        loading="lazy"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="p-6">
                    <div className="mb-3 flex items-center gap-3 text-xs text-danphe-text-light">
                      <span>
                        {postedInLabel} {formatDate(item.date)}
                      </span>
                      {item.author ? (
                        <>
                          <span aria-hidden>·</span>
                          <span>
                            {postedByLabel} {item.author}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <h2 className="mb-3 line-clamp-2 text-lg font-bold text-danphe-primary">{item.title}</h2>
                    <p className="line-clamp-3 text-sm leading-relaxed text-danphe-text-light">{item.excerpt}</p>
                  </div>
                </article>
              );
              return (
                <Reveal key={item.title + i} delay={i * 0.08}>
                  {linkProps ? <a {...linkProps} className="block h-full">{card}</a> : card}
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {globalSeo.structuredData && visible.hero !== false ? (
        <JsonLd
          data={posts.map((p) =>
            newsArticleJsonLd(
              {
                title: p.title,
                excerpt: p.excerpt,
                image: p.image,
                date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : "",
                author: p.author,
                link: p.link || undefined,
              },
              settings.url
            )
          )}
        />
      ) : null}
    </>
  );
}
