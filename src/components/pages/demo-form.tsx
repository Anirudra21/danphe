"use client";

import { useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronsUpDown, Loader2, Send, CheckCircle2, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRIES, HOSPITAL_TYPES, INSTITUTION_SIZES } from "@/data/form-options";

const demoSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(5, "A valid phone number is required").max(30, "Phone number is too long"),
  country: z.string().min(1, "Please select a country"),
  address: z.string().min(3, "Address is required"),
  organization: z.string().min(2, "Organization name is required"),
  institutionSize: z.string().optional(),
  hospitalType: z.string().min(1, "Please select a hospital type"),
  message: z.string().optional(),
});

type DemoValues = z.infer<typeof demoSchema>;

const labelClass = "text-sm leading-none font-medium select-none";
const inputClass =
  "flex h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-red-600" role="alert">
      {message}
    </p>
  );
}

export function DemoForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [countryOpen, setCountryOpen] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<DemoValues>({
    resolver: zodResolver(demoSchema),
    defaultValues: { country: "", institutionSize: "", hospitalType: "" },
    mode: "onBlur",
  });

  const country = watch("country");
  const hospitalType = watch("hospitalType");
  const institutionSize = watch("institutionSize");

  const countryLabel = useMemo(
    () => (country ? (COUNTRIES as readonly string[]).find((c) => c === country) : "--Select Country--"),
    [country]
  );

  const onSubmit = async (values: DemoValues) => {
    setStatus("loading");
    setServerError("");
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to submit request");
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
      <div className="glass mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 rounded-3xl p-10 text-center shadow-premium-lg">
        <CheckCircle2 className="h-16 w-16 text-danphe-accent" aria-hidden />
        <h2 className="font-heading text-2xl font-bold text-danphe-primary">Request received!</h2>
        <p className="text-sm leading-relaxed text-danphe-text-light">
          Thank you for your interest in Danphe Health. Our dedicated sales associate will contact you within the next
          24 hours to schedule your personalized demo.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-2 rounded-full border-2 border-danphe-primary/20 px-6 py-2 text-sm font-semibold text-danphe-primary transition-all duration-300 hover:border-danphe-primary hover:bg-danphe-primary hover:text-white"
          type="button"
        >
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Schedule a demo form">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="demo-firstName" className={labelClass}>
            First Name *
          </label>
          <input id="demo-firstName" placeholder="First Name" required aria-invalid={!!errors.firstName} className={inputClass} {...register("firstName")} />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div className="space-y-2">
          <label htmlFor="demo-lastName" className={labelClass}>
            Last Name *
          </label>
          <input id="demo-lastName" placeholder="Last Name" required aria-invalid={!!errors.lastName} className={inputClass} {...register("lastName")} />
          <FieldError message={errors.lastName?.message} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="demo-email" className={labelClass}>
            Email address *
          </label>
          <input id="demo-email" type="email" placeholder="Email address" required aria-invalid={!!errors.email} className={inputClass} {...register("email")} />
          <FieldError message={errors.email?.message} />
        </div>
        <div className="space-y-2">
          <label htmlFor="demo-phone" className={labelClass}>
            Phone Number *
          </label>
          <input id="demo-phone" type="tel" placeholder="Phone Number" required aria-invalid={!!errors.phone} className={inputClass} {...register("phone")} />
          <FieldError message={errors.phone?.message} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="demo-country" className={labelClass}>
            Country *
          </label>
          <Controller
            name="country"
            control={control}
            render={({ field }) => (
              <Popover open={countryOpen} onOpenChange={setCountryOpen}>
                <PopoverTrigger asChild>
                  <button
                    id="demo-country"
                    type="button"
                    role="combobox"
                    aria-controls="demo-country-list"
                    aria-expanded={countryOpen}
                    aria-invalid={!!errors.country}
                    className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] [&_svg]:pointer-events-none [&_svg]:shrink-0"
                  >
                    <span className={country ? "" : "text-muted-foreground"}>{countryLabel}</span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50" aria-hidden />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search country..." />
                    <CommandList id="demo-country-list">
                      <CommandEmpty>
                        <span className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Search className="h-4 w-4" aria-hidden /> No country found.
                        </span>
                      </CommandEmpty>
                      <CommandGroup>
                        {(COUNTRIES as readonly string[]).map((c) => (
                          <CommandItem
                            key={c}
                            value={c}
                            onSelect={(val) => {
                              field.onChange(val === country ? "" : val);
                              setCountryOpen(false);
                            }}
                          >
                            <Check className={`mr-2 h-4 w-4 ${country === c ? "opacity-100" : "opacity-0"}`} aria-hidden />
                            {c}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
          />
          <FieldError message={errors.country?.message} />
        </div>
        <div className="space-y-2">
          <label htmlFor="demo-address" className={labelClass}>
            Address *
          </label>
          <input id="demo-address" placeholder="Address" required aria-invalid={!!errors.address} className={inputClass} {...register("address")} />
          <FieldError message={errors.address?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="demo-organization" className={labelClass}>
          Organization Name *
        </label>
        <input id="demo-organization" placeholder="Organization Name" required aria-invalid={!!errors.organization} className={inputClass} {...register("organization")} />
        <FieldError message={errors.organization?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="demo-size" className={labelClass}>
            Health Institution Size
          </label>
          <Select value={institutionSize} onValueChange={(v) => setValue("institutionSize", v)}>
            <SelectTrigger id="demo-size" className="w-full">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              {INSTITUTION_SIZES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label htmlFor="demo-type" className={labelClass}>
            Hospital Type *
          </label>
          <Select value={hospitalType} onValueChange={(v) => setValue("hospitalType", v, { shouldValidate: true })}>
            <SelectTrigger id="demo-type" className="w-full" aria-invalid={!!errors.hospitalType}>
              <SelectValue placeholder="--Select a Hospital Type--" />
            </SelectTrigger>
            <SelectContent>
              {HOSPITAL_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.hospitalType?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="demo-message" className={labelClass}>
          Message
        </label>
        <textarea
          id="demo-message"
          placeholder="Message"
          rows={4}
          className={`${inputClass} min-h-24 w-full resize-none`}
          {...register("message")}
        />
      </div>

      {status === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {serverError}
        </p>
      )}

      <p className="text-xs text-danphe-text-light">
        By clicking &quot;Submit&quot; I agree to the{" "}
        <a href="/privacy-policy" className="text-danphe-accent hover:underline">
          Privacy Policy
        </a>{" "}
        and{" "}
        <a href="/terms-and-conditions" className="text-danphe-accent hover:underline">
          Terms of Use
        </a>
        .
      </p>

      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-danphe-primary px-6 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        Request Now
      </button>
    </form>
  );
}
