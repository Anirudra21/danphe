"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send, Loader2, CheckCircle2 } from "lucide-react";

const contactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().min(5, "A valid phone number is required").max(30, "Phone number is too long"),
  email: z.string().email("Please enter a valid email address"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type ContactValues = z.infer<typeof contactSchema>;

const inputClass =
  "h-11 w-full rounded-xl border border-danphe-border bg-white/80 px-4 text-sm text-danphe-text outline-none transition-all placeholder:text-danphe-text-light/50 focus-visible:ring-2 focus-visible:ring-danphe-accent/30 focus-visible:border-danphe-accent/50";

export function ContactForm({ requiredMarks = false }: { requiredMarks?: boolean }) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), mode: "onBlur" });

  const onSubmit = async (values: ContactValues) => {
    setStatus("loading");
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to send message");
      }
      setStatus("success");
      reset();
    } catch (err) {
      setStatus("error");
      setServerError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  if (status === "success") {
    return (
      <div className="glass flex flex-col items-center justify-center gap-4 rounded-3xl p-10 text-center shadow-premium-lg">
        <CheckCircle2 className="h-14 w-14 text-danphe-accent" aria-hidden />
        <h3 className="font-heading text-xl font-bold text-danphe-primary">Message sent successfully!</h3>
        <p className="text-sm text-danphe-text-light">
          Thank you for reaching out. Our team will get back to you shortly.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-2 rounded-full border-2 border-danphe-primary/20 px-6 py-2 text-sm font-semibold text-danphe-primary transition-all duration-300 hover:border-danphe-primary hover:bg-danphe-primary hover:text-white"
          type="button"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      className="glass space-y-5 rounded-3xl p-6 shadow-premium-lg md:p-8"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      aria-label="Contact form"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="firstName" className="block text-sm font-medium text-danphe-text">
            First Name{requiredMarks ? " *" : ""}
          </label>
          <input
            id="firstName"
            type="text"
            placeholder="First Name"
            aria-invalid={!!errors.firstName}
            className={inputClass}
            {...register("firstName")}
          />
          {errors.firstName && (
            <p className="text-xs text-red-600" role="alert">
              {errors.firstName.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="lastName" className="block text-sm font-medium text-danphe-text">
            Last Name{requiredMarks ? " *" : ""}
          </label>
          <input
            id="lastName"
            type="text"
            placeholder="Last Name"
            aria-invalid={!!errors.lastName}
            className={inputClass}
            {...register("lastName")}
          />
          {errors.lastName && (
            <p className="text-xs text-red-600" role="alert">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="phone" className="block text-sm font-medium text-danphe-text">
            Phone Number{requiredMarks ? " *" : ""}
          </label>
          <input
            id="phone"
            type="tel"
            placeholder="Phone Number"
            aria-invalid={!!errors.phone}
            className={inputClass}
            {...register("phone")}
          />
          {errors.phone && (
            <p className="text-xs text-red-600" role="alert">
              {errors.phone.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-danphe-text">
            Email address{requiredMarks ? " *" : ""}
          </label>
          <input
            id="email"
            type="email"
            placeholder="Email address"
            aria-invalid={!!errors.email}
            className={inputClass}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-red-600" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="message" className="block text-sm font-medium text-danphe-text">
          Message{requiredMarks ? " *" : ""}
        </label>
        <textarea
          id="message"
          placeholder="Your message..."
          rows={5}
          aria-invalid={!!errors.message}
          className="w-full resize-none rounded-xl border border-danphe-border bg-white/80 px-4 py-3 text-sm text-danphe-text outline-none transition-all placeholder:text-danphe-text-light/50 focus-visible:ring-2 focus-visible:ring-danphe-accent/30 focus-visible:border-danphe-accent/50"
          {...register("message")}
        />
        {errors.message && (
          <p className="text-xs text-red-600" role="alert">
            {errors.message.message}
          </p>
        )}
      </div>

      {status === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex items-center gap-2 rounded-full bg-danphe-accent px-8 py-3 font-semibold text-white shadow-glow-accent transition-all hover:bg-danphe-accent-light disabled:opacity-60"
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        Send Message
      </button>
    </form>
  );
}
