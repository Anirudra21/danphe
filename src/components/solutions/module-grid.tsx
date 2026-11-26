"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MODULES, type Module } from "@/data/modules";

/** Grid of the nine core HIMS module cards with staggered reveal. */
export function ModuleGrid({
  modules,
  heading,
  tagline,
}: {
  modules?: Module[];
  heading?: string;
  tagline?: string;
}) {
  const reduced = useReducedMotion();
  const LIST = modules ?? MODULES;
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-12 text-center">
          <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" aria-hidden />
          <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">
            {heading || "Explore our HIMS Module"}
          </h2>
          <p className="mt-3 text-danphe-text-light">{tagline || "Precision in Healthcare Information Management"}</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LIST.map((m, i) => (
            <motion.div
              key={m.slug}
              initial={reduced ? undefined : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
            >
              <div className="group flex h-full flex-col gap-6 overflow-hidden rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-all duration-300 hover:shadow-lg">
                <div className="p-6">
                  <div className="mb-4 flex items-center gap-3">
                    <Image
                      src={m.icon}
                      alt={m.title}
                      loading="lazy"
                      width={32}
                      height={32}
                      className="h-8 w-8"
                    />
                    <h3 className="text-lg font-bold text-danphe-primary">{m.title}</h3>
                  </div>
                  <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-danphe-text-light">{m.tagline}</p>
                  <Link
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-danphe-accent transition-colors hover:text-danphe-accent-light"
                    href={`/solution/${m.slug}`}
                  >
                    View Details
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
