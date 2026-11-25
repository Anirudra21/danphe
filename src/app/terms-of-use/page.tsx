import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms of Use for the Danphe Health website and HIMS/EMR solutions.",
  alternates: { canonical: "/terms-of-use" },
};

const SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By accessing the Danphe Health website, you agree to be bound by these Terms of Use and our Privacy Policy. If you do not agree with any part of these terms, please discontinue use of the website.",
  },
  {
    title: "2. Use of the Website",
    body: "You may use this website for lawful purposes only, such as learning about our products, requesting demonstrations and contacting our team. You agree not to attempt to gain unauthorized access to any part of the website, its servers, or connected systems.",
  },
  {
    title: "3. Intellectual Property",
    body: "All content on this website — including text, graphics, logos, images and the Danphe Health name — is the property of Imark Digital Pvt. Ltd. or its licensors and is protected by applicable intellectual property laws. The Danphe HMIS source code is distributed under an open-source license; refer to the project repository for the applicable license terms.",
  },
  {
    title: "4. Product Information",
    body: "Descriptions of Danphe Health modules, features and availability are provided for general information. While we strive for accuracy, we make no warranty that every listed feature is available in every deployment or subscription plan.",
  },
  {
    title: "5. Limitation of Liability",
    body: "To the maximum extent permitted by law, Imark Digital Pvt. Ltd. shall not be liable for any indirect, incidental or consequential damages arising from the use of this website or reliance on its content.",
  },
  {
    title: "6. Third-Party Links",
    body: "This website may contain links to third-party websites such as maps and social networks. We are not responsible for the content or privacy practices of those sites.",
  },
  {
    title: "7. Governing Law",
    body: "These Terms of Use are governed by the laws of Nepal. Any disputes shall be subject to the exclusive jurisdiction of the courts of Kathmandu, Nepal.",
  },
  {
    title: "8. Contact",
    body: "Questions about these terms may be sent to info@danphehealth.com or raised at Imark Digital Pvt. Ltd., Dillibazar, Kathmandu, Nepal.",
  },
];

export default function TermsOfUsePage() {
  return (
    <>
      <PageHero title="Terms of Use" subtitle="The terms governing use of the Danphe Health website." />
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
