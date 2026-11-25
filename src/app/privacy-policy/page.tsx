import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { LegalSection, LegalBullet, LegalP } from "@/components/shared/legal-blocks";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we collect, use, and protect your personal information.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero title="Privacy Policy" subtitle="How we collect, use, and protect your personal information." />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="space-y-10 leading-relaxed text-danphe-text">
              <p>
                At DANPHECARE / DANPHE HEALTH, we are committed to protecting your privacy. This Privacy Policy
                outlines how we collect, use, disclose, and safeguard your personal information when you visit our
                websites{" "}
                <a
                  className="text-danphe-accent underline hover:no-underline"
                  href="http://www.danphecare.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.danphecare.com
                </a>{" "}
                or{" "}
                <a
                  className="text-danphe-accent underline hover:no-underline"
                  href="http://www.danphehealth.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.danphehealth.com
                </a>{" "}
                (hereafter referred to as the “Service”).
              </p>
              <p>
                By using the Service, you consent to the data practices described in this Privacy Policy. If you do not
                agree with the data practices described herein, you should not use the Service.
              </p>

              <LegalSection title="Collection of Personal Information">
                <p>
                  We may collect personal information that you voluntarily provide to us when you use the Service. The
                  types of personal information we may collect include, but are not limited to:
                </p>
                <ul className="list-none space-y-3 pl-0">
                  <LegalBullet>Name</LegalBullet>
                  <LegalBullet>
                    Contact information such as email, phone number, preferences, and interests
                  </LegalBullet>
                  <LegalBullet>Other information relevant to customer surveys and/or offers</LegalBullet>
                </ul>
                <p>
                  We may also collect non-personal information automatically when you use the Service, such as your IP
                  address, browser type, operating system, and usage details.
                </p>
              </LegalSection>

              <LegalSection title="Use of Information">
                <p>We may use the information we collect for various purposes, including but not limited to:</p>
                <ul className="list-none space-y-3 pl-0">
                  <LegalBullet>Providing and maintaining the Service</LegalBullet>
                  <LegalBullet>Personalizing your experience</LegalBullet>
                  <LegalBullet>Improving the Service</LegalBullet>
                  <LegalBullet>Communicating with you</LegalBullet>
                  <LegalBullet>Responding to your inquiries</LegalBullet>
                  <LegalBullet>Sending you promotional information</LegalBullet>
                </ul>
              </LegalSection>

              <LegalSection title="Disclosure of Information">
                <p>We may disclose your personal information to third parties only in the following circumstances:</p>
                <ul className="list-none space-y-3 pl-0">
                  <LegalBullet>With your consent</LegalBullet>
                  <LegalBullet>To comply with legal obligations</LegalBullet>
                  <LegalBullet>To protect and defend our rights or property</LegalBullet>
                  <LegalBullet>In connection with a merger, acquisition, or sale of assets</LegalBullet>
                </ul>
                <p>We will not sell, rent, or lease your personal information to third parties.</p>
              </LegalSection>

              <LegalSection title="Security of Information">
                <p>
                  We are committed to ensuring the security of your personal information. However, no method of
                  transmission over the internet or electronic storage is 100% secure. Therefore, we cannot guarantee
                  absolute security.
                </p>
              </LegalSection>

              <LegalSection title="Links to Other Websites">
                <p>
                  The Service may contain links to third-party websites that are not operated by us. We have no control
                  over, and assume no responsibility for, the content, privacy policies, or practices of any
                  third-party websites.
                </p>
              </LegalSection>

              <LegalSection title="Children’s Privacy">
                <p>
                  The Service is not intended for use by children under the age of 16. We do not knowingly collect
                  personal information from children under 16.
                </p>
                <p>
                  If you are a parent or guardian and believe that your child has provided us with personal
                  information, please contact us so that we can take appropriate action.
                </p>
              </LegalSection>

              <LegalSection title="Changes to This Privacy Policy">
                <p>
                  We reserve the right to update or change this Privacy Policy at any time. Any changes will be
                  effective immediately upon posting the updated Privacy Policy on the Service.
                </p>
              </LegalSection>

              <LegalSection title="Contact Us">
                <LegalP label="Phone:">+977 1 4416468 / 4444217</LegalP>
                <LegalP label="Email:">
                  <a href="mailto:info@danphecare.com" className="text-danphe-accent underline hover:no-underline">
                    info@danphecare.com
                  </a>
                </LegalP>
              </LegalSection>

              <p>
                By using the Service, you signify your acceptance of this Privacy Policy. If you do not agree with this
                Privacy Policy, please do not use the Service.
              </p>
            </div>
        </div>
      </section>
    </>
  );
}
