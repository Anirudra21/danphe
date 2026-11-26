"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Bell, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export interface CommunityContent {
  backLabel: string;
  title: string;
  text: string;
  notifyText: string;
  inputPlaceholder: string;
  buttonLabel: string;
  successText: string;
}

/** "Coming soon" page matching the reference /danphe-community page. */
export function DanpheCommunity({ content }: { content: CommunityContent }) {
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
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-20">
      <motion.div
        className="w-full max-w-lg text-center"
        initial={reduced ? undefined : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Link
          className="mb-8 inline-flex items-center gap-1.5 text-sm text-danphe-text-light transition-colors hover:text-danphe-primary"
          href="/"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {content.backLabel}
        </Link>
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-danphe-primary/10">
          <Bell className="h-12 w-12 text-danphe-primary" aria-hidden />
        </div>
        <h1 className="mb-3 text-3xl font-bold text-danphe-primary sm:text-4xl">{content.title}</h1>
        <p className="mb-8 text-danphe-text-light">{content.text}</p>

        {status === "success" ? (
          <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-danphe-border bg-white p-4 text-sm font-medium text-danphe-primary shadow-sm">
            <CheckCircle2 className="h-5 w-5 text-danphe-accent" aria-hidden />
            {content.successText}
          </div>
        ) : (
          <form className="flex flex-col gap-3 sm:flex-row sm:justify-center" onSubmit={onSubmit} noValidate>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === "error") setStatus("idle");
              }}
              placeholder={content.inputPlaceholder}
              aria-label="Email address"
              required
              aria-invalid={status === "error"}
              className="h-10 flex min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm sm:w-72"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-danphe-primary px-6 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light disabled:opacity-60"
            >
              {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              {content.buttonLabel}
            </button>
          </form>
        )}
        {status === "error" && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </motion.div>
    </div>
  );
}
