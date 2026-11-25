"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { TrendingUp, Clock, ArrowRight, FileText, Presentation, Download } from "lucide-react";

const HIGHLIGHTS = [
  {
    icon: () => <TrendingUp className="h-5 w-5 text-danphe-accent" aria-hidden />,
    text: "Improve your patient experience by improving your process with DANPHE HMIS Software",
  },
  {
    icon: () => <Clock className="h-5 w-5 text-danphe-accent" aria-hidden />,
    text: "Significant reduction in time and effort required to manage your Health Institution",
  },
];

const DOWNLOADS = [
  {
    title: "Brochure",
    icon: () => <FileText className="h-6 w-6 text-danphe-accent" aria-hidden />,
    href: "/downloads/danphe-hmis-brochure.pdf",
  },
  {
    title: "Presentation",
    icon: () => <Presentation className="h-6 w-6 text-danphe-accent" aria-hidden />,
    href: "/downloads/danphe-presentation.pdf",
  },
];

const BLURB = "Explore more about Danphe! One solution, no software clutter – Comprehensive EHR and HIMS in a nutshell.";
const DOWNLOAD_BLURB = "One solution, no software clutter – Comprehensive EHR and HIMS in a nutshell.";

export function OutcomesSection() {
  const reduced = useReducedMotion();
  const fade = (delay = 0) => ({
    initial: reduced ? undefined : { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { duration: 0.6, delay },
  });

  return (
    <section className="overflow-x-hidden bg-white py-20 md:py-28" aria-label="Outcomes">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <motion.div {...fade()}>
              <h2 className="font-heading mb-8 text-3xl leading-snug font-bold text-danphe-primary md:text-4xl">
                Delivering better outcomes by working together to build smart system solutions for you
              </h2>
            </motion.div>
            <div className="flex flex-col gap-4">
              {HIGHLIGHTS.map((h, i) => (
                <motion.div key={h.text} {...fade(0.15 + i * 0.15)} className="glass-subtle cursor-default rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    {h.icon()}
                    <span className="text-sm leading-relaxed font-medium text-danphe-text">{h.text}</span>
                  </div>
                </motion.div>
              ))}
            </div>
            <motion.div {...fade(0.5)} className="mt-8">
              <Link
                className="inline-flex items-center gap-2 rounded-full bg-danphe-accent px-6 py-3 text-sm font-semibold text-white shadow-premium transition-all duration-300 hover:bg-danphe-accent-light hover:shadow-glow-accent"
                href="/solutions"
              >
                Explore More
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </motion.div>
          </div>

          <motion.div
            className="relative order-first lg:order-last lg:col-span-5"
            initial={reduced ? undefined : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="absolute -top-6 -right-6 -bottom-4 -left-4 -rotate-3 rounded-2xl bg-danphe-accent/10" aria-hidden />
            <div className="relative overflow-hidden rounded-3xl shadow-premium-lg">
              <Image
                src="/images/home/doctor.png"
                alt="Doctor using Danphe HMIS"
                loading="lazy"
                width={600}
                height={700}
                style={{ height: "auto" }}
                className="h-auto w-full object-cover"
              />
            </div>
          </motion.div>
        </div>

        {/* Danphe Efficiency card */}
        <motion.div {...fade()} className="mt-16 lg:mt-20">
          <div className="glass relative overflow-hidden rounded-2xl p-6 shadow-premium md:p-8">
            <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-danphe-accent/5" aria-hidden />
            <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-danphe-primary/5" aria-hidden />
            <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-heading mb-2 text-xl font-bold text-danphe-primary sm:text-2xl">Danphe Efficiency</h3>
                <p className="max-w-2xl text-danphe-text">{BLURB}</p>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-danphe-accent transition-colors hover:text-danphe-accent-light"
                href="/solutions"
              >
                View Detail
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Download cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-12">
          {DOWNLOADS.map((dl, i) => (
            <motion.div
              key={dl.title}
              {...fade(0.1 * i)}
              className="group rounded-2xl border border-danphe-border/50 bg-white p-6 shadow-premium transition-shadow duration-300 hover:shadow-premium-lg"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-danphe-accent/10">
                  {dl.icon()}
                </div>
                <div>
                  <h4 className="mb-1 font-bold text-danphe-primary">{dl.title}</h4>
                  <p className="mb-3 text-sm text-danphe-text-light">{DOWNLOAD_BLURB}</p>
                  <a
                    href={dl.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-danphe-accent px-4 py-2 text-xs font-semibold text-white transition-all duration-300 hover:bg-danphe-accent-light hover:shadow-glow-accent"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    Download Now
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
