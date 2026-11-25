"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, Mail, Loader2, CheckCircle2 } from "lucide-react";

export interface CtaBandContent {
  badge?: string;
  heading?: string;
  text?: string;
}

const CTA_DEFAULTS = {
  badge: "Transform Your Healthcare Operations",
  heading: "Subscribe for a Transformative Demo of Our Cutting-Edge Solutions!",
  text: "Subscribe now for a personalized demo and unlock the future with innovative solutions tailored to enhance efficiency and elevate your overall experience.",
};

/** CTA band with newsletter subscribe form (content from the database). */
export function CTABand({ badge, heading, text }: CtaBandContent) {
  const reduced = useReducedMotion();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("error");
      setError("Please enter a valid email address");
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Subscription failed");
      }
      setStatus("success");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <section className="mesh-gradient-hero relative py-20 md:py-24 lg:py-28" aria-label="Subscribe">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -top-20 right-1/4 h-80 w-80 rounded-full bg-danphe-accent/10 blur-3xl" />
        <div className="absolute -bottom-20 left-1/4 h-96 w-96 rounded-full bg-danphe-primary-light/10 blur-3xl" />
        <div className="absolute top-1/2 right-0 h-64 w-64 -translate-y-1/2 rounded-full bg-danphe-accent/5 blur-2xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center">
        <motion.div
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
            <Sparkles className="h-4 w-4 text-teal-200" aria-hidden />
            <span className="text-sm font-medium text-teal-200">{badge ?? CTA_DEFAULTS.badge}</span>
          </div>
          <h2 className="font-heading mb-4 text-2xl font-bold text-white sm:text-3xl lg:text-4xl">
            {heading ?? CTA_DEFAULTS.heading}
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-base text-white/90 sm:text-lg">
            {text ?? CTA_DEFAULTS.text}
          </p>

          {status === "success" ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-medium text-white backdrop-blur-sm"
            >
              <CheckCircle2 className="h-5 w-5 text-danphe-accent-light" aria-hidden />
              Thank you for subscribing! We&rsquo;ll be in touch with your personalized demo.
            </motion.div>
          ) : (
            <form className="mx-auto flex max-w-md flex-col gap-3 sm:flex-row" onSubmit={onSubmit} noValidate>
              <div className="relative flex-1">
                <Mail className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-white/50" aria-hidden />
                <input
                  type="email"
                  placeholder="Enter your email"
                  required
                  aria-label="Email address"
                  aria-invalid={status === "error"}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === "error") setStatus("idle");
                  }}
                  className="h-12 w-full rounded-xl border border-white/25 bg-white/10 pr-4 pl-11 text-sm text-white outline-none backdrop-blur-sm transition-all duration-300 placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:bg-white/15"
                />
              </div>
              <button
                type="submit"
                disabled={status === "loading"}
                className="h-12 rounded-xl bg-white px-8 text-sm font-semibold text-danphe-primary shadow-lg transition-all duration-300 hover:bg-white/90 hover:shadow-xl disabled:opacity-60"
              >
                {status === "loading" ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Subscribing…
                  </span>
                ) : (
                  "Subscribe"
                )}
              </button>
            </form>
          )}
          {status === "error" && (
            <p className="mt-3 text-sm text-red-300" role="alert">
              {error}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
