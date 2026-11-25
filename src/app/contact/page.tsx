import type { Metadata } from "next";
import { Mail, Phone, MapPin, Headset, Handshake, Briefcase } from "lucide-react";
import { PageHero } from "@/components/shared/page-hero";
import { ContactForm } from "@/components/shared/contact-form";
import { SITE } from "@/data/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Danphe Health and Imark Digital Pvt. Ltd. in Kathmandu, Nepal. Sales enquiries, hospital technical support and business partnerships.",
  alternates: { canonical: "/contact" },
};

const CONTACT_CARDS = [
  {
    title: "For Sales Enquiry",
    icon: Briefcase,
    email: "yubraj.parajuli@danphecare.com",
    phone: "+977-9852088004",
  },
  {
    title: "For Hospital Technical Support",
    icon: Headset,
    email: "support@danphecare.com",
    phone: "+977-9802332018",
  },
  {
    title: "For Business Partner / Agent",
    icon: Handshake,
    email: "yubraj.parajuli@danphecare.com",
    phone: "+977-9852088004",
  },
];

export default function ContactPage() {
  return (
    <>
      <PageHero
        title="Contact Us"
        subtitle="Imark Digital Pvt. Ltd. Dillibazar, Kathmandu, Nepal — Email: info@danphehealth.com"
      />

      <section className="overflow-x-hidden bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          {/* Enquiry cards */}
          <div className="mb-12 grid gap-6 sm:grid-cols-3">
            {CONTACT_CARDS.map((card) => (
              <div
                key={card.title}
                className="flex h-full flex-col gap-6 rounded-xl border border-danphe-border bg-card py-6 text-center shadow-sm"
              >
                <div className="p-6">
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danphe-accent/10">
                      <card.icon className="h-6 w-6 text-danphe-accent" aria-hidden />
                    </div>
                  </div>
                  <h3 className="mb-4 font-bold text-danphe-primary">{card.title}</h3>
                  <div className="space-y-3 text-sm">
                    <a
                      href={`mailto:${card.email}`}
                      className="flex items-center justify-center gap-2 text-danphe-text-light transition-colors hover:text-danphe-accent"
                    >
                      <Mail className="h-4 w-4" aria-hidden />
                      {card.email}
                    </a>
                    <a
                      href={`tel:${card.phone.replace(/-/g, "")}`}
                      className="flex items-center justify-center gap-2 text-danphe-text-light transition-colors hover:text-danphe-accent"
                    >
                      <Phone className="h-4 w-4" aria-hidden />
                      {card.phone}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Contact info row */}
          <div className="mb-12 flex flex-wrap justify-center gap-8 text-sm text-danphe-text-light">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-danphe-accent" aria-hidden />
              <span>{SITE.phoneDisplay}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-danphe-accent" aria-hidden />
              <a href={`mailto:${SITE.email}`} className="transition-colors hover:text-danphe-accent">
                {SITE.email}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-danphe-accent" aria-hidden />
              <span>Imark Digital Pvt. Ltd. Dillibazar, Kathmandu, Nepal</span>
            </div>
          </div>

          {/* Form + map */}
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <ContactForm />
            <div className="h-full min-h-[400px] overflow-hidden rounded-3xl border border-danphe-border/30 shadow-premium-lg">
              <iframe
                src={SITE.mapEmbed}
                width="100%"
                height="100%"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Danphe Health Office Location"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
