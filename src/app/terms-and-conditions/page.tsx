import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { LegalSection, LegalP } from "@/components/shared/legal-blocks";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions governing the use of the DANPHE Health website.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function TermsAndConditionsPage() {
  return (
    <>
      <PageHero title="Terms & Conditions" subtitle="Please read these terms carefully before using our website." />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4">
          <div className="space-y-10 leading-relaxed text-danphe-text">
            <LegalSection title="Terms And Conditions">
              <p>
                Welcome to the DANPHE website. By continuing to browse and use this website, you agree to comply with
                and be bound by the following terms and conditions of use, which, together with our privacy policy,
                govern Imark Digital Technologies’ relationship with you concerning this website. If you disagree with
                any part of these terms and conditions, please refrain from using our website.
              </p>
              <p>
                The terms ‘Imark Digital,’ ‘DANPHE,’ ‘us,’ or ‘we’ refer to the owner of the website whose registered
                office is located in Kathmandu, Nepal. Our company registration number is{" "}
                <strong className="font-semibold">150593/72/073</strong>. The term ‘you’ refers to the user or viewer of
                our website.
              </p>
              <p>The use of this website is subject to the following terms of use:</p>
              <ul className="list-none space-y-3 pl-0">
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
                  <span>
                    The content of the pages of this website is for your general information and use only. It is
                    subject to change without notice.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
                  <span>
                    This website uses cookies to monitor browsing preferences. If you allow cookies to be used, the
                    following personal information may be stored by us for use by third parties.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
                  <span>
                    Neither we nor any third parties provide any warranty or guarantee as to the accuracy, timeliness,
                    performance, completeness, or suitability of the information and materials found or offered on
                    this website for any particular purpose. You acknowledge that such information and materials may
                    contain inaccuracies or errors, and we expressly exclude liability for any such inaccuracies or
                    errors to the fullest extent permitted by law.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danphe-accent" aria-hidden />
                  <span>
                    Your use of any information or materials on this website is entirely at your own risk, for which we
                    shall not be liable. It is your responsibility to ensure that any products, services, or
                    information available through this website meet your specific requirements.
                  </span>
                </li>
              </ul>
              <LegalP label="Company registration number:">
                150593/72/073 (Imark Digital Pvt. Ltd., Kathmandu, Nepal)
              </LegalP>
            </LegalSection>
          </div>
        </div>
      </section>
    </>
  );
}
