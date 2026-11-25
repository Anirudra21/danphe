export interface Testimonial {
  name: string;
  logo: string;
  quote: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    name: "Mark International Kidney Center",
    logo: "/images/clients/mark-international-kidney-center.png",
    quote:
      "MI Kidney Centre is focusing on spreading Dialysis services in different districts of Nepal, prioritizing rural cities with frequent screening and awareness programs for Kidney diseases.",
  },
  {
    name: "Buddhanilkantha Healthcare Pvt. Ltd.",
    logo: "/images/clients/buddhanilkantha-healthcare.png",
    quote:
      "A team of doctors committed to providing affordable and high-quality basic medical services believes in preventing and reducing illness within an affordable setup.",
  },
  {
    name: "Charak Hospital Pvt. Ltd.",
    logo: "/images/clients/charak-hospital.jpg",
    quote:
      "Charak Memorial Hospital strives for excellence in quality, hygiene, and technology, meeting public health needs in the Western Region through innovation and cost-effective solutions.",
  },
];

export interface FAQ {
  question: string;
  answer: string;
}

export const FAQS: FAQ[] = [
  {
    question: "Why DANPHE is different from other available in the market",
    answer:
      "DANPHE is the only HMIS built by doctors, for doctors. It is designed from deep clinical experience rather than generic software templates, so every workflow — from OPD registration to discharge summaries — mirrors how hospitals actually operate. Being open-source and enterprise-grade, it offers complete transparency, no vendor lock-in, and the flexibility to customize every module to your institution's exact requirements.",
  },
  {
    question: "What are the security aspects of DANPHE?",
    answer:
      "DANPHE is secure by design. It enforces role-based access control so staff only see what they are authorized to see, maintains complete audit trails of every action, and protects sensitive patient information with data encryption both in transit and at rest. Regular security reviews and an open codebase let your team audit every line of code.",
  },
  {
    question:
      "Is it true that extremely less time is required to implement DANPHE HMIS?",
    answer:
      "Yes. DANPHE is 100% web-based, so there are no lengthy workstation installations. Pre-configured workflows, rapid data migration tooling and a dedicated onboarding team mean most hospitals go live in a matter of weeks, not months — without disrupting daily operations.",
  },
  {
    question:
      "Is DANPHE HMIS suitable for all small to big healthcare institution?",
    answer:
      "Absolutely. DANPHE scales from small clinics and diagnostic centers to large multi-specialty teaching hospitals. Its modular architecture lets you start with the essentials — such as OPD and billing — and add IPD, OT, pharmacy, lab and inventory modules as your institution grows.",
  },
  {
    question:
      "Is it possible to transfer the entire existing data to the newly implemented DANPHE System?",
    answer:
      "Yes. Our migration specialists map and transfer your existing patient records, billing data and inventories into DANPHE with validation at every step, so you keep full continuity of history while switching to a modern platform.",
  },
  {
    question:
      "Does Imark Digital offer after sales support services for DANPHE HMIS System?",
    answer:
      "Yes. Imark Digital provides dedicated 24/7 after-sales support with a responsive help desk, regular updates, and on-site assistance in Nepal. Our support engineers know healthcare operations first-hand, ensuring issues are resolved quickly and thoroughly.",
  },
];
