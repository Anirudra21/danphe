"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Stethoscope,
  SlidersHorizontal,
  Cloud,
  HeartPulse,
  Building2,
  Code2,
  Eye,
  Unlock,
  Users,
  Wallet,
  Globe,
  Server,
  ShieldCheck,
  MonitorSmartphone,
  type LucideIcon,
} from "lucide-react";

export interface FeatureCard {
  title: string;
  description: string;
  icon: LucideIcon;
  variant?: "gradient" | "glass" | "white";
  /** tailwind span classes for bento layouts */
  span?: string;
  /** large watermark icon inside gradient card */
  watermark?: boolean;
}

interface FeatureSectionProps {
  label: string;
  heading: string;
  subtitle: string;
  cards: FeatureCard[];
  /** grid classes */
  grid: string;
  variant: "bento-1" | "bento-2" | "cards-white" | "cards-glass";
  bg: string;
  dot?: boolean;
}

const ICONS = {
  Stethoscope, SlidersHorizontal, Cloud, HeartPulse, Building2, Code2, Eye, Unlock, Users, Wallet, Globe, Server, ShieldCheck, MonitorSmartphone,
};

function Card({ card, index }: { card: FeatureCard; index: number }) {
  const reduced = useReducedMotion();
  const Icon = card.icon;
  const isGradient = card.variant === "gradient";

  if (isGradient) {
    return (
      <motion.div
        initial={reduced ? undefined : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.6, delay: index * 0.1 }}
        className={`relative h-full overflow-hidden rounded-3xl bg-gradient-to-br from-danphe-primary to-danphe-primary-light p-8 text-white shadow-premium-lg md:p-10 ${
          card.span ?? ""
        }`}
      >
        {card.watermark && (
          <div className="pointer-events-none absolute -top-8 -right-8 rotate-12 opacity-[0.07]" aria-hidden>
            <Icon className="h-40 w-40" aria-hidden />
          </div>
        )}
        <div className="relative">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 md:mb-5 md:h-14 md:w-14">
            <Icon className="h-6 w-6 text-white" aria-hidden />
          </div>
          <h3 className="font-heading mb-3 text-lg font-semibold md:text-xl md:text-2xl">{card.title}</h3>
          <p className="max-w-lg text-sm leading-relaxed text-white/90">{card.description}</p>
        </div>
      </motion.div>
    );
  }

  const base =
    card.variant === "white"
      ? "rounded-2xl border border-danphe-border/30 bg-white p-6 shadow-premium transition-shadow hover:shadow-premium-lg md:p-8"
      : "glass rounded-2xl p-6 shadow-premium transition-shadow hover:shadow-premium-lg md:p-8";

  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      className={`group h-full ${base} ${card.span ?? ""}`}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-danphe-accent/10 md:h-14 md:w-14">
        <Icon className="h-6 w-6 text-danphe-accent" aria-hidden />
      </div>
      <h3 className="font-heading mb-2 text-base font-semibold text-danphe-text md:text-lg">{card.title}</h3>
      <p className="text-sm leading-relaxed text-danphe-text">{card.description}</p>
    </motion.div>
  );
}

export function FeatureSection({ label, heading, subtitle, cards, grid, bg, dot }: FeatureSectionProps) {
  const reduced = useReducedMotion();
  return (
    <section className={`relative ${bg} py-20 md:py-28`} aria-label={label}>
      {dot && <div className="dot-pattern-light pointer-events-none absolute inset-0" aria-hidden />}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          className="mb-12 text-center"
          initial={reduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-heading mb-4 text-3xl font-bold text-danphe-primary md:text-4xl">{heading}</h2>
          <p className="mx-auto max-w-2xl text-base text-danphe-text">{subtitle}</p>
          <div className="mx-auto mt-5 h-1 w-20 rounded-full bg-gradient-to-r from-danphe-accent to-danphe-primary-light" aria-hidden />
        </motion.div>
        <div className={`grid gap-6 ${grid}`}>
          {cards.map((card, i) => (
            <Card key={card.title} card={card} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/** Pre-configured feature sections for the home page */
export function TrustedSoftwareSection() {
  return (
    <FeatureSection
      label="Features"
      heading="We Provide Trusted and Best Software"
      subtitle="All-in-one hospital management solution for seamless operations"
      bg="bg-danphe-bg-light"
      dot
      grid="sm:grid-cols-2 lg:grid-cols-3"
      variant="bento-1"
      cards={[
        {
          title: "Built By Doctors For Doctors",
          description: "We have your efficiency and ease in mind, so we have developed an user-friendly solution.",
          icon: ICONS.Stethoscope,
          variant: "gradient",
          span: "sm:col-span-2 lg:col-span-2",
        },
        {
          title: "Customizable & Scalable",
          description:
            "We built it from the bottom up, so we can customize to your needs. Also, as your business grows, Danphe can scale to meet your demands",
          icon: ICONS.SlidersHorizontal,
        },
        {
          title: "Cloudbase Service",
          description: "We offer both on premises and cloud based services catering to your needs.",
          icon: ICONS.Cloud,
        },
      ]}
    />
  );
}

export function WhyDanpheSection() {
  return (
    <FeatureSection
      label="Why Danphe"
      heading="Why Healthcare Institutions Choose DANPHE"
      subtitle="The only HMIS built by doctors, for doctors — with the flexibility of open source."
      bg="bg-danphe-bg-light"
      dot
      grid="lg:grid-cols-3"
      variant="cards-white"
      cards={[
        {
          title: "Built by Healthcare Professionals",
          description:
            "Developed with deep domain expertise from doctors and hospital administrators who understand real clinical workflows.",
          icon: ICONS.HeartPulse,
          variant: "white",
        },
        {
          title: "Proven in Production",
          description:
            "Battle-tested across 60+ hospitals handling millions of patient records, billing cycles, and clinical workflows daily.",
          icon: ICONS.Building2,
          variant: "white",
        },
        {
          title: "Open-Source Freedom",
          description:
            "Full access to source code. No vendor lock-in. Customize, extend, and integrate DANPHE to fit your exact hospital requirements.",
          icon: ICONS.Code2,
          variant: "white",
        },
      ]}
    />
  );
}

export function OpenSourceSection() {
  return (
    <FeatureSection
      label="Why Open-Source HMIS"
      heading="Why Open-Source HMIS?"
      subtitle="Transparency, flexibility, and community-driven innovation — the foundation of trustworthy healthcare software."
      bg="bg-white"
      grid="sm:grid-cols-2 lg:grid-cols-4"
      variant="cards-glass"
      cards={[
        {
          title: "Full Transparency",
          description: "Review, audit, and verify every line of code. Complete visibility into how your patient data is handled.",
          icon: ICONS.Eye,
          variant: "glass",
        },
        {
          title: "No Vendor Lock-in",
          description: "Own your data and infrastructure. Migrate, customize, and extend without restrictions.",
          icon: ICONS.Unlock,
          variant: "glass",
        },
        {
          title: "Community Driven",
          description:
            "Benefit from contributions, bug fixes, and feature requests from a global community of healthcare technology professionals.",
          icon: ICONS.Users,
          variant: "glass",
        },
        {
          title: "Cost Effective",
          description:
            "Eliminate expensive licensing fees. Open-source means lower total cost of ownership with enterprise-grade capabilities.",
          icon: ICONS.Wallet,
          variant: "glass",
        },
      ]}
    />
  );
}

export function TechnologySection() {
  return (
    <FeatureSection
      label="Technology"
      heading="Built on Modern Technology"
      subtitle="Designed for reliability, scalability, and performance in mission-critical healthcare environments."
      bg="bg-danphe-bg-light"
      dot
      grid="lg:grid-cols-3"
      variant="bento-2"
      cards={[
        {
          title: "100% Web-Based",
          description:
            "Access your hospital management system from any device with a modern web browser. No installations, no compatibility issues — just seamless access from anywhere.",
          icon: ICONS.MonitorSmartphone,
          variant: "gradient",
          span: "lg:col-span-2",
          watermark: true,
        },
        {
          title: "Scalable Architecture",
          description:
            "From small clinics to large multi-specialty hospitals, Danphe scales with your organization. Handle increasing patient volumes and complex workflows effortlessly.",
          icon: ICONS.Server,
          variant: "glass",
        },
        {
          title: "Secure by Design",
          description:
            "Built with security best practices including role-based access, audit trails, and data encryption to protect sensitive patient information.",
          icon: ICONS.ShieldCheck,
          variant: "glass",
        },
      ]}
    />
  );
}
