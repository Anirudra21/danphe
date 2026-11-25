"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = (await res.json().catch(() => ({}))) as { devResetUrl?: string };
      if (data.devResetUrl) setDevUrl(data.devResetUrl);
      setSent(true);
    } catch {
      toast({ title: "Request failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3">
          <Image src="/images/brand/logo.png" alt="Danphe Health" width={40} height={40} className="rounded-xl" priority />
          <p className="font-heading text-lg font-bold text-danphe-primary">Danphe Health Admin</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50">
                <MailCheck className="h-6 w-6 text-danphe-accent" aria-hidden />
              </div>
              <h1 className="font-heading text-xl font-bold text-slate-900">Check your inbox</h1>
              <p className="mt-2 text-sm text-slate-500">
                If an account exists for <span className="font-medium text-slate-700">{email}</span>,
                a reset link is on its way. The link expires in one hour.
              </p>
              {devUrl ? (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-800">
                  <p className="font-semibold">Email delivery is not configured.</p>
                  <p className="mt-1">
                    Continue the flow locally:{" "}
                    <Link href={devUrl} className="break-all font-medium underline">
                      open the reset link
                    </Link>
                  </p>
                </div>
              ) : null}
              <Link
                href="/admin/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-danphe-accent hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-heading text-xl font-bold text-slate-900">Forgot your password?</h1>
              <p className="mt-1 text-sm text-slate-500">
                Enter your email address and we will send you a reset link.
              </p>
              <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@danphehealth.com"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-danphe-accent focus:outline-none focus:ring-2 focus:ring-danphe-accent/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-danphe-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-danphe-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>
              <Link
                href="/admin/login"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-danphe-accent hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
