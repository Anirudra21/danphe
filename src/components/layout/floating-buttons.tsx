"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ChevronUp,
  MessageCircle,
  Menu,
  X,
  Building2,
  Layers,
  Users,
  Briefcase,
  Newspaper,
  Phone,
} from "lucide-react";

const CIRCUMFERENCE = 2 * Math.PI * 18; // r = 18

const QUICK_LINKS = [
  { label: "Company", icon: Building2, href: "/company" },
  { label: "Our Solution", icon: Layers, href: "/solutions" },
  { label: "Our Clients", icon: Users, href: "/clients" },
  { label: "Career", icon: Briefcase, href: "/careers" },
  { label: "News & Events", icon: Newspaper, href: "/news-events" },
  { label: "Danphe Community", icon: MessageCircle, href: "/danphe-community" },
  { label: "Contact Us", icon: Phone, href: "/contact" },
];

/** Floating widgets matching the reference site:
 *  - contact chat button (bottom-left)
 *  - scroll-to-top with progress ring (bottom-right)
 *  - expandable quick navigation rail (right side, desktop only)
 */
export function FloatingButtons() {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [quickOpen, setQuickOpen] = useState(false);

  const onScroll = useCallback(() => {
    const y = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    setVisible(y > 400);
    setProgress(Math.min(total > 0 ? (y / total) * 100 : 100, 100));
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    const raf = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [onScroll]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });

  return (
    <>
      {/* Contact chat button (bottom-left) */}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: 16 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-6 left-6 z-40"
          >
            <Link
              aria-label="Contact Us"
              href="/contact"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-danphe-accent text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light hover:shadow-lg"
            >
              <span className="absolute inset-0 animate-ping rounded-full bg-danphe-accent opacity-20" aria-hidden />
              <MessageCircle className="relative h-5 w-5" aria-hidden />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scroll-to-top with progress ring (bottom-right) */}
      <AnimatePresence>
        {visible && (
          <motion.button
            initial={reduced ? undefined : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: 16 }}
            transition={{ duration: 0.3 }}
            aria-label="Scroll to top"
            onClick={scrollTop}
            type="button"
            className="glass fixed right-6 bottom-6 z-40 flex h-11 w-11 items-center justify-center rounded-full shadow-premium"
          >
            <svg className="absolute inset-0 h-11 w-11 -rotate-90" viewBox="0 0 44 44" fill="none" aria-hidden>
              <circle cx="22" cy="22" r="18" stroke="currentColor" strokeWidth="2" className="text-white/20" />
              <circle
                cx="22"
                cy="22"
                r="18"
                stroke="#0d9488"
                strokeWidth="2"
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress / 100)}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.15s ease-out" }}
              />
            </svg>
            <ChevronUp className="relative h-4 w-4 text-danphe-primary" aria-hidden />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Quick navigation rail (desktop only) */}
      <div
        className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-end gap-2 lg:flex"
        role="navigation"
        aria-label="Quick navigation"
      >
        <AnimatePresence>
          {quickOpen &&
            QUICK_LINKS.map((link, i) => (
              <motion.div
                key={link.label}
                initial={reduced ? undefined : { opacity: 0, x: 30, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, x: 30, scale: 0.95 }}
                transition={{ duration: 0.25, delay: quickOpen ? (QUICK_LINKS.length - 1 - i) * 0.04 : 0 }}
              >
                <Link
                  aria-label={link.label}
                  href={link.href}
                  className="group relative flex items-center gap-2.5 rounded-full border border-gray-200/80 bg-white/95 px-4 py-2.5 whitespace-nowrap shadow-[0_1px_3px_rgba(0,0,0,0.06),0_4px_12px_rgba(0,0,0,0.04)] backdrop-blur-xl transition-all duration-300 hover:border-cyan-300/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.12),0_4px_16px_rgba(0,0,0,0.08)] focus-visible:ring-2 focus-visible:ring-cyan-400/50 focus-visible:outline-none"
                >
                  <span
                    className="absolute top-1/2 left-0 h-0 w-[2.5px] -translate-y-1/2 rounded-full bg-cyan-400 transition-all duration-300 group-hover:h-5"
                    aria-hidden
                  />
                  <link.icon
                    className="h-4 w-4 text-cyan-500/70 transition-colors duration-300 group-hover:text-cyan-500"
                    aria-hidden
                  />
                  <span className="text-[13px] font-medium text-gray-700 transition-colors duration-300 group-hover:text-gray-900">
                    {link.label}
                  </span>
                </Link>
              </motion.div>
            ))}
        </AnimatePresence>
        <button
          type="button"
          className="group relative flex h-12 w-12 items-center justify-center rounded-full border border-cyan-500/30 bg-[#0a1628]/95 shadow-[0_0_20px_rgba(6,182,212,0.12),0_4px_20px_rgba(0,0,0,0.3)] backdrop-blur-xl transition-all duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_30px_rgba(6,182,212,0.2),0_4px_25px_rgba(0,0,0,0.4)] focus-visible:ring-2 focus-visible:ring-cyan-400/50 focus-visible:outline-none"
          aria-label={quickOpen ? "Close quick navigation" : "Open quick navigation"}
          aria-expanded={quickOpen}
          tabIndex={0}
          onClick={() => setQuickOpen((v) => !v)}
        >
          <span
            className="pointer-events-none absolute inset-0 rounded-full border border-cyan-400/10 transition-all duration-500 group-hover:border-cyan-400/20"
            aria-hidden
          />
          <span
            className="pointer-events-none absolute -inset-0.5 rounded-full bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            aria-hidden
          />
          <span className="text-cyan-400">
            {quickOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </span>
        </button>
      </div>
    </>
  );
}
