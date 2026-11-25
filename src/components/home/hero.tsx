"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { CalendarCheck, ArrowRight, Building2, Layers, Globe, Clock } from "lucide-react";
import { CountUp } from "@/components/shared/count-up";
import { DashboardMockup } from "./dashboard-mockup";

const HERO_STATS = [
  { icon: () => <Building2 className="h-5 w-5 text-danphe-accent-light" aria-hidden />, value: 60, suffix: "+", label: "Hospitals" },
  { icon: () => <Layers className="h-5 w-5 text-danphe-accent-light" aria-hidden />, value: 9, suffix: "+", label: "Integrated Modules" },
  { icon: () => <Globe className="h-5 w-5 text-danphe-accent-light" aria-hidden />, value: 100, suffix: "%", label: "Web-Based" },
  { icon: () => <Clock className="h-5 w-5 text-danphe-accent-light" aria-hidden />, value: 24, suffix: "/7", label: "Support" },
];

export function Hero() {
  const reduced = useReducedMotion();
  const fadeUp = (delay: number) => ({
    initial: reduced ? undefined : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: [0.25, 0.46, 0.45, 0.94] as const },
  });

  return (
    <section className="mesh-gradient-hero relative overflow-x-hidden" aria-label="Hero">
      {/* Decorative glows */}
      <div className="pointer-events-none absolute top-20 -left-32 h-96 w-96 rounded-full bg-danphe-accent/5 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute top-1/3 -right-20 h-80 w-80 rounded-full bg-danphe-primary/5 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute bottom-32 left-1/4 h-64 w-64 rounded-full bg-danphe-accent-light/5 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute right-1/3 bottom-1/4 h-72 w-72 rounded-full bg-danphe-primary-light/5 blur-3xl" aria-hidden />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col items-center px-4 pt-32 pb-32 md:pt-36 md:pb-36 lg:min-h-screen lg:flex-row lg:items-center lg:px-6 lg:pt-28 lg:pb-40">
        {/* Left column */}
        <div className="relative z-10 flex flex-1 flex-col items-center text-center lg:items-start lg:text-left">
          <motion.div {...fadeUp(0.1)}>
            <span className="inline-flex items-center gap-2 rounded-full border border-danphe-accent-light/30 bg-danphe-accent/10 px-4 py-1.5 text-xs font-medium tracking-wide text-teal-200 backdrop-blur-sm sm:text-sm">
              Open-Source&nbsp; • &nbsp;Enterprise-Grade&nbsp; • &nbsp;HMIS/EMR/EHR
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp(0.2)}
            className="font-heading mt-5 max-w-2xl text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl md:text-4xl lg:text-[3.25rem] xl:text-6xl"
          >
            Enterprise-Grade, Open-Source Hospital Management System
          </motion.h1>

          <motion.p {...fadeUp(0.3)} className="mt-4 max-w-xl text-base font-semibold text-white/90 sm:text-lg md:text-xl">
            Complete HIMS with Integrated EMR &amp; EHR — Trusted by 60+ Hospitals
          </motion.p>

          <motion.div {...fadeUp(0.4)} className="mt-7 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link
              className="inline-flex items-center justify-center gap-2 rounded-full bg-danphe-accent px-6 py-3 text-sm font-semibold text-white shadow-glow-accent transition-all duration-300 hover:bg-danphe-accent-light hover:shadow-lg"
              href="/schedule-a-demo"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden />
              Schedule a Demo
            </Link>
            <Link
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/20"
              href="/solutions"
            >
              Explore Solutions
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </motion.div>

          {/* Count-up stats */}
          <motion.div
            {...fadeUp(0.5)}
            className="mt-10 grid w-full max-w-2xl grid-cols-2 gap-3 sm:mt-12 lg:max-w-none lg:grid-cols-4"
          >
            {HERO_STATS.map((stat, i) => (
              <div key={stat.label} className="glass-dark flex flex-col items-center gap-1.5 rounded-xl px-4 py-3 sm:py-4">
                {stat.icon()}
                <span className="text-2xl font-bold text-white md:text-3xl">
                  <CountUp end={stat.value} duration={2000 + i * 300} suffix={stat.suffix} />
                </span>
                <span className="text-xs text-white/70 sm:text-sm">{stat.label}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right column: dashboard mockup */}
        <DashboardMockup />
      </div>

      {/* Bottom fade into the next (light) section */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-[200px] w-full"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.4) 35%, rgba(255,255,255,0.75) 65%, white 100%)",
        }}
        aria-hidden
      />
    </section>
  );
}
