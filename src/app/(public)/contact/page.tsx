import type { Metadata } from "next";
import { Mail, Phone, MapPin } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { ContactForm } from "@/components/shared/contact-form";
import { JsonLd } from "@/components/shared/json-ld";
import { getSettings, getPageContent } from "@/lib/content";
import { buildPageMetadata, contactPageJsonLd, getGlobalSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("contact");
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

interface ContactCard {
  title: string;
  email: string;
  phone: string;
}

export default async function ContactPage() {
  // Hero and enquiry cards come from the Pages module (Contact); the address,
  // email, map and info row come from Site Settings.
  const [settings, { sections: c, visible }, globalSeo] = await Promise.all([
    getSettings(),
    getPageContent("contact"),
    getGlobalSeo(),
  ]);

  const hero = c.hero ?? {};
  const cardsSection = c.cards ?? {};
  const mapSection = c.map ?? {};

  const cards: ContactCard[] = Array.isArray(cardsSection.cards)
    ? (cardsSection.cards as Record<string, unknown>[])
        .map((card) => ({
          title: text(card.title),
          email: text(card.email),
          phone: text(card.phone),
        }))
        .filter((card) => card.title !== "")
    : [];

  return (
    <>
      <PageHero
        title={text(hero.title)}
        subtitle={
          <>
            {settings.address}
            <br />
            {text(hero.emailPrefix) || "Email:"} {settings.email}
          </>
        }
      />

      <section className="overflow-x-hidden bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          {/* Enquiry cards */}
          {visible.cards !== false && cards.length > 0 ? (
            <div className="mb-12 grid gap-6 sm:grid-cols-3">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="flex h-full flex-col gap-6 rounded-xl border border-danphe-border bg-card py-6 text-center shadow-sm"
                >
                  <div className="p-6">
                    <h3 className="mb-4 font-bold text-danphe-primary">{card.title}</h3>
                    <div className="space-y-3 text-sm">
                      {card.email ? (
                        <a
                          href={`mailto:${card.email}`}
                          className="flex items-center justify-center gap-2 text-danphe-text-light transition-colors hover:text-danphe-accent"
                        >
                          <Mail className="h-4 w-4" aria-hidden />
                          {card.email}
                        </a>
                      ) : null}
                      {card.phone ? (
                        <a
                          href={`tel:${card.phone.replace(/-/g, "")}`}
                          className="flex items-center justify-center gap-2 text-danphe-text-light transition-colors hover:text-danphe-accent"
                        >
                          <Phone className="h-4 w-4" aria-hidden />
                          {card.phone}
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Contact info row */}
          <div className="mb-12 flex flex-wrap justify-center gap-8 text-sm text-danphe-text-light">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-danphe-accent" aria-hidden />
              <span>{settings.phoneDisplay}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-danphe-accent" aria-hidden />
              <a href={`mailto:${settings.email}`} className="transition-colors hover:text-danphe-accent">
                {settings.email}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-danphe-accent" aria-hidden />
              <span>{settings.address}</span>
            </div>
          </div>

          {/* Form + map */}
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <ContactForm requiredMarks />
            <div className="h-full min-h-[400px] overflow-hidden rounded-3xl border border-danphe-border/30 shadow-premium-lg">
              <iframe
                src={settings.mapEmbed}
                width="100%"
                height="100%"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title={text(mapSection.mapTitle) || "Danphe Health Office Location"}
              />
            </div>
          </div>
        </div>
      </section>

      {globalSeo.structuredData ? (
        <JsonLd
          data={contactPageJsonLd({
            name: `${settings.name} — Contact Us`,
            url: `${settings.url.replace(/\/$/, "")}/contact`,
            phone: settings.phone,
            email: settings.email,
          })}
        />
      ) : null}
    </>
  );
}
