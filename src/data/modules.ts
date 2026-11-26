export interface ModuleFeature {
  label: string;
}

export interface Module {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  icon: string;
  image: string;
  imageAlt: string;
  features: string[];
  /** First four features shown by default in the home module explorer */
  keyFeatures: string[];
  /** Optional per-module SEO overrides (admin module editor) */
  seoTitle?: string;
  seoDescription?: string;
}

export const MODULES: Module[] = [
  {
    slug: "patient-administration",
    title: "Patient Administration",
    tagline: "Enhancing Patient Care and Staff Incentives",
    description:
      "This system assists patients in scheduling appointments online, as well as registering walk-in patients. It facilitates the collection of demographic, insurance, and other essential information related to patients for treatment. It also incorporates billing for outpatient, inpatient, and discharge services, among others. The incentive module deals with calculating and managing incentives for hospital staff, including doctors, nurses, and other staff members. It involves features such as defining incentive plans, tracking performance, and calculating incentives.",
    icon: "/images/modules/icons/patient-administration.svg",
    image: "/images/modules/patient-administration.jpg",
    imageAlt: "Patient Administration module of Danphe Health HIMS",
    features: [
      "Online/ Phone/ Physical appointments",
      "General information of patients",
      "Follow-up patient management",
      "Doctor/ Department management",
      "Referral management (third party referral)",
      "Referral management (inter-departmental)",
      "Tests items, billing items and other services billing management",
      "Health package billing management",
      "Membership and schemes management",
      "Zero price item-wise billing",
      "Referred by, Prescriber and Performer auto captured",
      "Dr. Fraction configuration",
      "Multi-Level Auto fraction setups and captures",
      "Payment management with account integration",
    ],
    keyFeatures: [
      "Online/ Phone/ Physical appointments",
      "General information of patients",
      "Follow-up patient management",
      "Doctor/ Department management",
    ],
  },
  {
    slug: "opd-management",
    title: "OPD Management",
    tagline: "In Person OPD Management",
    description:
      "An organized OPD is crucial for managing a large number of patients attended by multiple doctors. The complete cycle of an effective OPD, from registration through patient history, diagnosis, and prescriptions, is efficiently stored and managed by DANPHE Software. The system enhances functionality with health insurance and SSF tracking, alongside the integration of ICDX codes. It boasts powerful reporting capabilities, enabling the scanning and storage of comprehensive patient demographics, including X-rays, ultrasound images, pathology reports, and other diagnostic documents.",
    icon: "/images/modules/icons/opd-management.svg",
    image: "/images/modules/opd-management.jpg",
    imageAlt: "OPD Management module of Danphe Health HIMS",
    features: [
      "OPD Appointments",
      "OPD Registration",
      "OPD Charges",
      "Medical Observation",
      "Consultant wise OPD",
      "Case wise/ Department wise OPD",
      "Procedure and clinical services requests",
      "LAB service request",
      "Pharmacy service request",
    ],
    keyFeatures: [
      "OPD Appointments",
      "OPD Registration",
      "OPD Charges",
      "Medical Observation",
    ],
  },
  {
    slug: "ipd-management",
    title: "IPD Management",
    tagline: "The Comprehensive Inpatient Management Solution",
    description:
      "The Complete Inpatient Management Module efficiently handles all inpatient functionalities in your hospital, from patient registration to billing, along with comprehensive tracking of patient records. Featuring built-in ward management and nursing station management, as well as ICU and NICU availability, the IPD offers a 360-degree view of the entire admitted patient's journey from admission to discharge.",
    icon: "/images/modules/icons/ipd-management.svg",
    image: "/images/modules/ipd-management.jpg",
    imageAlt: "IPD Management module of Danphe Health HIMS",
    features: [
      "Wards, Floor, Room & Bed Configuration",
      "Bed occupation status",
      "Admission and bed allocation (live)",
      "Payment receipts",
      "Medical observation and Nursing notes",
      "LAB & Radiology Investigation requests",
      "Procedure and clinical services requests",
      "Patient payment and dues reports",
    ],
    keyFeatures: [
      "Wards, Floor, Room & Bed Configuration",
      "Bed occupation status",
      "Admission and bed allocation (live)",
      "Payment receipts",
    ],
  },
  {
    slug: "ot-management",
    title: "OT Management",
    tagline: "Innovations in Operation Theater Management",
    description:
      "The Operation Theater module facilitates the scheduling of operation theaters, surgical teams, patient tracking, operation theater rosters, and notes, along with managing death and birth certificates. The purpose of OT management is to optimize the utilization of operation theaters, reduce patient wait times, and ensure timely and efficient surgical procedures.",
    icon: "/images/modules/icons/ot-management.svg",
    image: "/images/modules/ot-management.jpg",
    imageAlt: "OT Management module of Danphe Health HIMS",
    features: [
      "OT Scheduling of the patient",
      "Team of Doctors/ Assistance involved in the operations",
      "Consent forms",
      "OT Reporting's",
      "Birth/ Death Certificates",
    ],
    keyFeatures: [
      "OT Scheduling of the patient",
      "Team of Doctors/ Assistance involved in the operations",
      "Consent forms",
      "OT Reporting's",
    ],
  },
  {
    slug: "ssf-management",
    title: "SSF Management",
    tagline: "SSF Insurance Scheme Management Module for Hospitals",
    description:
      "This module aids in managing the Social Security Fund (SSF) insurance scheme in hospitals. It supports registration, billing, pharmacy, and claim management and is equipped with API integration with the SSF system.",
    icon: "/images/modules/icons/ssf-management.svg",
    image: "/images/modules/ssf-management.jpg",
    imageAlt: "SSF Management module of Danphe Health HIMS",
    features: [
      "SSF rate list mapping with hospital item lists",
      "Eligibility mapping of the SSF patient via API",
      "Balance sync and update as per SSF",
      "Claim booking in SSF",
      "Claim submission",
      "Copayment management",
      "Integration with accounting module so as to book the sales etc.",
    ],
    keyFeatures: [
      "SSF rate list mapping with hospital item lists",
      "Eligibility mapping of the SSF patient via API",
      "Balance sync and update as per SSF",
      "Claim booking in SSF",
    ],
  },
  {
    slug: "pathology-software",
    title: "Pathology Software",
    tagline: "Automating Processes and Enhancing Efficiency",
    description:
      "The Pathology Lab Management module facilitates the definition of laboratory tests, supporting fully configurable laboratory test reports that can be ordered for both outpatients and inpatients instantaneously.",
    icon: "/images/modules/icons/pathology-software.svg",
    image: "/images/modules/pathology-software.jpg",
    imageAlt: "Pathology Software module of Danphe Health HIMS",
    features: [
      "Receive investigation request from OP/IP department",
      "Receipt printing",
      "Investigation sample collection",
      "Patient and test sticker printing",
      "Integration with patient billing system",
      "Generate investigation reports",
      "Warning and alerts for abnormal reports",
      "Report output to PDF",
      "Report validation before dispatch",
    ],
    keyFeatures: [
      "Receive investigation request from OP/IP department",
      "Receipt printing",
      "Investigation sample collection",
      "Patient and test sticker printing",
    ],
  },
  {
    slug: "pharmacy",
    title: "Pharmacy",
    tagline: "Optimizing Workflow and Administration",
    description:
      "The pharmacy module encompasses both central and distributed pharmacies, incorporating several functional units such as stock tracking, ordering, and receiving medicines from vendors.",
    icon: "/images/modules/icons/pharmacy.svg",
    image: "/images/modules/pharmacy.jpg",
    imageAlt: "Pharmacy module of Danphe Health HIMS",
    features: [
      "Purchase and orders",
      "Good receipt notes/ Purchase returns",
      "Drugs/ Medical supplies to patients and wards",
      "Batch and expiry management",
      "Fast moving/ Nonmoving drugs",
      "Stock transfer between sub-stores",
      "Stock re-order reports",
      "Drug stocks",
      "Supplies outstanding etc.",
    ],
    keyFeatures: [
      "Purchase and orders",
      "Good receipt notes/ Purchase returns",
      "Drugs/ Medical supplies to patients and wards",
      "Batch and expiry management",
    ],
  },
  {
    slug: "inventory-management",
    title: "Inventory Management",
    tagline: "Streamlined Inventory Control",
    description:
      "The inventory module spans across the entire hospital, encompassing wards, OT, pharmacy, and other departments, regulating the complete stock movement throughout the institution.",
    icon: "/images/modules/icons/inventory-management.svg",
    image: "/images/modules/inventory-management.jpg",
    imageAlt: "Inventory Management module of Danphe Health HIMS",
    features: [
      "Purchase Indents & Approval",
      "Quotation & Follow-ups",
      "PO generation",
      "Goods receipts",
      "Purchase invoicing and returns",
      "Goods issue to different department",
      "Stock reorder management",
      "Suppliers outstanding",
      "Financial posting to account section",
    ],
    keyFeatures: [
      "Purchase Indents & Approval",
      "Quotation & Follow-ups",
      "PO generation",
      "Goods receipts",
    ],
  },
  {
    slug: "queue-management",
    title: "Queue Management",
    tagline: "Efficient Patient Flow Management",
    description:
      "The queue management feature in DANPHE HIMS is utilized to manage patient queues and prioritize patient flow within the hospital. It ensures that patients are attended to promptly and efficiently, thereby reducing waiting times and enhancing patient satisfaction.",
    icon: "/images/modules/icons/queue-management.svg",
    image: "/images/modules/queue-management.jpg",
    imageAlt: "Queue Management module of Danphe Health HIMS",
    features: [
      "Queue display",
      "Appointment scheduling with token number",
      "Patient tracking with status",
      "Patient check-in",
    ],
    keyFeatures: [
      "Queue display",
      "Appointment scheduling with token number",
      "Patient tracking with status",
      "Patient check-in",
    ],
  },
];

export function getModule(slug: string): Module | undefined {
  return MODULES.find((m) => m.slug === slug);
}
