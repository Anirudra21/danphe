"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Phone, Facebook, Instagram, Linkedin, Youtube, Menu, X } from "lucide-react";
import { DRAWER_LINKS, SITE, type SocialLink } from "@/data/site";

const SOCIAL_ICONS = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube } as const;

/** Admin-editable contact/social settings passed from the public layout. */
interface HeaderSettings {
  email?: string;
  phone?: string;
  phoneDisplay?: string;
  socials?: SocialLink[];
  logo?: string;
}

function SocialLinks({ socials, light }: { socials: readonly SocialLink[]; light?: boolean }) {
  const cls = light ? "text-white/70 hover:text-white" : "text-danphe-text-light hover:text-danphe-accent";
  return (
    <div className="flex items-center gap-2">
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
            className={`transition-colors ${cls}`}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </a>
        );
      })}
    </div>
  );
}

export function Header({ settings }: { settings?: HeaderSettings }) {
  const email = settings?.email ?? SITE.email;
  const phone = settings?.phone ?? SITE.phone;
  const phoneDisplay = settings?.phoneDisplay ?? SITE.phoneDisplay;
  const socials: readonly SocialLink[] = settings?.socials ?? SITE.socials;
  const logo = settings?.logo || "/images/brand/logo.png";
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const onScroll = useCallback(() => {
    const y = window.scrollY;
    setScrolled(y > 10);
    setAtTop(y < 500);
    const total = document.documentElement.scrollHeight - window.innerHeight;
    setProgress(total > 0 ? Math.min((y / total) * 100, 100) : 0);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    const raf = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [onScroll]);

  // Close the drawer when the route changes (adjust state during render)
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  // Close drawer on Escape + trap focus while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key === "Tab") {
        const focusables = drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])'
        );
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const first = drawerRef.current?.querySelector<HTMLElement>("a[href]");
    first?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const onDark = atTop && !scrolled;
  const topBarText = onDark ? "text-white/70 hover:text-white" : "text-danphe-text-light hover:text-danphe-accent";
  const navBg = scrolled ? "glass shadow-lg shadow-black/5" : "bg-transparent";

  return (
    <header className="fixed top-0 z-50 w-full transition-all duration-500">
      {/* Scroll progress bar */}
      <div className="absolute top-0 left-0 z-[60] h-[2px] w-full bg-transparent">
        <div
          className="h-full bg-danphe-accent transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <nav className={`transition-all duration-500 ${navBg}`} aria-label="Main navigation">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-6">
          <Link href="/" aria-label="Danphe Health Home">
            <Image
              src={logo}
              alt="Danphe Health Logo"
              width={235}
              height={88}
              priority
              style={{ width: "auto" }}
              className={`h-10 w-auto transition-all duration-300 lg:h-11 ${
                onDark ? "brightness-0 invert" : ""
              }`}
            />
          </Link>

          {/* Desktop utility bar (email, phone, socials, CTA) */}
          <div className="hidden items-center gap-4 lg:flex">
            <a
              href={`mailto:${email}`}
              className={`flex items-center gap-1.5 text-sm transition-colors ${topBarText}`}
              aria-label="Email Danphe Health"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden />
              <span>{email}</span>
            </a>
            <a
              href={`tel:${phone}`}
              className={`flex items-center gap-1.5 text-sm transition-colors ${topBarText}`}
              aria-label="Call Danphe Health"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden />
              <span>{phoneDisplay}</span>
            </a>
            <div className={`h-5 w-px transition-colors duration-300 ${onDark ? "bg-white/20" : "bg-danphe-border"}`} />
            <SocialLinks socials={socials} light={onDark} />
            <Link
              className="rounded-full bg-danphe-accent px-5 py-2.5 text-sm font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light hover:shadow-lg"
              href="/schedule-a-demo"
            >
              Schedule a Demo
            </Link>
          </div>

          {/* Mobile / tablet: hamburger only (as on the reference site) */}
          <button
            ref={menuButtonRef}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors lg:hidden ${
              onDark || open ? "text-white hover:bg-white/10" : "text-danphe-primary hover:bg-danphe-bg-alt"
            }`}
            type="button"
          >
            {open ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed inset-y-0 right-0 z-[70] flex h-full w-80 max-w-[85vw] flex-col border-none bg-danphe-dark p-0 text-white shadow-lg"
          >
            <h2 className="sr-only">Navigation Menu</h2>
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-white/10 p-5">
                <Link href="/" aria-label="Danphe Health Home">
                  <Image
                    src={logo}
                    alt="Danphe Health Logo"
                    width={235}
                    height={88}
                    style={{ width: "auto" }}
                    className="h-9 w-auto brightness-0 invert"
                  />
                </Link>
                <button
                  aria-label="Close menu"
                  onClick={() => {
                    setOpen(false);
                    menuButtonRef.current?.focus();
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  type="button"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto p-5" aria-label="Mobile navigation">
                <div className="flex flex-col gap-1">
                  {DRAWER_LINKS.map((link, i) => (
                    <motion.div
                      key={link.href + link.label}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + i * 0.04, duration: 0.3, ease: "easeOut" }}
                    >
                      <Link
                        href={link.href}
                        className="rounded-lg px-4 py-3 text-sm font-medium text-white/80 transition-all hover:bg-white/10 hover:text-white hover:pl-5"
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </nav>

              <div className="border-t border-white/10 p-5">
                <div className="mb-4 flex flex-col gap-2 text-sm text-white/60">
                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-2 transition-colors hover:text-danphe-accent-light"
                  >
                    <Mail className="h-4 w-4" aria-hidden /> {email}
                  </a>
                  <a
                    href={`tel:${phone}`}
                    className="flex items-center gap-2 transition-colors hover:text-danphe-accent-light"
                  >
                    <Phone className="h-4 w-4" aria-hidden /> {phoneDisplay}
                  </a>
                </div>
                <div className="mb-4 flex items-center gap-3">
                  <SocialLinks socials={socials} light />
                </div>
                <Link
                  href="/schedule-a-demo"
                  className="block rounded-full bg-danphe-accent px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-danphe-accent-light"
                >
                  Schedule a Demo
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drawer backdrop */}
      <AnimatePresence>
        {open && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-sm lg:hidden"
            tabIndex={-1}
          />
        )}
      </AnimatePresence>
    </header>
  );
}
