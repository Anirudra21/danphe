export interface AdditionalModule {
  title: string;
  description: string;
  icon: "radiology" | "finance" | "hr" | "emergency" | "telehealth" | "insurance";
}

export const ADDITIONAL_MODULES: AdditionalModule[] = [
  {
    title: "Radiology Management",
    icon: "radiology",
    description:
      "The radiology module allows you to choose from multiple tests and promptly make the results available. It is designed to seamlessly integrate medical imaging into the complete clinical workflow, including registration, billing, test report entry, levels, interface with machines, and covers various reports such as radiology, X-ray, ultrasound, CT scan, and report printing, among others.",
  },
  {
    title: "Finance And Account Management",
    icon: "finance",
    description:
      "The financial module oversees and efficiently manages the entire monetary flow, ensuring transparency and accountability to optimize financial goals.",
  },
  {
    title: "HR & Payroll Management",
    icon: "hr",
    description:
      "The HR & Payroll Management module encompasses routine activities of HRD and tasks related to existing employees, including attendance and leave management, loan processing, TOTA registers, and onboarding of new hires, including contractual employees.",
  },
  {
    title: "Emergency Management",
    icon: "emergency",
    description:
      "The Emergency module assists in registering and managing emergency cases and patients. It tracks the triage of the patient, manages billing, and records the outcome of patients. The purpose of the module is to effectively manage emergency patients and their associated information, thereby enhancing emergency treatment and patient management.",
  },
  {
    title: "Telehealth Application",
    icon: "telehealth",
    description:
      "Telehealth applications enable healthcare providers to deliver medical services remotely to patients via video conferencing or other electronic communication technologies. These applications allow healthcare providers to diagnose and treat patients who are unable to visit the clinic or hospital in person. Additionally, telehealth applications reduce the risk of infection for both patients and healthcare providers.",
  },
  {
    title: "Health Insurance",
    icon: "insurance",
    description:
      "DANPHE incorporates the GoVN-HIB module, seamlessly managing insurance processes to settle patient bills covered under insurance policies. It facilitates patient eligibility verification for reimbursement purposes, making tracking claim statuses hassle-free within our DANPHE application.",
  },
];

export interface PlatformPlan {
  name: string;
  description?: string;
  highlight?: boolean;
  items: string[];
}

export const PLATFORM_PLANS: PlatformPlan[] = [
  {
    name: "Basic",
    items: [
      "Patient Appointment (Web Based) & Registration System",
      "Patient Billing System (OP/IP/Discharge etc.)",
      "Dr. Fraction (Sharing) System- General",
      "Dr. Fraction (Sharing) System- Dynamic",
      "Patient Admision, Discharge and Transfer (ADT)",
      "Laboratory Management System (LAB)",
      "Radiology Management System",
      "Pharmacy Management System",
      "Procurement & Inventory Management System",
      "Inventory Sub-Store Management System",
      "Assets Management System",
      "Integrated Accounting Management System",
      "Personal (Staff) Information Management System",
      "Staff Leave Management System",
      "Staff Payroll Management System",
      "Attendance Management System (Realtime Sync through Biometric Devices)",
      "Emergency Management System",
      "In-Patient Clinical Management System",
      "Out-Patient Clinical Management System",
      "Nursing Station Management System",
      "OT Management System",
      "Medical Discharge Summary Management System (ward-wise)",
      "Medical Record Management System (General-Manual Entry)",
      "Medical Record Management System (Integrated with EMR)",
      "Patient Queue Management System",
      "Patient Appointment (Mobile APP-Android)",
      "Managerial Reporting with DASHBOARD",
    ],
  },
  {
    name: "Advance",
    highlight: true,
    items: [
      "Specific ADD-ONS Integration Modules",
      "Government Health Insurance Integration with Real time Claim Management",
      "Social Security Fund (SSF) Integration",
      "Ex-Servicemen Contributory Health Scheme (ECHS) Integration.",
      "Online Payment Integration with Online Appointment System (Digital Wallets, Debit Cards, Credit Cards etc)",
      "Teleconsultation Platform",
      "Online Consultation Platform (Telemedicine Service) with EMR integration",
      "LIS & PACS Integration",
      "LAB Machine Interfacing (Bi-Directional)",
      "PACS Integration with DANPHE HMIS",
    ],
  },
];
