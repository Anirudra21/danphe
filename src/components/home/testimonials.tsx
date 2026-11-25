"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { TESTIMONIALS, type Testimonial } from "@/data/testimonials";

const AUTOPLAY_MS = 5000;

function Stars() {
  return (
    <div className="flex gap-1.5" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-4 w-4 fill-danphe-star text-danphe-star" aria-hidden />
      ))}
    </div>
  );
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <div className="group h-full">
      <div className="relative h-full rounded-2xl bg-gradient-to-br from-danphe-accent/30 via-danphe-primary-light/20 to-danphe-accent/10 p-[1.5px]">
        <div className="relative h-full rounded-[14px] bg-white">
          <div className="absolute top-4 bottom-4 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-danphe-accent to-danphe-primary-light" aria-hidden />
          <span
            className="pointer-events-none absolute -top-2 right-4 font-serif text-[5rem] leading-none text-danphe-accent/[0.08] select-none md:text-[6rem]"
            aria-hidden="true"
          >
            &ldquo;
          </span>
          <div className="relative flex h-full flex-col px-6 pt-6 pb-6 pl-8 md:px-8 md:pt-8 md:pb-8 md:pl-10">
            <Stars />
            <blockquote className="mt-4 mb-6 flex-1 text-sm leading-relaxed italic text-danphe-text">
              &ldquo;{testimonial.quote}&rdquo;
            </blockquote>
            <div className="border-t border-danphe-border/40 pt-4">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0">
                  <div className="absolute inset-0 rounded-full bg-danphe-accent/20 blur-md" aria-hidden />
                  <div className="relative h-12 w-12 overflow-hidden rounded-full ring-2 ring-danphe-accent/40 ring-offset-2 ring-offset-white">
                    <Image
                      src={testimonial.logo}
                      alt={testimonial.name}
                      loading="lazy"
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                </div>
                <span className="text-sm font-bold text-danphe-primary">{testimonial.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Testimonials() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStart = useRef<number | null>(null);
  const n = TESTIMONIALS.length;

  const stop = useCallback(() => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (reduced) return;
    stop();
    timer.current = setInterval(() => setActive((a) => (a + 1) % n), AUTOPLAY_MS);
  }, [n, reduced, stop]);

  useEffect(() => {
    start();
    return stop;
  }, [start, stop]);

  const step = (dir: 1 | -1) => {
    setActive((a) => (a + dir + n) % n);
    start(); // restart autoplay timer on interaction
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStart.current;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    touchStart.current = null;
  };

  // Desktop: sliding window of 3; Mobile: single card
  const window3 = [0, 1, 2].map((i) => (active + i) % n);

  return (
    <section className="relative overflow-hidden bg-danphe-bg-light py-20 md:py-28" aria-label="Testimonials">
      <div className="dot-pattern-light pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-20 -left-40 h-80 w-80 rounded-full bg-danphe-accent/[0.07] blur-[100px]" aria-hidden />
      <div className="pointer-events-none absolute -right-40 bottom-10 h-96 w-96 rounded-full bg-danphe-primary/[0.06] blur-[120px]" aria-hidden />

      <div className="relative mx-auto max-w-7xl px-4 lg:px-6">
        <motion.div
          className="mb-14 text-center"
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="font-heading mb-3 text-3xl font-bold text-danphe-primary md:text-4xl">
            See what our valuable clients tell about us
          </h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-danphe-text">
            Trusted by leading healthcare institutions across Nepal, our clients share their experiences working with
            Danphe Health&rsquo;s hospital management system.
          </p>
        </motion.div>

        <div
          className="relative"
          onMouseEnter={stop}
          onMouseLeave={start}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <AnimatePresence mode="popLayout">
            <motion.div
              key={window3.join("-")}
              initial={reduced ? undefined : { opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? undefined : { opacity: 0, x: -30 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="grid gap-6 md:grid-cols-3"
            >
              {window3.map((idx) => (
                <div key={TESTIMONIALS[idx]!.name} className="hidden md:block">
                  <TestimonialCard testimonial={TESTIMONIALS[idx]!} />
                </div>
              ))}
              <div className="mx-auto w-full max-w-md md:hidden">
                <TestimonialCard testimonial={TESTIMONIALS[active]!} />
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Arrows */}
          <button
            aria-label="Previous testimonial"
            onClick={() => step(-1)}
            className="absolute top-1/2 -left-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-danphe-border/50 bg-white text-danphe-primary shadow-premium transition-all hover:border-danphe-primary hover:bg-danphe-primary hover:text-white lg:flex"
            type="button"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            aria-label="Next testimonial"
            onClick={() => step(1)}
            className="absolute top-1/2 -right-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-danphe-border/50 bg-white text-danphe-primary shadow-premium transition-all hover:border-danphe-primary hover:bg-danphe-primary hover:text-white lg:flex"
            type="button"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* Dots */}
        <nav className="mt-10 flex justify-center gap-2.5" role="tablist" aria-label="Testimonial navigation">
          {TESTIMONIALS.map((t, i) => (
            <motion.button
              key={t.name}
              role="tab"
              aria-selected={i === active}
              aria-label={`Testimonial ${i + 1}`}
              onClick={() => {
                setActive(i);
                start();
              }}
              whileHover={{ scale: 1.3 }}
              transition={{ type: "tween", duration: 0.2 }}
              className={`h-3 rounded-full transition-all duration-300 ${
                i === active ? "w-8 bg-danphe-accent shadow-glow-accent" : "w-3 bg-danphe-border hover:bg-danphe-text-light"
              }`}
              type="button"
            />
          ))}
        </nav>
      </div>
    </section>
  );
}
