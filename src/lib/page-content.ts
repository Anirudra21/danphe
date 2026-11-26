/**
 * Page content registry — the single source of truth for every editable
 * section on the non-home public pages.
 *
 * Each page declares its sections; each section declares typed fields plus a
 * DEFAULTS payload. This registry drives:
 *   1. the admin "Pages" module (dynamic forms rendered from the field defs),
 *   2. API validation (zod schemas derived from the field defs),
 *   3. the public renderers (DB rows merged over DEFAULTS),
 *   4. the seed script (rows created from DEFAULTS).
 *
 * Convention: a saved section may leave a field empty — empty strings/arrays
 * fall back to the DEFAULTS value at render time, so the public site never
 * renders a blank heading because an editor cleared a field.
 */

// ---------------------------------------------------------------------------
// Field types
// ---------------------------------------------------------------------------

export interface TextField {
  type: "text";
  key: string;
  label: string;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
}

export interface TextareaField {
  type: "textarea";
  key: string;
  label: string;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  required?: boolean;
}

/** List of short strings — one per line in the admin UI. */
export interface LinesField {
  type: "lines";
  key: string;
  label: string;
  hint?: string;
  max?: number;
}

export interface NumberField {
  type: "number";
  key: string;
  label: string;
  min?: number;
  max?: number;
  required?: boolean;
}

/** Image URL (picked from the media library or a static path). */
export interface ImageField {
  type: "image";
  key: string;
  label: string;
  /** companion field key storing the alt text */
  altKey?: string;
}

/** Repeatable group of scalar/lines fields. */
export interface ObjectListField {
  type: "object-list";
  key: string;
  label: string;
  itemLabel: string;
  fields: SectionField[];
  min?: number;
  max?: number;
}

export type SectionField =
  | TextField
  | TextareaField
  | LinesField
  | NumberField
  | ImageField
  | ObjectListField;

export interface PageSectionDef {
  /** "<page>.<section>" — the PageSection.key */
  key: string;
  /** admin-facing label */
  title: string;
  description?: string;
  fields: SectionField[];
  defaults: Record<string, unknown>;
}

export interface PageDef {
  /** route slug — the PageSeo key as well */
  key: string;
  title: string;
  path: string;
  description?: string;
  sections: PageSectionDef[];
  /** tabular entity managed alongside this page (rendered as a second tab) */
  entity?: "team" | "jobs" | "news";
  entityLabel?: string;
}

// ---------------------------------------------------------------------------
// Shared field builders (keeps the registry readable)
// ---------------------------------------------------------------------------

const heading = (key = "heading", label = "Heading"): TextField => ({
  type: "text",
  key,
  label,
  maxLength: 200,
  required: true,
});

const subtitle = (label = "Subtitle"): TextField => ({
  type: "text",
  key: "subtitle",
  label,
  maxLength: 300,
});

const body = (key = "body", label = "Text", rows = 4): TextareaField => ({
  type: "textarea",
  key,
  label,
  rows,
  maxLength: 2000,
});

// ---------------------------------------------------------------------------
// Page registry
// ---------------------------------------------------------------------------

export const PAGES: PageDef[] = [
  // ------------------------------------------------------------------- company
  {
    key: "company",
    title: "Company",
    path: "/company",
    description: "About Imark Digital, values, pillars, team, services and support.",
    entity: "team",
    entityLabel: "Team Members",
    sections: [
      {
        key: "company.hero",
        title: "Hero",
        fields: [
          { type: "lines", key: "title", label: "Title lines", hint: "Each line renders on its own row.", max: 4 },
          subtitle("Subtitle"),
        ],
        defaults: {
          title: [
            "Transforming Healthcare with",
            "Innovation and Compassionate Expertise",
          ],
          subtitle: "Incorporate decision support systems and evidence-based practices for enhanced clinical care.",
        },
      },
      {
        key: "company.about",
        title: "About",
        fields: [
          heading(),
          { type: "text", key: "lead", label: "Lead-in line", maxLength: 200 },
          body("body", "About text", 6),
          { type: "image", key: "image1", label: "Image 1", altKey: "image1Alt" },
          { type: "text", key: "image1Alt", label: "Image 1 alt text", maxLength: 150 },
          { type: "image", key: "image2", label: "Image 2", altKey: "image2Alt" },
          { type: "text", key: "image2Alt", label: "Image 2 alt text", maxLength: 150 },
        ],
        defaults: {
          heading: "Empowering Healthcare Through Customized Software Solutions",
          lead: "Harnessing Technology to Transform Healthcare Delivery Worldwide",
          body: "Imark Digital Pvt. Ltd. in Kathmandu, Nepal, delivers tailored healthcare software solutions globally. With over 15 years of experience, we offer cost-effective IT services, leveraging advanced technical skills and a dedicated team of 130+ professionals. Our expertise includes customizable applications, risk assessment, and decision analytics, ensuring clients receive innovative solutions to meet their specific needs.",
          image1: "/images/company/team-at-work.jpg",
          image1Alt: "Danphe team at work",
          image2: "/images/company/office.jpg",
          image2Alt: "Danphe office",
        },
      },
      {
        key: "company.choose",
        title: "Choose Danphe For",
        fields: [
          heading(),
          subtitle(),
          {
            type: "object-list",
            key: "cards",
            label: "Cards",
            itemLabel: "Card",
            max: 8,
            fields: [
              { type: "text", key: "title", label: "Card title", maxLength: 100, required: true },
              body("body", "Card text", 4),
            ],
          },
        ],
        defaults: {
          heading: "Choose Danphe For",
          subtitle:
            "DANPHE offers a top-notch, affordable Hospital Management Information System with a decade of leadership and quality commitment.",
          cards: [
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
          ],
        },
      },
      {
        key: "company.pillars",
        title: "Pillars of Strength",
        fields: [
          heading(),
          subtitle(),
          {
            type: "object-list",
            key: "stats",
            label: "Stats",
            itemLabel: "Stat",
            max: 6,
            fields: [
              { type: "number", key: "value", label: "Value", min: 0, max: 1000000, required: true },
              { type: "text", key: "suffix", label: "Suffix", maxLength: 8 },
              { type: "text", key: "label", label: "Label", maxLength: 80, required: true },
            ],
          },
        ],
        defaults: {
          heading: "Unveiling Our Pillars of Strength",
          subtitle:
            "The Core Attributes and Values that Propel Danphe Forward in Excellence, Innovation, and Client-Centric Success.",
          stats: [
            { value: 15, suffix: "", label: "Years of Experience" },
            { value: 55, suffix: "", label: "Hospitals and Clinics" },
            { value: 130, suffix: "", label: "Employees" },
            { value: 30, suffix: "", label: "HIMS Modules" },
          ],
        },
      },
      {
        key: "company.team",
        title: "Team Section",
        description: "Headings for the team grid; members are managed in the Team Members tab.",
        fields: [heading(), subtitle()],
        defaults: {
          heading: "Professional Team Members of DANPHE",
          subtitle: "Tailored Technologies for Global Healthcare Challenges",
        },
      },
      {
        key: "company.solutions",
        title: "Solutions & Services Overview",
        fields: [
          heading(),
          subtitle(),
          {
            type: "object-list",
            key: "groups",
            label: "Groups",
            itemLabel: "Group",
            max: 8,
            fields: [
              { type: "text", key: "title", label: "Group title", maxLength: 150, required: true },
              body("intro", "Intro text", 4),
              { type: "lines", key: "features", label: "Feature chips", hint: "One feature per line.", max: 30 },
            ],
          },
        ],
        defaults: {
          heading: "DANPHE Solutions & Services Overview",
          subtitle:
            "Innovative DANPHE solutions streamline healthcare management for enhanced efficiency and patient-centric care.",
          groups: [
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
          ],
        },
      },
      {
        key: "company.support",
        title: "Support Services",
        fields: [
          heading(),
          body("body", "Section text", 5),
          { type: "text", key: "lead", label: "Bullet list lead-in", maxLength: 120 },
          { type: "lines", key: "items", label: "Support bullets", max: 15 },
          { type: "image", key: "image", label: "Image", altKey: "imageAlt" },
          { type: "text", key: "imageAlt", label: "Image alt text", maxLength: 150 },
        ],
        defaults: {
          heading: "DANPHE Support Services",
          body: "We at Imark Digital (DANPHE) give equal emphasis to our personnel, ensuring they understand what customer care and customer delight are all about. Therefore, the management themselves oversee all activities relating to customer services.",
          lead: "We serve you better with:",
          items: [
            "9 am to 9 pm call support; 10 pm to 8 am remote support.",
            "Emergency onsite visits available.",
            "Access to expert technical support.",
            "Remote diagnostic support with defined KPIs.",
            "All issues resolved within one working day.",
            "Prompt email service and screen sharing support.",
            "Regular customer feedback and satisfaction research.",
          ],
          image: "/images/company/support-team.jpg",
          imageAlt: "Danphe support team",
        },
      },
      {
        key: "company.cta",
        title: "Closing CTA",
        fields: [
          heading(),
          body("text", "Text", 4),
          { type: "text", key: "primaryLabel", label: "Primary button label", maxLength: 60 },
          { type: "text", key: "primaryHref", label: "Primary button link", maxLength: 300 },
          { type: "text", key: "secondaryLabel", label: "Secondary button label", maxLength: 60 },
          { type: "text", key: "secondaryHref", label: "Secondary button link", maxLength: 300 },
        ],
        defaults: {
          heading: "Ready to Transform Your Healthcare Management?",
          text: "Join us in embracing the future of healthcare administration, where every aspect of your practice is optimized for enhanced patient care and operational excellence.",
          primaryLabel: "Schedule a Demo",
          primaryHref: "/schedule-a-demo",
          secondaryLabel: "Explore Solutions",
          secondaryHref: "/solutions",
        },
      },
    ],
  },

  // ------------------------------------------------------------------- careers
  {
    key: "careers",
    title: "Careers",
    path: "/careers",
    description: "Culture intro, contact emails and the open positions list.",
    entity: "jobs",
    entityLabel: "Job Openings",
    sections: [
      {
        key: "careers.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          { type: "text", key: "subtitle", label: "Subtitle", maxLength: 150 },
        ],
        defaults: {
          title: "Career opportunities",
          subtitle: "Do your best work at Danphe",
        },
      },
      {
        key: "careers.intro",
        title: "Culture Intro",
        fields: [
          body("p1", "Paragraph 1", 6),
          body("p2", "Paragraph 2", 6),
          { type: "text", key: "contactEmail", label: "Contact email (shown in paragraph 2)", maxLength: 150 },
          { type: "text", key: "primaryLabel", label: "Primary button label", maxLength: 60 },
          { type: "text", key: "primaryHref", label: "Primary button link", maxLength: 300 },
          { type: "text", key: "secondaryLabel", label: "Secondary button label", maxLength: 60 },
          { type: "text", key: "secondaryHref", label: "Secondary button link", maxLength: 300 },
        ],
        defaults: {
          p1: "Danphe Health is here to provide you a learning platform not only on technical aspects but also on emotional and social arenas. We invite you to be a part of our amazing success story through exciting growth opportunities. Our company can proudly say that we as employers feel employees' as valuable assets, who are provided guidance and support in a dynamic environment.",
          p2: "Check out our open roles below – if you don't see one that matches your talents, please send message on",
          contactEmail: "info@danphehealth.com",
          primaryLabel: "Send Your Resume",
          primaryHref: "mailto:info@danphehealth.com",
          secondaryLabel: "Learn About Us",
          secondaryHref: "/company",
        },
      },
      {
        key: "careers.positions",
        title: "Open Positions",
        description: "Headings and the application email; jobs are managed in the Job Openings tab.",
        fields: [
          heading(),
          subtitle(),
          { type: "text", key: "applyEmail", label: "Apply email", maxLength: 150 },
          { type: "text", key: "applyLabel", label: "Apply button label", maxLength: 60 },
        ],
        defaults: {
          heading: "Open Positions",
          subtitle: "Explore exciting career opportunities at Danphe Health",
          applyEmail: "careers@danphehealth.com",
          applyLabel: "Apply via Email",
        },
      },
    ],
  },

  // --------------------------------------------------------------- news-events
  {
    key: "news-events",
    title: "News & Events",
    path: "/news-events",
    description: "Hero and card labels; articles are managed in the News Posts tab.",
    entity: "news",
    entityLabel: "News Posts",
    sections: [
      {
        key: "news-events.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
          { type: "text", key: "postedInLabel", label: "Date label", maxLength: 40 },
          { type: "text", key: "postedByLabel", label: "Author label", maxLength: 40 },
        ],
        defaults: {
          title: "News & Events",
          subtitle: "Stay updated with the latest happenings and upcoming events from Danphe HIMS!",
          postedInLabel: "Posted in:",
          postedByLabel: "Posted by:",
        },
      },
    ],
  },

  // ------------------------------------------------------------------- contact
  {
    key: "contact",
    title: "Contact",
    path: "/contact",
    description: "Enquiry cards and map title. Address, email and the map itself come from Site Settings.",
    sections: [
      {
        key: "contact.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          { type: "text", key: "emailPrefix", label: "Email prefix", maxLength: 30 },
        ],
        defaults: {
          title: "Contact Us",
          emailPrefix: "Email:",
        },
      },
      {
        key: "contact.cards",
        title: "Enquiry Cards",
        fields: [
          {
            type: "object-list",
            key: "cards",
            label: "Cards",
            itemLabel: "Card",
            min: 1,
            max: 6,
            fields: [
              { type: "text", key: "title", label: "Card title", maxLength: 120, required: true },
              { type: "text", key: "email", label: "Email", maxLength: 150 },
              { type: "text", key: "phone", label: "Phone", maxLength: 40 },
            ],
          },
        ],
        defaults: {
          cards: [
            {
              title: "For Sales Enquiry",
              email: "yubraj.parajuli@danphecare.com",
              phone: "+977-9852088004",
            },
            {
              title: "For Hospital Technical Support",
              email: "support@danphecare.com",
              phone: "+977-9802332018",
            },
            {
              title: "For Business Partner / Agent",
              email: "yubraj.parajuli@danphecare.com",
              phone: "+977-9852088004",
            },
          ],
        },
      },
      {
        key: "contact.map",
        title: "Map",
        fields: [{ type: "text", key: "mapTitle", label: "Map title (iframe title)", maxLength: 120 }],
        defaults: {
          mapTitle: "Danphe Health Office Location",
        },
      },
    ],
  },

  // ----------------------------------------------------------------- solutions
  {
    key: "solutions",
    title: "Solutions",
    path: "/solutions",
    description: "Hero and section headings. Modules and plans come from their own admin modules.",
    sections: [
      {
        key: "solutions.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 150, required: true },
          subtitle(),
          { type: "text", key: "ctaLabel", label: "Hero CTA label", maxLength: 60 },
        ],
        defaults: {
          title: "Unleash Efficiency with Our HIMS Modules!",
          subtitle:
            "Discover streamlined healthcare finances with our revolutionary HIMS billing modules—ensuring precision, efficiency, and compliance for healthcare providers.",
          ctaLabel: "Schedule a Demo",
        },
      },
      {
        key: "solutions.core",
        title: "Core Modules Section",
        fields: [
          heading(),
          { type: "text", key: "tagline", label: "Tagline", maxLength: 200 },
        ],
        defaults: {
          heading: "Explore our HIMS Module",
          tagline: "Precision in Healthcare Information Management",
        },
      },
      {
        key: "solutions.additional",
        title: "Additional Modules Section",
        fields: [heading()],
        defaults: {
          heading: "Additional Modules",
        },
      },
      {
        key: "solutions.plans",
        title: "Plans Section",
        fields: [heading(), subtitle()],
        defaults: {
          heading: "Find the Platform that is Right for You",
          subtitle: "Align it with your audience, content, and goals for maximum impact and growth.",
        },
      },
    ],
  },

  // ------------------------------------------------------------------- clients
  {
    key: "clients",
    title: "Clients",
    path: "/clients",
    description: "Hero. The client list itself comes from the Clients admin module.",
    sections: [
      {
        key: "clients.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
        ],
        defaults: {
          title: "Our Clients",
          subtitle: "Trusted by 53+ hospitals and healthcare institutions across Nepal and beyond",
        },
      },
    ],
  },

  // --------------------------------------------------------------------- faqs
  {
    key: "faqs",
    title: "FAQs",
    path: "/faqs",
    description: "Hero. Questions come from the FAQs admin module.",
    sections: [
      {
        key: "faqs.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
        ],
        defaults: {
          title: "Frequently Asked Questions",
          subtitle: "Everything you need to know about DANPHE HMIS",
        },
      },
    ],
  },

  // --------------------------------------------------------- schedule-a-demo
  {
    key: "schedule-a-demo",
    title: "Schedule a Demo",
    path: "/schedule-a-demo",
    description: "Hero and intro text of the demo request page.",
    sections: [
      {
        key: "schedule-a-demo.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
        ],
        defaults: {
          title: "Schedule a demo",
          subtitle:
            "Thank you for your interest! We would be delighted to learn more about your practice and provide you with comprehensive information about Danphe.",
        },
      },
      {
        key: "schedule-a-demo.intro",
        title: "Intro Text",
        fields: [body("text", "Text above the form", 3)],
        defaults: {
          text: "Kindly complete the form, and our dedicated sales associate will contact you within the next 24 hours",
        },
      },
    ],
  },

  // -------------------------------------------------------- danphe-community
  {
    key: "danphe-community",
    title: "Danphe Community",
    path: "/danphe-community",
    description: "Coming-soon page copy.",
    sections: [
      {
        key: "danphe-community.content",
        title: "Content",
        fields: [
          { type: "text", key: "backLabel", label: "Back link label", maxLength: 60 },
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          { type: "text", key: "text", label: "Subtitle", maxLength: 200 },
          { type: "text", key: "notifyText", label: "Notify text", maxLength: 200 },
          { type: "text", key: "inputPlaceholder", label: "Email placeholder", maxLength: 60 },
          { type: "text", key: "buttonLabel", label: "Button label", maxLength: 40 },
          { type: "text", key: "successText", label: "Success message", maxLength: 200 },
        ],
        defaults: {
          backLabel: "Go Back To Home",
          title: "We will be live soon",
          text: "Get notified when we launch.",
          notifyText: "",
          inputPlaceholder: "Enter your email",
          buttonLabel: "Subscribe",
          successText: "Thank you! We will notify you when we go live.",
        },
      },
    ],
  },

  // ------------------------------------------------------ terms-and-conditions
  {
    key: "terms-and-conditions",
    title: "Terms & Conditions",
    path: "/terms-and-conditions",
    description: "Legal page copy.",
    sections: [
      {
        key: "terms-and-conditions.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
        ],
        defaults: {
          title: "Terms & Conditions",
          subtitle: "Please read these terms carefully before using our website.",
        },
      },
      {
        key: "terms-and-conditions.body",
        title: "Terms Body",
        fields: [
          { type: "text", key: "sectionTitle", label: "Section title", maxLength: 150 },
          { type: "lines", key: "paragraphs", label: "Paragraphs", max: 20 },
          { type: "lines", key: "leadIn", label: "Bullet lead-in line", max: 3 },
          { type: "lines", key: "bullets", label: "Bullets", max: 20 },
          { type: "text", key: "closingLabel", label: "Closing label", maxLength: 120 },
          body("closingText", "Closing text", 2),
        ],
        defaults: {
          sectionTitle: "Terms And Conditions",
          paragraphs: [
            "Welcome to the DANPHE website. By continuing to browse and use this website, you agree to comply with and be bound by the following terms and conditions of use, which, together with our privacy policy, govern Imark Digital Technologies' relationship with you concerning this website. If you disagree with any part of these terms and conditions, please refrain from using our website.",
            "The terms 'Imark Digital,' 'DANPHE,' 'us,' or 'we' refer to the owner of the website whose registered office is located in Kathmandu, Nepal. Our company registration number is 150593/72/073. The term 'you' refers to the user or viewer of our website.",
          ],
          leadIn: ["The use of this website is subject to the following terms of use:"],
          bullets: [
            "The content of the pages of this website is for your general information and use only. It is subject to change without notice.",
            "This website uses cookies to monitor browsing preferences. If you allow cookies to be used, the following personal information may be stored by us for use by third parties.",
            "Neither we nor any third parties provide any warranty or guarantee as to the accuracy, timeliness, performance, completeness, or suitability of the information and materials found or offered on this website for any particular purpose. You acknowledge that such information and materials may contain inaccuracies or errors, and we expressly exclude liability for any such inaccuracies or errors to the fullest extent permitted by law.",
            "Your use of any information or materials on this website is entirely at your own risk, for which we shall not be liable. It is your responsibility to ensure that any products, services, or information available through this website meet your specific requirements.",
          ],
          closingLabel: "Company registration number:",
          closingText: "150593/72/073 (Imark Digital Pvt. Ltd., Kathmandu, Nepal)",
        },
      },
    ],
  },

  // ----------------------------------------------------------- privacy-policy
  {
    key: "privacy-policy",
    title: "Privacy Policy",
    path: "/privacy-policy",
    description: "Legal page copy.",
    sections: [
      {
        key: "privacy-policy.hero",
        title: "Hero",
        fields: [
          { type: "text", key: "title", label: "Title", maxLength: 120, required: true },
          subtitle(),
        ],
        defaults: {
          title: "Privacy Policy",
          subtitle: "How we collect, use, and protect your personal information.",
        },
      },
      {
        key: "privacy-policy.intro",
        title: "Intro",
        fields: [{ type: "lines", key: "paragraphs", label: "Paragraphs", max: 10 }],
        defaults: {
          paragraphs: [
            "At DANPHECARE / DANPHE HEALTH, we are committed to protecting your privacy. This Privacy Policy outlines how we collect, use, disclose, and safeguard your personal information when you visit our websites www.danphecare.com or www.danphehealth.com (hereafter referred to as the \"Service\").",
            "By using the Service, you consent to the data practices described in this Privacy Policy. If you do not agree with the data practices described herein, you should not use the Service.",
          ],
        },
      },
      {
        key: "privacy-policy.sections",
        title: "Policy Sections",
        fields: [
          {
            type: "object-list",
            key: "sections",
            label: "Sections",
            itemLabel: "Section",
            max: 20,
            fields: [
              { type: "text", key: "title", label: "Section title", maxLength: 150, required: true },
              { type: "lines", key: "paragraphs", label: "Paragraphs", max: 10 },
              { type: "lines", key: "bullets", label: "Bullets", max: 15 },
            ],
          },
        ],
        defaults: {
          sections: [
            {
              title: "Collection of Personal Information",
              paragraphs: [
                "We may collect personal information that you voluntarily provide to us when you use the Service. The types of personal information we may collect include, but are not limited to:",
              ],
              bullets: [
                "Name",
                "Contact information such as email, phone number, preferences, and interests",
                "Other information relevant to customer surveys and/or offers",
                "We may also collect non-personal information automatically when you use the Service, such as your IP address, browser type, operating system, and usage details.",
              ],
            },
            {
              title: "Use of Information",
              paragraphs: ["We may use the information we collect for various purposes, including but not limited to:"],
              bullets: [
                "Providing and maintaining the Service",
                "Personalizing your experience",
                "Improving the Service",
                "Communicating with you",
                "Responding to your inquiries",
                "Sending you promotional information",
              ],
            },
            {
              title: "Disclosure of Information",
              paragraphs: ["We may disclose your personal information to third parties only in the following circumstances:"],
              bullets: [
                "With your consent",
                "To comply with legal obligations",
                "To protect and defend our rights or property",
                "In connection with a merger, acquisition, or sale of assets",
                "We will not sell, rent, or lease your personal information to third parties.",
              ],
            },
            {
              title: "Security of Information",
              paragraphs: [
                "We are committed to ensuring the security of your personal information. However, no method of transmission over the internet or electronic storage is 100% secure. Therefore, we cannot guarantee absolute security.",
              ],
              bullets: [],
            },
            {
              title: "Links to Other Websites",
              paragraphs: [
                "The Service may contain links to third-party websites that are not operated by us. We have no control over, and assume no responsibility for, the content, privacy policies, or practices of any third-party websites.",
              ],
              bullets: [],
            },
            {
              title: "Children's Privacy",
              paragraphs: [
                "The Service is not intended for use by children under the age of 16. We do not knowingly collect personal information from children under 16.",
                "If you are a parent or guardian and believe that your child has provided us with personal information, please contact us so that we can take appropriate action.",
              ],
              bullets: [],
            },
            {
              title: "Changes to This Privacy Policy",
              paragraphs: [
                "We reserve the right to update or change this Privacy Policy at any time. Any changes will be effective immediately upon posting the updated Privacy Policy on the Service.",
              ],
              bullets: [],
            },
            {
              title: "Contact Us",
              paragraphs: [],
              bullets: ["Phone: +977 1 4416468 / 4444217", "Email: info@danphecare.com"],
            },
          ],
        },
      },
      {
        key: "privacy-policy.closing",
        title: "Closing",
        fields: [body("text", "Closing paragraph", 3)],
        defaults: {
          text: "By using the Service, you signify your acceptance of this Privacy Policy. If you do not agree with this Privacy Policy, please do not use the Service.",
        },
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

export function getPageDef(key: string): PageDef | undefined {
  return PAGES.find((p) => p.key === key);
}

export function getSectionDef(sectionKey: string): PageSectionDef | undefined {
  const pageKey = sectionKey.split(".")[0];
  return getPageDef(pageKey)?.sections.find((s) => s.key === sectionKey);
}

/** Every registered section key (used by the seed and the admin list API). */
export const ALL_SECTION_KEYS: string[] = PAGES.flatMap((p) => p.sections.map((s) => s.key));

/** Default content for a section (the seed payload / render fallback). */
export function sectionDefaults(sectionKey: string): Record<string, unknown> {
  return getSectionDef(sectionKey)?.defaults ?? {};
}

/** All field keys of a section flattened (for zod derivation). */
export function sectionFieldKeys(sectionKey: string): string[] {
  const def = getSectionDef(sectionKey);
  if (!def) return [];
  return def.fields.map((f) => f.key);
}
