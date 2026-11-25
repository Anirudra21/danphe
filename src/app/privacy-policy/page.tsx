import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Danphe Health — how we collect, use and protect your personal information.",
  alternates: { canonical: "/privacy-policy" },
};

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you contact Danphe Health through our website forms (contact form, demo request or newsletter subscription), we collect the information you provide directly to us, such as your name, email address, phone number, organization details and any message content. We also collect standard technical information such as browser type and pages visited, used solely for analytics and security purposes.",
  },
  {
    title: "2. How We Use Information",
    body: "We use the information we collect to respond to your enquiries, schedule product demonstrations, provide technical support, send requested newsletters or product updates, and improve our website and services. We do not sell or rent your personal information to third parties.",
  },
  {
    title: "3. Data Security",
    body: "Danphe Health applies industry-standard safeguards to protect your information, including role-based access control, data encryption in transit and at rest, and audit trails. While no system can guarantee absolute security, we continuously review our practices to keep your data safe.",
  },
  {
    title: "4. Cookies",
    body: "Our website may use essential cookies to remember your preferences and anonymous analytics cookies to understand how the site is used. You can control or disable cookies through your browser settings at any time.",
  },
  {
    title: "5. Your Rights",
    body: "You may request access to, correction of, or deletion of the personal information we hold about you by writing to info@danphehealth.com. We will respond to verified requests within a reasonable timeframe.",
  },
  {
    title: "6. Updates to This Policy",
    body: "We may update this Privacy Policy from time to time. The latest version will always be available on this page with the effective date shown above.",
  },
  {
    title: "7. Contact",
    body: "For questions about this Privacy Policy, contact Imark Digital Pvt. Ltd., Dillibazar, Kathmandu, Nepal — email info@danphehealth.com or phone +977-9852088004.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero title="Privacy Policy" subtitle="How Danphe Health collects, uses and protects your information." />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl space-y-8 px-4">
          <p className="text-sm text-danphe-text-light">Effective date: January 1, 2024</p>
          {SECTIONS.map((s) => (
            <div key={s.title} className="rounded-xl border border-danphe-border/50 bg-danphe-bg-light/50 p-6">
              <h2 className="mb-3 text-lg font-bold text-danphe-primary">{s.title}</h2>
              <p className="text-sm leading-relaxed text-danphe-text-light">{s.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
