import Link from "next/link";
import { MapPin, Phone, Mail, Globe, ChevronRight, Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import { SITE, type SocialLink } from "@/data/site";

const SOCIAL_ICONS = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube } as const;

/** Admin-editable contact settings passed from the public layout. */
interface FooterSettings {
  address?: string;
  phoneDisplay?: string;
  phone?: string;
  email?: string;
  copyright?: string;
  socials?: SocialLink[];
}

const SITE_MENU_LINKS = [
  { label: "Company", href: "/company" },
  { label: "Our Clients", href: "/clients" },
  { label: "Career", href: "/careers" },
  { label: "News & Events", href: "/news-events" },
  { label: "Contact Us", href: "/contact" },
];

const SOLUTION_LINKS = [
  { label: "Patient Management", href: "/solution/patient-administration" },
  { label: "Materials (goods) Management", href: "/solution/inventory-management" },
  { label: "Revenue Management", href: "/solutions" },
  { label: "Hospital Employee Management (HR Management)", href: "/solutions" },
];

const INFO_LINKS = [
  { label: "FAQs", href: "/faqs" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

function FooterColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-heading mb-5 text-base font-semibold text-white">{children}</h3>
  );
}

function FooterUnderline() {
  return <div className="mb-5 h-0.5 w-8 bg-gradient-to-r from-danphe-accent to-transparent" />;
}

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-center gap-1 text-sm text-white/75 transition-all duration-300 hover:text-danphe-accent-light hover:pl-1"
      >
        <ChevronRight
          className="h-3 w-3 -ml-3.5 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:opacity-100"
          aria-hidden
        />
        {label}
      </Link>
    </li>
  );
}

export function Footer({ settings }: { settings?: FooterSettings }) {
  const address = settings?.address ?? SITE.address;
  const phoneDisplay = settings?.phoneDisplay ?? SITE.phoneDisplay;
  const email = settings?.email ?? SITE.email;
  const copyright = settings?.copyright ?? SITE.copyright;
  const socials: readonly SocialLink[] = settings?.socials ?? SITE.socials;
  return (
    <footer className="mt-auto bg-danphe-dark text-white" aria-label="Site footer">
      <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Site Menu */}
          <div>
            <FooterColumnTitle>Site Menu</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {SITE_MENU_LINKS.map((l) => (
                <FooterLink key={l.href + l.label} href={l.href} label={l.label} />
              ))}
            </ul>
          </div>

          {/* HMIS with EMR Solutions */}
          <div>
            <FooterColumnTitle>HMIS with EMR Solutions</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {SOLUTION_LINKS.map((l) => (
                <FooterLink key={l.label} href={l.href} label={l.label} />
              ))}
            </ul>
          </div>

          {/* Info */}
          <div>
            <FooterColumnTitle>Info</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-3">
              {INFO_LINKS.map((l) => (
                <FooterLink key={l.href + l.label} href={l.href} label={l.label} />
              ))}
            </ul>
          </div>

          {/* Contact Us */}
          <div>
            <FooterColumnTitle>Contact Us</FooterColumnTitle>
            <FooterUnderline />
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-danphe-accent-light" aria-hidden />
                <span className="text-sm text-white/75">{address}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-danphe-accent-light" aria-hidden />
                <span className="text-sm text-white/75">{phoneDisplay}</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-danphe-accent-light" aria-hidden />
                <a
                  href={`mailto:${email}`}
                  className="text-sm text-white/75 transition-colors hover:text-danphe-accent-light"
                >
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Globe className="h-4 w-4 shrink-0 text-danphe-accent-light" aria-hidden />
                <span className="text-sm text-white/75">Danphe Health</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-sm text-white/60">{copyright}</p>
            <div className="flex items-center gap-3">
              {socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.icon];
                // Dead links ("#") stay on-page instead of opening a blank tab.
                const external = s.href && s.href !== "#";
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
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
      </div>
    </footer>
  );
}
