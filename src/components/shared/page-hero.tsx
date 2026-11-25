"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";

interface PageHeroProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** optional CTA */
  cta?: boolean;
  children?: React.ReactNode;
}

/** Shared dark gradient hero for inner pages. */
export function PageHero({ title, subtitle, cta, children }: PageHeroProps) {
  const reduced = useReducedMotion();
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-danphe-primary via-danphe-dark to-danphe-primary py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-24 -left-24 h-72 w-72 animate-pulse rounded-full bg-danphe-accent/15 blur-3xl" />
        <div className="absolute -right-32 -bottom-32 h-96 w-96 animate-pulse rounded-full bg-danphe-primary-light/15 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 text-center">
        <motion.div
          className="mx-auto mb-6 h-1 w-16 rounded-full bg-danphe-accent"
          initial={reduced ? undefined : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6 }}
          style={{ transformOrigin: "center" }}
        />
        <motion.h1
          className="mb-4 text-3xl font-bold text-white sm:text-4xl lg:text-5xl"
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p
            className="mx-auto mb-8 max-w-2xl text-white/80 sm:text-lg"
            initial={reduced ? undefined : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {subtitle}
          </motion.p>
        )}
        {cta && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <Link
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-danphe-accent px-6 text-sm font-medium text-white transition-all hover:bg-danphe-accent-light"
              href="/schedule-a-demo"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden />
              Schedule a Demo
            </Link>
          </motion.div>
        )}
        {children}
      </div>
    </section>
  );
}
