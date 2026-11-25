"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, ArrowRight } from "lucide-react";

const POINTS = [
  "Helping our customer to take lead in their business using Information Technology",
  "Time tested products to increase customer operational efficiency immediately",
  "Availability of information's in right product will help in right decision making",
];

export function AboutSection({ points }: { points?: string[] }) {
  const reduced = useReducedMotion();
  const POINT_LIST = points ?? POINTS;
  return (
    <section className="relative overflow-x-hidden bg-white py-20 md:py-28" aria-label="Our Value Proposition">
      <div className="dot-pattern-light pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            className="relative lg:col-span-7"
            initial={reduced ? undefined : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative overflow-hidden rounded-3xl border-l-4 border-danphe-accent shadow-premium-lg">
              <Image
                src="/images/about/about-img.png"
                alt="Danphe Health about"
                loading="lazy"
                width={800}
                height={600}
                style={{ height: "auto" }}
                className="h-auto w-full object-cover"
              />
            </div>
          </motion.div>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <motion.div
              initial={reduced ? undefined : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="font-heading mb-3 text-3xl leading-snug font-bold text-danphe-primary md:text-4xl">
                What values DANPHE can ADD to your business
              </h2>
              <div className="mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-danphe-accent to-danphe-primary-light" />
            </motion.div>

            {POINT_LIST.map((point, i) => (
              <motion.div
                key={point}
                className="glass cursor-default rounded-2xl p-5 shadow-premium"
                initial={reduced ? undefined : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: 0.15 + i * 0.15 }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <span className="font-heading gradient-text text-2xl font-bold">{`0${i + 1}`}</span>
                    <div className="h-8 w-px bg-gradient-to-b from-danphe-accent/60 to-transparent" aria-hidden />
                  </div>
                  <p className="pt-1 text-sm leading-relaxed font-medium text-danphe-text">{point}</p>
                </div>
              </motion.div>
            ))}

            <motion.div
              className="mt-2 flex flex-col gap-3 sm:flex-row sm:gap-4"
              initial={reduced ? undefined : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <Link
                className="inline-flex items-center justify-center gap-2 rounded-full bg-danphe-accent px-6 py-3 text-sm font-semibold text-white shadow-premium transition-all duration-300 hover:bg-danphe-accent-light hover:shadow-glow-accent"
                href="/schedule-a-demo"
              >
                <Calendar className="h-4 w-4" aria-hidden />
                Schedule a Demo
              </Link>
              <Link
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-danphe-primary/20 px-6 py-3 text-sm font-semibold text-danphe-primary transition-all duration-300 hover:border-danphe-primary hover:bg-danphe-primary hover:text-white"
                href="/solutions"
              >
                Learn More
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
