import type { Metadata } from "next";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { Mail, ArrowRight, Building2, MapPin, Briefcase } from "lucide-react";

export const metadata: Metadata = {
  title: "Career",
  description:
    "Career opportunities at Danphe Health — do your best work at Danphe and grow with our team in Kathmandu, Nepal.",
  alternates: { canonical: "/careers" },
};

const JOBS = [
  {
    title: "Senior React Developer",
    department: "Engineering",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "We are looking for an experienced React developer to join our frontend team working on Danphe HMIS.",
  },
  {
    title: "QA Engineer",
    department: "Quality Assurance",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "Join our QA team to ensure the highest quality of our hospital management software.",
  },
];

export default function CareersPage() {
  return (
    <>
      <PageHero
        title="Career opportunities"
        subtitle={<span className="text-2xl font-medium text-danphe-accent-light sm:text-3xl">Do your best work at Danphe</span>}
      />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <div>
                <p className="mb-6 leading-relaxed text-danphe-text">
                  Danphe Health is here to provide you a learning platform not only on technical aspects but also on
                  emotional and social arenas. We invite you to be a part of our amazing success story through exciting
                  growth opportunities. Our company can proudly say that we as employers feel employees&apos; as valuable
                  assets, who are provided guidance and support in a dynamic environment.
                </p>
                <p className="mb-8 leading-relaxed text-danphe-text-light">
                  Check out our open roles below – if you don&apos;t see one that matches your talents, please send
                  message on{" "}
                  <a href="mailto:info@danphehealth.com" className="font-medium text-danphe-accent hover:underline">
                    info@danphehealth.com
                  </a>
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <a
                    href="mailto:info@danphehealth.com"
                    className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-danphe-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light"
                  >
                    <Mail className="mr-2 h-4 w-4" aria-hidden />
                    Send Your Resume
                  </a>
                  <a
                    href="/company"
                    className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-danphe-border px-4 py-2 text-sm font-medium text-danphe-primary transition-all hover:bg-danphe-bg-alt"
                  >
                    Learn About Us
                    <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Open Positions</h2>
            <p className="mt-3 text-danphe-text-light">
              Explore exciting career opportunities at Danphe Health
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JOBS.map((job, i) => (
              <Reveal key={job.title} delay={i * 0.08}>
                <div className="h-full rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-shadow hover:shadow-lg">
                  <div className="p-6">
                    <h3 className="mb-4 text-lg font-bold text-danphe-primary">{job.title}</h3>
                    <div className="mb-4 space-y-2 text-sm text-danphe-text-light">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                        <span>{job.department}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 shrink-0 text-danphe-accent" aria-hidden />
                        <span>{job.type}</span>
                      </div>
                    </div>
                    <p className="mb-5 text-sm leading-relaxed text-danphe-text-light">{job.description}</p>
                    <a
                      href={`mailto:careers@danphehealth.com?subject=${encodeURIComponent(`Application for ${job.title}`)}`}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-danphe-primary px-3 text-sm font-medium text-white shadow-xs transition-all hover:bg-danphe-primary-light"
                    >
                      Apply via Email
                    </a>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
