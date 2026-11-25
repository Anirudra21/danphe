import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";

export const metadata: Metadata = {
  title: "Company",
  description:
    "About Imark Digital and Danphe Health — empowering healthcare through customized software solutions from Kathmandu, Nepal.",
  alternates: { canonical: "/company" },
};

const CHOOSE_CARDS = [
  {
    title: "Feature Rich",
    body: "DANPHE is a complete HMIS/EMR solutions that encompasses over 32 modules with all the features required to operate a hospital ranging from small to large size.",
  },
  {
    title: "User Friendly",
    body: "DANPHE HMIS offers an intuitive user interface, making it easy for users of all computer proficiency levels. Compatible with various devices, including tablets, laptops, desktops, and smartphones.",
  },
  {
    title: "Easy To Access",
    body: "DANPHE HMIS is a fully web-based system, enabling access and management of patient data and organization updates from anywhere in the world.",
  },
  {
    title: "Professional Appearance",
    body: "DANPHE HMIS enhances patient care with professional management of hospital data. Features like online appointment scheduling and fully integrated EMR and HER streamline patient and hospital management.",
  },
];

const PILLARS = [
  { value: 15, label: "Years of Experience" },
  { value: 55, label: "Hospitals and Clinics" },
  { value: 130, label: "Employees" },
  { value: 30, label: "HIMS Modules" },
];

const TEAM = [
  { name: "Ram P. Dhungana", role: "Chairman", photo: "/images/team/ram-dhungana.jpg" },
  { name: "Dr Prabhat Adhikari, MD", role: "Co-Founder and\nClinical Director", photo: "/images/team/prabhat-adhikari.jpg" },
  { name: "Shiv P Koirala", role: "Co-Founder and\nTechnical Director", photo: "/images/team/shiv-koirala.jpg" },
  { name: "Dr.Binod Dhungana, MD, MBA", role: "Co-founder and Director", photo: "/images/team/binod-dhungana.jpg" },
];

const SOLUTION_OVERVIEW = [
  {
    title: "Patient Management",
    intro:
      "DANPHE Patient Management involves comprehensive health services to assist patient in managing their health practices like online appointment, queue management through WEB and APP management.",
    features: [
      "Patient Master Setup",
      "Online Appointment Scheduling",
      "Patient Registration",
      "ADT (Admission, Discharge & Transfer)",
      "Referral Management",
      "Medical Records",
      "Queue & Token Management",
      "Patient APP",
    ],
  },
  {
    title: "Materials (goods) Management",
    intro:
      "Material management involves the process of planning and controlling material flows. It includes planning and procuring materials, supplier's evaluation and selection, purchasing, expenditure, receipt processing, warehousing and inventory and materials distribution (sub-store).",
    features: [
      "Procurement Management",
      "Inventory Management",
      "Assets Management",
      "Pharmacy Management",
      "Pharmacy Inventory Management",
      "Medical Inventory Management",
    ],
  },
  {
    title: "Revenue Management",
    intro:
      "Revenue management involves financial process facilities use to manage the administrative and clinical functions associated with claims processing, payment, billings, and revenue generation.",
    features: [
      "Patient Billing",
      "OP/IP Billing",
      "Discharge Billing",
      "Insurance Billing",
      "SSF Billing",
      "Core Accounting Management",
      "Vendor Payable",
      "Dr. Fraction (Sharing)",
    ],
  },
  {
    title: "DANPHE Telemedicine",
    intro:
      "DANPHE Telemedicine is a technology adopted for medicine, health, patients, organizations, and countries. It involves the use of ICT tools in the service of health and is a process that includes providers, users, and health organizations.",
    features: [
      "Doctor Scheduling",
      "Appointment Booking",
      "Online Patient Vital Inputs",
      "Online Video Consultations",
      "Medical Records Maintenance",
      "Doctor prescription",
      "Need based CHAT features",
    ],
  },
];

const SUPPORT_ITEMS = [
  "9 am to 9 pm call support; 10 pm to 8 am remote support.",
  "Emergency onsite visits available.",
  "Access to expert technical support.",
  "Remote diagnostic support with defined KPIs.",
  "All issues resolved within one working day.",
  "Prompt email service and screen sharing support.",
  "Regular customer feedback and satisfaction research.",
];

function SectionDivider() {
  return <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-danphe-accent" />;
}

export default function CompanyPage() {
  return (
    <>
      <PageHero
        title={
          <>
            Transforming Healthcare with
            <br className="hidden sm:block" /> Innovation and Compassionate Expertise
          </>
        }
        subtitle="Incorporate decision support systems and evidence-based practices for enhanced clinical care."
      />

      {/* About */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <div className="mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
              <h2 className="mb-4 text-2xl font-bold text-danphe-primary sm:text-3xl">
                Empowering Healthcare Through Customized Software Solutions
              </h2>
              <p className="mb-4 leading-relaxed text-danphe-text-light">
                Harnessing Technology to Transform Healthcare Delivery Worldwide
              </p>
              <p className="leading-relaxed text-danphe-text-light">
                Imark Digital Pvt. Ltd. in Kathmandu, Nepal, delivers tailored healthcare software solutions globally.
                With over 15 years of experience, we offer cost-effective IT services, leveraging advanced technical
                skills and a dedicated team of 130+ professionals. Our expertise includes customizable applications,
                risk assessment, and decision analytics, ensuring clients receive innovative solutions to meet their
                specific needs.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="grid grid-cols-2 gap-4">
                <Image
                  alt="Danphe team at work"
                  src="/images/company/team-at-work.jpg"
                  width={400}
                  height={300}
                  loading="lazy"
                  className="rounded-xl shadow-lg"
                />
                <Image
                  alt="Danphe office"
                  src="/images/company/office.jpg"
                  width={400}
                  height={300}
                  loading="lazy"
                  className="mt-8 rounded-xl shadow-lg"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Choose Danphe For */}
      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <SectionDivider />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Choose Danphe For</h2>
            <p className="mt-3 text-danphe-text-light">
              DANPHE offers a top-notch, affordable Hospital Management Information System with a decade of leadership
              and quality commitment.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CHOOSE_CARDS.map((card, i) => (
              <Reveal key={card.title} delay={i * 0.08}>
                <div className="h-full rounded-xl border border-danphe-border bg-card py-6 shadow-sm transition-shadow hover:shadow-lg">
                  <div className="p-6">
                    <h3 className="mb-3 text-lg font-bold text-danphe-primary">{card.title}</h3>
                    <p className="text-sm leading-relaxed text-danphe-text-light">{card.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pillars of strength */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <SectionDivider />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Unveiling Our Pillars of Strength</h2>
            <p className="mt-3 text-danphe-text-light">
              The Core Attributes and Values that Propel Danphe Forward in Excellence, Innovation, and Client-Centric
              Success.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {PILLARS.map((p, i) => (
              <Reveal key={p.label} delay={i * 0.08}>
                <div className="text-center">
                  <p className="text-3xl font-bold text-danphe-accent sm:text-4xl">{p.value}</p>
                  <p className="mt-2 text-sm text-danphe-text-light">{p.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <SectionDivider />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">Professional Team Members of DANPHE</h2>
            <p className="mt-3 text-danphe-text-light">Tailored Technologies for Global Healthcare Challenges</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((member, i) => (
              <Reveal key={member.name} delay={i * 0.08}>
                <div className="group h-full overflow-hidden rounded-xl border border-danphe-border bg-card py-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                  <div className="relative mx-auto mt-5 h-28 w-28 overflow-hidden rounded-full ring-3 ring-danphe-accent/20 ring-offset-2 transition-all duration-300 group-hover:ring-danphe-accent/50 sm:h-32 sm:w-32">
                    <Image
                      alt={member.name}
                      src={member.photo}
                      fill
                      sizes="128px"
                      loading="lazy"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="p-4 pb-5">
                    <h3 className="text-sm font-bold text-danphe-primary sm:text-base">{member.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-line text-danphe-text-light sm:text-sm">
                      {member.role}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Solutions & services overview */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-12 text-center">
            <SectionDivider />
            <h2 className="text-2xl font-bold text-danphe-primary sm:text-3xl">
              DANPHE Solutions &amp; Services Overview
            </h2>
            <p className="mt-3 text-danphe-text-light">
              Innovative DANPHE solutions streamline healthcare management for enhanced efficiency and patient-centric
              care.
            </p>
          </div>
          <div className="mb-12 space-y-12">
            {SOLUTION_OVERVIEW.map((group, gi) => (
              <Reveal key={group.title} delay={gi * 0.05}>
                <h3 className="mb-4 text-xl font-bold text-danphe-primary">{group.title}</h3>
                <p className="mb-4 leading-relaxed text-danphe-text-light">{group.intro}</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {group.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 rounded-lg bg-danphe-bg-light p-3">
                      <CheckIcon />
                      <span className="text-sm text-danphe-text">{f}</span>
                    </div>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Support services */}
      <section className="bg-danphe-bg-light py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <div>
                <div className="mb-4 h-1 w-12 rounded-full bg-danphe-accent" />
                <h2 className="mb-4 text-2xl font-bold text-danphe-primary sm:text-3xl">DANPHE Support Services</h2>
                <p className="mb-6 leading-relaxed text-danphe-text-light">
                  We at Imark Digital (DANPHE) give equal emphasis to our personnel, ensuring they understand what
                  customer care and customer delight are all about. Therefore, the management themselves oversee all
                  activities relating to customer services.
                </p>
                <p className="mb-6 font-medium text-danphe-primary">We serve you better with:</p>
                <ul className="space-y-3">
                  {SUPPORT_ITEMS.map((item) => (
                    <li key={item} className="flex gap-3">
                      <CheckIcon className="mt-0.5 h-5 w-5" />
                      <span className="leading-relaxed text-danphe-text">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <Image
                alt="Danphe support team"
                src="/images/company/support-team.jpg"
                width={600}
                height={450}
                loading="lazy"
                className="rounded-xl shadow-lg"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-danphe-primary via-danphe-dark to-danphe-primary py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -top-24 -left-24 h-72 w-72 animate-pulse rounded-full bg-danphe-accent/15 blur-3xl" />
          <div className="absolute -right-32 -bottom-32 h-96 w-96 animate-pulse rounded-full bg-danphe-primary-light/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 text-center">
          <h2 className="mb-4 text-2xl font-bold text-white sm:text-3xl">
            Ready to Transform Your Healthcare Management?
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-white/80 sm:text-lg">
            Join us in embracing the future of healthcare administration, where every aspect of your practice is
            optimized for enhanced patient care and operational excellence.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="/schedule-a-demo"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-danphe-primary px-6 text-sm font-medium text-white transition-all hover:bg-danphe-primary-light"
            >
              Schedule a Demo
            </a>
            <a
              href="/solutions"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/30 px-6 text-sm font-medium text-white transition-all hover:bg-white/10"
            >
              Explore Solutions
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-4 w-4 shrink-0 text-danphe-accent"}
      aria-hidden="true"
    >
      <path d="M21.801 10A10 10 0 1 1 17 3.335" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}
