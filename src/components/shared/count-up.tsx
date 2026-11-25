"use client";

import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  end: number;
  duration?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  /** delay (ms) before the animation starts once visible */
  startDelay?: number;
}

/** Animated count-up that starts when scrolled into view. */
export function CountUp({ end, duration = 2000, suffix = "", prefix = "", className, startDelay = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const run = () => {
      if (started.current) return;
      started.current = true;
      if (reduced) {
        setValue(end);
        return;
      }
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const schedule = () => {
        const start = performance.now();
        const tick = (t: number) => {
          const p = Math.min(Math.max((t - start) / duration, 0), 1);
          // ease-out cubic
          setValue(Math.round((1 - Math.pow(1 - p, 3)) * end));
          if (p < 1) requestAnimationFrame(tick);
        };
        timeout = setTimeout(() => requestAnimationFrame(tick), startDelay);
      };
      if (startDelay > 0) {
        timeout = setTimeout(schedule, 0);
      } else {
        schedule();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [end, duration, startDelay]);

  return (
    <span ref={ref} className={className} aria-label={`${prefix}${end}${suffix}`}>
      <span aria-hidden="true">
        {prefix}
        {value}
        {suffix}
      </span>
    </span>
  );
}
