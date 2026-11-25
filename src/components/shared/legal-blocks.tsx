"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Shared building blocks for legal pages (privacy / terms), matching the reference layout. */

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="space-y-4"
      initial={reduced ? undefined : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5 }}
    >
      <h2 className="font-heading text-xl font-bold text-danphe-primary sm:text-2xl">{title}</h2>
      {children}
    </motion.div>
  );
}

export function LegalBullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

export function LegalP({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <p>
      {label ? <strong className="font-semibold">{label} </strong> : null}
      {children}
    </p>
  );
}
