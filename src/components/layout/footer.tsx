import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import { SITE } from "@/data/site";
import { MODULES } from "@/data/modules";

const SOCIAL_ICONS = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube } as const;

const INFO_LINKS = [
  { label: "Schedule a Demo", href: "/schedule-a-demo" },
  { label: "Contact Us", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms-of-use" },
];

const SITE_MENU_LINKS = [
  { label: "Home", href: "/" },
  { label: "Our Solutions", href: "/solutions" },
  { label: "Our Clients", href: "/clients" },
  { label: "Schedule a Demo", href: "/schedule-a-demo" },
  { label: "Contact Us", href: "/contact" },
];

function FooterColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-heading mb-5 text-base font-semibold text-white">{children}</h3>
  );
}

function FooterUnderline() {
  return <div className="mb-5 h-0.5 w-8 bg-gradient-to-r from-danphe-accent to-transparent" />;
}

export function Footer() {
  return (
    <footer className="mt-auto bg-danphe-dark text-white" aria-label="Site footer">
      <div className="mx-auto max-w-7xl px-4 py-16 md:py-20 lg:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Site Menu */}
          <nav aria-label="Site menu">
            <FooterColumnTitle>Site Menu</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {SITE_MENU_LINKS.map((l) => (
                <li key={l.href + l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-white/60 transition-colors duration-200 hover:text-danphe-accent"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* HMIS with EMR Solutions */}
          <nav aria-label="HMIS with EMR solutions">
            <FooterColumnTitle>HMIS with EMR Solutions</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {MODULES.map((m) => (
                <li key={m.slug}>
                  <Link
                    href={`/solution/${m.slug}`}
                    className="text-sm text-white/60 transition-colors duration-200 hover:text-danphe-accent"
                  >
                    {m.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Info */}
          <nav aria-label="Information">
            <FooterColumnTitle>Info</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {INFO_LINKS.map((l) => (
                <li key={l.href + l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-white/60 transition-colors duration-200 hover:text-danphe-accent"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact Us */}
          <div>
            <FooterColumnTitle>Contact Us</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                <span className="text-sm text-white/60">{SITE.address}</span>
              </li>
              <li>
                <a
                  href={`tel:${SITE.phone}`}
                  className="flex items-start gap-3 text-sm text-white/60 transition-colors hover:text-danphe-accent"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                  <span>{SITE.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SITE.email}`}
                  className="flex items-start gap-3 text-sm text-white/60 transition-colors hover:text-danphe-accent"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                  <span>{SITE.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center gap-6 border-t border-white/10 pt-8 md:flex-row md:justify-between">
          <Link href="/" aria-label="Danphe Health home" className="shrink-0">
            <Image
              src="/images/brand/logo.png"
              alt="Danphe Health"
              width={235}
              height={88}
              style={{ width: "auto" }}
              className="h-10 w-auto brightness-0 invert"
            />
          </Link>
          <p className="text-center text-sm text-white/50">{SITE.copyright}</p>
          <div className="flex items-center gap-2">
            {SITE.socials.map((s) => {
              const Icon = SOCIAL_ICONS[s.icon];
              return (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 transition-colors duration-300 hover:bg-danphe-accent"
                >
                  <Icon className="h-4 w-4 text-white/75 transition-colors duration-300" aria-hidden />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </footer>
  );
}
