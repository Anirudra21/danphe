"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronUp, MessageCircle } from "lucide-react";

const CIRCUMFERENCE = 2 * Math.PI * 18;

/** Floating "Contact us" button (bottom-left) + scroll-to-top with progress ring (bottom-right) */
export function FloatingButtons() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const onScroll = useCallback(() => {
    const y = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    setVisible(y > 400);
    setProgress(Math.min(total > 0 ? (y / total) * 100 : 0, 100));
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    const raf = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [onScroll]);

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-6 left-6 z-40"
          >
            <Link
              href="/contact"
              aria-label="Contact Us"
              className="relative flex h-12 w-12 items-center justify-center rounded-full bg-danphe-accent text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light hover:shadow-lg"
            >
              <span className="absolute inset-0 animate-ping rounded-full bg-danphe-accent opacity-20" aria-hidden />
              <MessageCircle className="h-5 w-5" aria-hidden />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {visible && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            className="fixed right-6 bottom-6 z-40 flex h-11 w-11 items-center justify-center rounded-full glass shadow-premium"
            type="button"
          >
            <svg className="absolute inset-0 h-11 w-11 -rotate-90" viewBox="0 0 44 44" fill="none" aria-hidden>
              <circle cx="22" cy="22" r="18" stroke="currentColor" strokeWidth="2" className="text-white/20" />
              <circle
                cx="22"
                cy="22"
                r="18"
                stroke="#0d9488"
                strokeWidth="2"
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress / 100)}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.15s ease-out" }}
              />
            </svg>
            <ChevronUp className="h-4 w-4 text-danphe-primary" aria-hidden />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
