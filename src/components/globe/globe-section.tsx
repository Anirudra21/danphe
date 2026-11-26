"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { MapPin, Globe as GlobeIcon } from "lucide-react";
import { GLOBE_COUNTRIES, type GlobeCountry } from "@/data/countries";
import { CountUp } from "@/components/shared/count-up";

// three.js (~150 KB gz) is code-split and only fetched when the section
// scrolls into view - it never lands in the homepage first-load bundle.
const Globe3D = dynamic(
  () => import("./globe-3d").then((m) => m.Globe3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] w-full max-w-[460px] items-center justify-center sm:h-[360px] md:h-[420px] lg:h-[460px]">
        <div className="h-40 w-40 animate-pulse rounded-full bg-gradient-to-br from-danphe-primary/20 to-danphe-accent/20" />
      </div>
    ),
  }
);

export function GlobeSection({ countries }: { countries?: GlobeCountry[] }) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: "-50px" });

  const LIST = countries ?? GLOBE_COUNTRIES;
  // Default/focus country comes from the admin panel (GlobeMarker.isHighlighted).
  const HQ = LIST.find((c) => c.highlighted) ?? LIST[0];
  const regions = LIST.map(({ name, metric, highlighted }) => ({ name, metric, highlighted }));
  const sorted = [...regions].sort((a, b) => {
    const num = (s: string) => parseInt(s.replace(/\D/g, ""), 10) || 0;
    return num(b.metric) - num(a.metric);
  });
  // Total hospitals & partners derived from the markers (was hardcoded 100).
  const totalInstitutions = LIST.reduce(
    (sum, c) => sum + (parseInt(c.metric.replace(/\D/g, ""), 10) || 0),
    0
  );

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-white py-16 md:py-24" aria-label="Trusted Across Borders">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-50/50 via-transparent to-slate-50/50" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          className="mb-10 text-center"
          initial={reduced ? undefined : { opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
        >
          <h2 className="font-heading mb-3 text-2xl font-bold text-danphe-primary sm:text-3xl md:text-4xl">
            Trusted Across Borders
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-danphe-text sm:text-base">
            From Kathmandu to the far west — Danphe HMIS serves healthcare institutions across diverse geographies.
          </p>
        </motion.div>

        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-10">
          {/* Left column: info cards */}
          <motion.div
            className="flex w-full shrink-0 flex-col gap-4 lg:w-[380px] xl:w-[420px]"
            initial={reduced ? undefined : { opacity: 0, x: -20 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {/* Default country card (admin-configured) */}
            {HQ ? (
              <div className="glass rounded-2xl border border-danphe-accent/10 p-5 shadow-premium">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danphe-accent/10">
                    <MapPin className="h-5 w-5 text-danphe-accent" aria-hidden />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-danphe-primary">{HQ.name}</h3>
                    <p className="text-[11px] font-medium text-danphe-accent">
                      {HQ.highlighted ? "Headquarters" : "Key Region"}
                    </p>
                  </div>
                </div>
                <p className="font-heading text-2xl font-bold text-danphe-primary">{HQ.metric}</p>
                <p className="mt-1 text-[11px] text-danphe-text/50">Hospitals &amp; Health Institutions</p>
              </div>
            ) : null}

            {/* Global reach card */}
            <div className="glass rounded-2xl p-5 shadow-premium">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danphe-accent/10">
                  <GlobeIcon className="h-5 w-5 text-danphe-accent" aria-hidden />
                </div>
                <h3 className="font-heading text-base font-semibold text-danphe-primary">Global Reach</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="font-heading text-2xl font-bold text-danphe-primary">
                    <CountUp end={Math.max(LIST.length, 1)} duration={1800} suffix="+" />
                  </p>
                  <p className="text-[11px] text-danphe-text/70">Countries Served</p>
                </div>
                <div>
                  <p className="font-heading text-2xl font-bold text-danphe-primary">
                    <CountUp end={Math.max(totalInstitutions, 1)} duration={2000} suffix="+" />
                  </p>
                  <p className="text-[11px] text-danphe-text/70">Hospitals &amp; Partners</p>
                </div>
              </div>
            </div>

            {/* Active regions */}
            <div className="glass rounded-2xl p-4 shadow-premium">
              <p className="mb-2.5 text-[10px] font-semibold tracking-widest text-danphe-text/40 uppercase">
                Active Regions
              </p>
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                {sorted.map((r) => (
                  <div
                    key={r.name}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-danphe-accent/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          r.highlighted
                            ? "bg-danphe-accent shadow-[0_0_8px_rgba(13,148,136,0.6)]"
                            : "bg-danphe-accent/40"
                        }`}
                        aria-hidden
                      />
                      <span className="text-[13px] font-medium text-danphe-text">{r.name}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-danphe-primary/80">{r.metric}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="hidden text-[11px] text-danphe-text/30 lg:block">
              Drag to rotate · Scroll to zoom · Click markers for details
            </p>
          </motion.div>

          {/* Globe */}
          <motion.div
            className="relative flex w-full flex-1 items-center justify-center"
            initial={reduced ? undefined : { opacity: 0, scale: 0.95 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.7 }}
            data-globe-container
          >
            {inView ? <Globe3D countries={LIST} /> : (
              <div className="flex h-[300px] w-full max-w-[460px] items-center justify-center sm:h-[360px] md:h-[420px] lg:h-[460px]">
                <div className="h-40 w-40 animate-pulse rounded-full bg-gradient-to-br from-danphe-primary/20 to-danphe-accent/20" />
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
