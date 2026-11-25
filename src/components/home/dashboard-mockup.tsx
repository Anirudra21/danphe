"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Activity, Building2 } from "lucide-react";
import { CountUp } from "@/components/shared/count-up";

const SIDEBAR_ITEMS = ["Dashboard", "Patient Admin", "OPD", "IPD", "Pharmacy", "Lab", "Inventory", "Reports"];
const ACTIVITY_FEED = [
  { text: "OPD-1024 • Dr. Sharma", color: "bg-emerald-400" },
  { text: "IPD-Bed 12 • Discharged", color: "bg-emerald-400" },
  { text: "Lab Report Ready • Patient #890", color: "bg-emerald-400" },
];
const BARS = [40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 88];

/** Floating browser-window dashboard mockup, built entirely in code. */
export function DashboardMockup() {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, x: 40, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
      className="relative mt-14 hidden flex-1 justify-center lg:mt-0 lg:flex lg:justify-end lg:pl-8"
    >
      <div className="relative w-full max-w-lg">
        {/* Glow */}
        <div className="absolute -inset-4 rounded-3xl bg-danphe-accent/10 blur-3xl" aria-hidden />

        {/* Gentle floating animation */}
        <motion.div
          animate={reduced ? undefined : { y: [0, -12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Browser window */}
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-danphe-dark/90 shadow-premium-lg">
            {/* Chrome bar */}
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
              </div>
              <div className="ml-3 flex-1 rounded-md bg-white/5 px-3 py-1 text-xs text-white/50">
                danphehealth.com/hims/dashboard
              </div>
            </div>

            <div className="flex">
              {/* Sidebar */}
              <div className="hidden w-44 shrink-0 border-r border-white/10 p-3 sm:block">
                <div className="mb-4 flex items-center gap-2" aria-hidden>
                  <div className="h-6 w-6 rounded-md bg-danphe-accent/80" />
                  <div className="h-2.5 w-16 rounded bg-white/30" />
                </div>
                {SIDEBAR_ITEMS.map((item, i) => (
                  <div
                    key={item}
                    className={`mb-1 flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[10px] ${
                      i === 0 ? "bg-danphe-accent/20 font-medium text-danphe-accent-light" : "text-white/60"
                    }`}
                  >
                    <div className={`h-3 w-3 rounded-sm ${i === 0 ? "bg-danphe-accent-light/60" : "bg-white/20"}`} aria-hidden />
                    {item}
                  </div>
                ))}
              </div>

              {/* Main content */}
              <div className="flex-1 p-4">
                {/* Stat cards */}
                <div className="mb-4 grid grid-cols-3 gap-2">
                  <motion.div
                    initial={reduced ? undefined : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 1.4 }}
                    className="rounded-lg bg-danphe-accent/30 p-2.5"
                  >
                    <div className="text-[9px] text-white/60">Patients Today</div>
                    <div className="mt-0.5 text-sm font-semibold text-white">
                      <CountUp end={247} duration={1800} startDelay={2000} />
                    </div>
                  </motion.div>
                  <motion.div
                    initial={reduced ? undefined : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 1.7 }}
                    className="rounded-lg bg-danphe-primary-light/30 p-2.5"
                  >
                    <div className="text-[9px] text-white/60">Beds Occupied</div>
                    <div className="mt-0.5 text-sm font-semibold text-white">
                      <CountUp end={182} duration={1800} startDelay={2300} />
                    </div>
                  </motion.div>
                  <motion.div
                    initial={reduced ? undefined : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 2.0 }}
                    className="rounded-lg bg-emerald-500/20 p-2.5"
                  >
                    <div className="text-[9px] text-white/60">Revenue</div>
                    <div className="mt-0.5 text-sm font-semibold text-white">NRs 1.2M</div>
                  </motion.div>
                </div>

                {/* Bar chart */}
                <div className="mb-4 rounded-lg border border-white/5 bg-white/[0.03] p-3">
                  <div className="mb-2 h-2.5 w-28 rounded bg-white/20" aria-hidden />
                  <div className="flex h-20 items-end gap-1.5" aria-hidden>
                    {BARS.map((h, i) => (
                      <motion.div
                        key={i}
                        className="flex-1 rounded-t-sm bg-gradient-to-t from-danphe-accent/50 to-danphe-accent-light/70"
                        initial={reduced ? { height: `${h}%` } : { height: "0%" }}
                        animate={{ height: `${h}%` }}
                        transition={{ duration: 0.6, delay: 1.2 + i * 0.08, ease: "easeOut" }}
                      />
                    ))}
                  </div>
                </div>

                {/* Live activity feed */}
                <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
                  <div className="mb-2 flex items-center gap-1.5">
                    <Activity className="h-3 w-3 text-danphe-accent-light" aria-hidden />
                    <div className="h-2.5 w-20 rounded bg-white/20" aria-hidden />
                  </div>
                  {ACTIVITY_FEED.map((item, i) => (
                    <motion.div
                      key={item.text}
                      className="mb-1.5 flex items-center gap-2 text-[10px] text-white/60"
                      initial={reduced ? undefined : { opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 2.2 + i * 0.25 }}
                    >
                      <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${item.color}`} aria-hidden />
                      {item.text}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* System status badge */}
          <div className="absolute -bottom-4 -left-6 rounded-xl shadow-lg">
            <div className="absolute -inset-px overflow-hidden rounded-xl" style={{ zIndex: 0 }} aria-hidden>
              <div
                className="h-full w-full"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0%, rgba(22, 160, 133, 0.2) 25%, transparent 50%, rgba(22, 160, 133, 0.15) 75%, transparent 100%)",
                }}
              />
            </div>
            <div className="relative z-10 flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.08] px-3 py-2 backdrop-blur-md">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20">
                <span className="text-xs text-emerald-400" aria-hidden>✓</span>
              </div>
              <div>
                <div className="text-[10px] text-white/60">System Status</div>
                <div className="text-xs font-semibold text-emerald-400">All Systems Operational</div>
              </div>
            </div>
          </div>

          {/* Active hospitals badge */}
          <div className="absolute -top-3 -right-4 rounded-xl shadow-lg">
            <div className="absolute -inset-px overflow-hidden rounded-xl" style={{ zIndex: 0 }} aria-hidden>
              <div
                className="h-full w-full"
                style={{
                  background:
                    "conic-gradient(from 180deg, transparent 0%, rgba(26, 82, 118, 0.2) 25%, transparent 50%, rgba(22, 160, 133, 0.15) 75%, transparent 100%)",
                }}
              />
            </div>
            <div className="relative z-10 flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.08] px-3 py-2 backdrop-blur-md">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-danphe-accent/20">
                <Building2 className="h-3.5 w-3.5 text-danphe-accent-light" aria-hidden />
              </div>
              <div>
                <div className="text-[10px] text-white/60">Active Hospitals</div>
                <div className="text-xs font-medium text-white">
                  <CountUp end={60} duration={1600} startDelay={2500} suffix="+ Connected" />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
