"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { MODULES, type Module } from "@/data/modules";

const CATEGORIES: Record<string, string[]> = {
  Clinical: ["OPD Management", "IPD Management", "OT Management", "Pathology Software"],
  Administrative: ["Patient Administration", "SSF Management", "Pharmacy", "Inventory Management"],
  Support: ["Queue Management"],
};

const FILTERS = ["All", "Clinical", "Administrative", "Support"] as const;
type Filter = (typeof FILTERS)[number];

/** Interactive tabbed module explorer with animated detail panel. */
/** Descriptions may carry rich-text HTML (admin editor); the explorer panel
 * shows them as plain text (the solution detail page renders the full HTML). */
function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

export function ModuleExplorer({ modules }: { modules?: Module[] }) {
  const reduced = useReducedMotion();
  const MODULE_LIST = modules ?? MODULES;
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState<Filter>("All");
  const [showAll, setShowAll] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const visible = MODULE_LIST.filter((m) => filter === "All" || CATEGORIES[filter]?.includes(m.title));
  const activeModule = MODULE_LIST[active] ?? MODULE_LIST[0]!;

  const selectModule = (slug: string) => {
    const idx = MODULE_LIST.findIndex((m) => m.slug === slug);
    if (idx >= 0) {
      setActive(idx);
      setShowAll(false);
    }
  };

  const step = (dir: 1 | -1) => {
    setActive((prev) => (prev + dir + MODULE_LIST.length) % MODULE_LIST.length);
    setShowAll(false);
  };

  // Keyboard navigation on the grid (arrow keys between module buttons)
  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <section className="relative overflow-x-hidden bg-danphe-bg-light py-20 md:py-28" aria-label="Modules">
      <div className="dot-pattern-light pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          className="mb-8 text-center"
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-heading text-3xl font-bold text-danphe-primary md:text-4xl">
            Discover a <span className="gradient-text">complete</span> solution for HIMS with EMR
          </h2>
        </motion.div>

        {/* Category filter tabs */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Filter modules by category">
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => {
                setFilter(f);
                // Keep the grid and the detail panel in sync: select the first
                // module of the newly filtered list.
                const nextList = MODULE_LIST.filter((m) => f === "All" || CATEGORIES[f]?.includes(m.title));
                const first = nextList[0];
                if (first) setActive(MODULE_LIST.findIndex((m) => m.slug === first.slug));
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300 ${
                filter === f
                  ? "bg-danphe-accent text-white shadow-sm"
                  : "border border-danphe-border/50 bg-white text-danphe-text hover:border-danphe-accent/40 hover:text-danphe-primary"
              }`}
              type="button"
            >
              {f}
            </button>
          ))}
        </div>

        {/* Module grid */}
        <motion.div
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
          initial="hidden"
          animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }}
          onKeyDown={onGridKeyDown}
        >
          {visible.map((m) => {
            const isSelected = m.slug === activeModule.slug;
            return (
              <motion.button
                key={m.slug}
                variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3 } } }}
                onClick={() => selectModule(m.slug)}
                aria-label={`View ${m.title} details`}
                aria-pressed={isSelected}
                className={`group relative flex flex-col items-center gap-2.5 rounded-2xl border p-4 text-left transition-all duration-300 md:items-start md:p-5 ${
                  isSelected
                    ? "border-danphe-accent/30 bg-danphe-bg-alt shadow-premium ring-2 ring-danphe-accent"
                    : "border-danphe-border/50 bg-white shadow-premium hover:border-danphe-accent/30 hover:shadow-premium-lg hover:scale-[1.02]"
                }`}
                type="button"
              >
                <span
                  className="absolute top-2 right-2 z-10 rounded-full bg-danphe-accent/10 px-1.5 py-0.5 text-[10px] leading-none font-bold text-danphe-accent"
                  aria-label={`${m.features.length} features`}
                >
                  {m.features.length}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danphe-primary/5 transition-colors duration-300 group-hover:bg-danphe-accent/10">
                  <Image
                    src={m.icon}
                    alt={`${m.title} icon`}
                    loading="lazy"
                    width={22}
                    height={22}
                    className="h-5 w-5 object-contain"
                  />
                </div>
                <span
                  className={`text-xs leading-tight font-semibold ${
                    isSelected ? "text-danphe-primary" : "text-danphe-text group-hover:text-danphe-primary"
                  }`}
                >
                  {m.title}
                </span>
                <span className="line-clamp-1 text-[11px] leading-tight text-danphe-text/70">{m.tagline}</span>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Detail panel */}
        <div className="mt-6" ref={panelRef}>
          <div className="glass rounded-3xl p-6 shadow-premium-lg md:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule.slug}
                initial={reduced ? undefined : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -16 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="grid items-center gap-8 lg:grid-cols-2"
              >
                <div>
                  <span className="mb-3 inline-block rounded-full bg-danphe-primary/10 px-4 py-1.5 text-xs font-semibold text-danphe-primary">
                    {activeModule.title}
                  </span>
                  <h3 className="font-heading mb-4 text-xl font-bold text-danphe-primary sm:text-2xl md:text-3xl">
                    {activeModule.tagline}
                  </h3>
                  <p className="mb-6 leading-relaxed text-danphe-text-light">{stripTags(activeModule.description)}</p>

                  <div className="mb-6">
                    <h4 className="mb-3 text-xs font-semibold tracking-wider text-danphe-primary/70 uppercase">
                      Key Features
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(showAll ? activeModule.features : activeModule.keyFeatures).map((feature) => (
                        <div key={feature} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danphe-accent" aria-hidden />
                          <span className="text-xs text-danphe-text">{feature}</span>
                        </div>
                      ))}
                    </div>
                    {activeModule.features.length > activeModule.keyFeatures.length && (
                      <button
                        className="mt-3 cursor-pointer text-xs font-semibold text-danphe-accent underline decoration-danphe-accent/30 underline-offset-2 transition-colors hover:text-danphe-primary"
                        onClick={() => setShowAll((v) => !v)}
                        aria-expanded={showAll}
                        type="button"
                      >
                        {showAll ? "Show Less" : "Show All Features"}
                      </button>
                    )}
                  </div>

                  <Link
                    className="inline-flex items-center gap-2 text-sm font-semibold text-danphe-accent transition-colors hover:text-danphe-accent-light"
                    href={`/solution/${activeModule.slug}`}
                  >
                    View Detail
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>

                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl shadow-premium-lg">
                  <Image
                    src={activeModule.image}
                    alt={activeModule.title}
                    loading="lazy"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Counter + prev/next */}
            <div className="mt-6 flex items-center justify-end gap-3 border-t border-danphe-border/30 pt-4">
              <span className="text-sm font-medium text-danphe-text" aria-live="polite">
                <span className="font-bold text-danphe-primary">{String(active + 1).padStart(2, "0")}</span>
                <span className="mx-1">/</span>
                {String(MODULE_LIST.length).padStart(2, "0")}
              </span>
              <div className="flex gap-2">
                <button
                  aria-label="Previous module"
                  onClick={() => step(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-danphe-primary/20 bg-white/80 text-danphe-primary transition-all duration-200 hover:border-danphe-primary hover:bg-danphe-primary hover:text-white"
                  type="button"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <button
                  aria-label="Next module"
                  onClick={() => step(1)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-danphe-primary/20 bg-white/80 text-danphe-primary transition-all duration-200 hover:border-danphe-primary hover:bg-danphe-primary hover:text-white"
                  type="button"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
