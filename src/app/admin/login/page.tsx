"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, Building2, Globe2, Layers } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (res?.ok) {
        toast({ title: "Welcome back", description: "Signed in successfully." });
        const callbackUrl = params.get("callbackUrl");
        const safeUrl = callbackUrl && callbackUrl.startsWith("/admin") ? callbackUrl : "/admin";
        router.push(safeUrl);
        router.refresh();
      } else {
        setError(
          "Invalid email or password. After 5 failed attempts the account is locked for 15 minutes."
        );
      }
    } catch {
      setError("Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-danphe-primary-dark lg:flex lg:flex-col lg:justify-between lg:p-12" aria-hidden>
        <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-danphe-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 -left-24 h-80 w-80 rounded-full bg-danphe-accent-light/10 blur-3xl" />
        <div className="relative z-10 flex items-center gap-3">
          <Image src="/images/brand/logo.png" alt="" width={44} height={44} className="rounded-xl" priority />
          <div>
            <p className="font-heading text-lg font-bold text-white">Danphe Health</p>
            <p className="text-xs text-slate-300">Admin Console</p>
          </div>
        </div>
        <div className="relative z-10 space-y-6">
          <h1 className="font-heading max-w-md text-4xl font-bold leading-tight text-white">
            Precision in healthcare information management.
          </h1>
          <p className="max-w-md text-slate-300">
            Manage content, leads and site settings for the Danphe Health HIMS/EMR platform -
            trusted by 60+ hospitals.
          </p>
          <div className="flex gap-8">
            {[
              { icon: Building2, label: "60+ Hospitals" },
              { icon: Layers, label: "9+ Modules" },
              { icon: Globe2, label: "100% Web-Based" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-slate-300">
                <Icon className="h-4 w-4 text-danphe-accent-light" aria-hidden />
                {label}
              </div>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-xs text-slate-400">
          © Imark Digital Pvt. Ltd. - Dillibazar, Kathmandu, Nepal
        </p>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image src="/images/brand/logo.png" alt="Danphe Health" width={40} height={40} className="rounded-xl" priority />
            <p className="font-heading text-lg font-bold text-danphe-primary">Danphe Health Admin</p>
          </div>

          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-danphe-accent/30 bg-danphe-accent/5 px-3 py-1 text-xs font-medium text-danphe-accent">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Authorized personnel only
          </div>
          <h2 className="font-heading text-2xl font-bold text-slate-900">Sign in to the dashboard</h2>
          <p className="mt-1 text-sm text-slate-500">
            Use the credentials provided by your administrator.
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@danphehealth.com"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-danphe-accent focus:outline-none focus:ring-2 focus:ring-danphe-accent/20"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <Link
                  href="/admin/forgot-password"
                  className="text-xs font-medium text-danphe-accent hover:text-danphe-accent/80 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-danphe-accent focus:outline-none focus:ring-2 focus:ring-danphe-accent/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
            </div>

            {error ? (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-danphe-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-danphe-accent/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danphe-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-400">
            Protected by rate limiting and audit logging. All sign-in attempts are recorded.
          </p>
        </div>
      </section>
    </main>
  );
}
