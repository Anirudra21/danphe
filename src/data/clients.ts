export interface Client {
  name: string;
  /** local logo path, when the client has one */
  logo?: string;
}

/** Clients with logos (assets under /images/clients/) */
const LOGO_CLIENTS: { name: string; logo: string }[] = [
  { name: "Mark International Kidney Center", logo: "/images/clients/mark-international-kidney-center.png" },
  { name: "National Trauma Center (NAMS)", logo: "/images/clients/national-trauma-center.png" },
  { name: "Manipal College of Medical Science", logo: "/images/clients/manipal-college-of-medical-science.png" },
  { name: "Tilganga Institute of Ophthalmology (Tilganga)", logo: "/images/clients/tilganga-institute-of-ophthalmology.png" },
  { name: "APF (Armed Police Force) Hospital", logo: "/images/clients/apf-hospital.png" },
  { name: "Hope International College & Hospital Pvt. Ltd.", logo: "/images/clients/hope-international-college-hospital.png" },
  { name: "Center for American Medical Specialists (CAMS)", logo: "/images/clients/center-for-american-medical-specialists.png" },
  { name: "Anamiwa Health & Wellness Pvt. Ltd.", logo: "/images/clients/anamiwa-health-wellness.png" },
  { name: "We care Health Center Pvt. Ltd.", logo: "/images/clients/we-care-health-center.png" },
  { name: "Buddhanilkantha Healthcare Pvt. Ltd.", logo: "/images/clients/buddhanilkantha-healthcare.png" },
  { name: "DanpheCare Pvt. Ltd.", logo: "/images/clients/danphecare.png" },
  { name: "J & J Hospital", logo: "/images/clients/j-and-j-hospital.png" },
  { name: "Path Minds Pvt. Ltd.", logo: "/images/clients/path-minds.png" },
  { name: "Siddhartha Nagar City Hospital Pvt.Ltd.", logo: "/images/clients/siddhartha-nagar-city-hospital.png" },
  { name: "United Hospital Pvt. Ltd.", logo: "/images/clients/united-hospital.png" },
  { name: "Charak Hospital Pvt. Ltd.", logo: "/images/clients/charak-hospital.jpg" },
  { name: "Fishtail Hospital Pvt. Ltd.", logo: "/images/clients/fishtail-hospital.png" },
  { name: "Manakamana Hospital Pvt. Ltd.", logo: "/images/clients/manakamana-hospital.png" },
  { name: "Maya Metro Hospital pvt. Ltd.", logo: "/images/clients/maya-metro-hospital.png" },
  { name: "Neuro Cardio Hospital", logo: "/images/clients/neuro-cardio-hospital.png" },
  { name: "Manmohan Hospital", logo: "/images/clients/manmohan-hospital.jpg" },
  { name: "Lumbini Provincial Hospital", logo: "/images/clients/lumbini-provincial-hospital.png" },
  { name: "SGM Hospital Pvt. Ltd", logo: "/images/clients/sgm-hospital.png" },
];

/** Clients without logos (rendered with initial-letter avatars) */
const INITIAL_CLIENTS: string[] = [
  "Medi Plus Hospital Pvt. Ltd.",
  "Padma Nursing Home Pvt. Ltd.",
  "Kaligandaki Diagnostic and Research Center Hospital",
  "Deep Hospital & Research Center Pvt. Ltd.",
  "Koshish Cancer Center Pvt. Ltd.",
  "National City Hospital Pvt. Ltd.",
  "Raskot Community Hospital",
  "Bhaktapur International Hospital Pvt.Ltd.",
  "Clinic One",
  "Rhythm Neuropsychiatry Hospital & Research Center Pvt. Ltd.",
  "Radiant Skin Care Pvt. Ltd.",
  "Dr. Iwamura Hospital",
  "Dr. Priyanka's Clinic",
  "Tillottama Hospital",
  "Butwal Hospital",
  "Times Care Hospital",
  "Ministry of Social Development and Health, Gandaki Province",
  "Annapurna Neuro Hospital",
  "Bhagiratha Buddhashanti Hospital",
  "Gorkha Kalika Hospital Pvt.Ltd.",
  "Star Hospital Limited",
  "Matrika Eye Center",
  "Tilottama Hospital Pvt. Ltd.",
  "Sudur Paschim International Dialysis Center",
];

export const CLIENTS: Client[] = [
  ...LOGO_CLIENTS,
  ...INITIAL_CLIENTS.map((name) => ({ name })),
];

/** The twelve logos shown in the homepage marquee */
export const MARQUEE_CLIENTS: { name: string; logo: string }[] = [
  { name: "Manipal College of Medical Science", logo: "/images/clients/manipal-college-of-medical-science.png" },
  { name: "Tilganga Institute of Ophthalmology", logo: "/images/clients/tilganga-institute-of-ophthalmology.png" },
  { name: "APF Hospital", logo: "/images/clients/apf-hospital.png" },
  { name: "Siddhartha Nagar City Hospital", logo: "/images/clients/siddhartha-nagar-city-hospital.png" },
  { name: "Charak Hospital", logo: "/images/clients/charak-hospital.jpg" },
  { name: "Fishtail Hospital", logo: "/images/clients/fishtail-hospital.png" },
  { name: "Manakamana Hospital", logo: "/images/clients/manakamana-hospital.png" },
  { name: "Maya Metro Hospital", logo: "/images/clients/maya-metro-hospital.png" },
  { name: "Neuro Cardio Hospital", logo: "/images/clients/neuro-cardio-hospital.png" },
  { name: "Manmohan Hospital", logo: "/images/clients/manmohan-hospital.jpg" },
  { name: "Lumbini Provincial Hospital", logo: "/images/clients/lumbini-provincial-hospital.png" },
  { name: "SGM Hospital", logo: "/images/clients/sgm-hospital.png" },
];

export function initialsOf(name: string): string {
  return name
    .replace(/[^a-zA-Z\s&]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 0 && w !== "&")
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
