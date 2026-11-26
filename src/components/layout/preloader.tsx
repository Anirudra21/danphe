"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Full-screen branded preloader: logo + progress bar + "Loading your healthcare solution…"
 * Fades out after assets have mounted, then unmounts to free the DOM.
 */
export function Preloader({ logo = "/images/brand/logo.png" }: { logo?: string }) {
  const [mounted, setMounted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showText, setShowText] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mountRaf = requestAnimationFrame(() => setMounted(true));
    const duration = reduced ? 300 : 1400;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1);
      // ease-out progress
      setProgress(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p > 0.55) setShowText(true);
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setProgress(100);
        window.setTimeout(() => setDone(true), reduced ? 50 : 350);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(mountRaf);
    };
  }, []);

  // Never render during SSR so the visible content is never blocked
  // for crawlers or users with JS disabled.
  if (!mounted) return null;

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-danphe-dark"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Image
                src={logo}
                alt="Danphe Health"
                width={235}
                height={88}
                priority
                style={{ width: "auto" }}
                className="h-12 w-auto brightness-0 invert"
              />
            </motion.div>
            <div
              className="h-1 w-40 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loading Danphe Health"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-danphe-accent via-danphe-accent-light to-danphe-accent transition-[width] duration-150 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <motion.p
              className="text-xs text-white/60"
              animate={{ opacity: showText ? 1 : 0 }}
              transition={{ duration: 0.4 }}
            >
              Loading your healthcare solution…
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
