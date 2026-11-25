"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Phone, Facebook, Instagram, Menu, X, ArrowRight } from "lucide-react";
import { NAV_LINKS, SITE } from "@/data/site";
import { MODULES } from "@/data/modules";

function SocialLinks({ light }: { light?: boolean }) {
  const cls = light ? "text-white/70 hover:text-white" : "text-danphe-text-light hover:text-danphe-accent";
  return (
    <div className="flex items-center gap-2">
      {SITE.socials.slice(0, 2).map((s) => (
        <a
          key={s.label}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.label}
          className={`transition-colors ${cls}`}
        >
          {s.icon === "facebook" ? <Facebook className="h-4 w-4" aria-hidden /> : <Instagram className="h-4 w-4" aria-hidden />}
        </a>
      ))}
    </div>
  );
}

export function Header() {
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

  const topBarText = atTop && !scrolled ? "text-white/70 hover:text-white" : "text-danphe-text-light hover:text-danphe-accent";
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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 lg:px-6">
          <Link href="/" aria-label="Danphe Health Home">
            <Image
              src="/images/brand/logo.png"
              alt="Danphe Health Logo"
              width={235}
              height={88}
              priority
              style={{ width: "auto" }}
              className={`h-10 w-auto transition-all duration-300 lg:h-11 ${
                atTop && !scrolled ? "brightness-0 invert" : ""
              }`}
            />
          </Link>

          {/* Desktop menu links */}
          <div className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    atTop && !scrolled
                      ? active
                        ? "text-white"
                        : "text-white/70 hover:text-white"
                      : active
                        ? "text-danphe-primary"
                        : "text-danphe-text-light hover:text-danphe-accent"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Utility items */}
          <div className="hidden items-center gap-4 xl:flex">
            <a href={`mailto:${SITE.email}`} className={`hidden items-center gap-1.5 text-sm transition-colors 2xl:flex ${topBarText}`} aria-label="Email Danphe Health">
              <Mail className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden 2xl:inline">{SITE.email}</span>
            </a>
            <a href={`tel:${SITE.phone}`} className={`flex items-center gap-1.5 text-sm transition-colors ${topBarText}`} aria-label="Call Danphe Health">
              <Phone className="h-3.5 w-3.5" aria-hidden />
              <span>{SITE.phoneDisplay}</span>
            </a>
            <div className={`h-5 w-px transition-colors duration-300 ${atTop && !scrolled ? "bg-white/20" : "bg-danphe-border"}`} />
            <SocialLinks light={atTop && !scrolled} />
            <Link
              className="rounded-full bg-danphe-accent px-5 py-2.5 text-sm font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light hover:shadow-lg"
              href="/schedule-a-demo"
            >
              Schedule a Demo
            </Link>
          </div>

          {/* Mobile / tablet: demo button + hamburger */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              className="rounded-full bg-danphe-accent px-4 py-2 text-xs font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light sm:text-sm"
              href="/schedule-a-demo"
            >
              Schedule a Demo
            </Link>
            <button
              ref={menuButtonRef}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                atTop && !scrolled ? "text-white hover:bg-white/10" : "text-danphe-primary hover:bg-danphe-bg-alt"
              }`}
              type="button"
            >
              {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 z-[70] flex h-dvh w-80 max-w-[85vw] flex-col overflow-y-auto border-none bg-danphe-dark p-0 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <Image
                src="/images/brand/logo.png"
                alt="Danphe Health"
                width={235}
                height={88}
                style={{ width: "auto" }}
                className="h-9 w-auto brightness-0 invert"
              />
              <button
                aria-label="Close menu"
                onClick={() => {
                  setOpen(false);
                  menuButtonRef.current?.focus();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                type="button"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <nav className="flex flex-col gap-1 p-4" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-lg px-4 py-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="px-4 pb-2">
              <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                HMIS with EMR Solutions
              </p>
              {MODULES.map((m) => (
                <Link
                  key={m.slug}
                  href={`/solution/${m.slug}`}
                  className="flex items-center justify-between rounded-lg px-4 py-2 text-xs text-white/60 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <span>{m.title}</span>
                  <ArrowRight className="h-3 w-3 opacity-50" aria-hidden />
                </Link>
              ))}
            </div>
            <div className="mt-auto space-y-3 border-t border-white/10 p-4">
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 text-sm text-white/70 hover:text-white">
                <Mail className="h-4 w-4" aria-hidden /> {SITE.email}
              </a>
              <a href={`tel:${SITE.phone}`} className="flex items-center gap-2 text-sm text-white/70 hover:text-white">
                <Phone className="h-4 w-4" aria-hidden /> {SITE.phoneDisplay}
              </a>
              <div className="flex items-center gap-3 pt-2">
                <SocialLinks light />
              </div>
              <Link
                href="/schedule-a-demo"
                className="mt-2 block rounded-full bg-danphe-accent px-5 py-3 text-center text-sm font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light"
              >
                Schedule a Demo
              </Link>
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
