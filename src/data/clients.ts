export interface Client {
  name: string;
  /** local logo path, when the client has one */
  logo?: string;
}

export const CLIENTS: Client[] = [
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
  { name: "Medi Plus Hospital Pvt. Ltd." },
  { name: "Padma Nursing Home Pvt. Ltd." },
  { name: "Kaligandaki Diagnostic and Research Center Hospital" },
  { name: "Deep Hospital & Research Center Pvt. Ltd." },
  { name: "Manakamana Hospital Pvt. Ltd.", logo: "/images/clients/manakamana-hospital.png" },
  { name: "Koshish Cancer Center Pvt. Ltd." },
  { name: "National City Hospital Pvt. Ltd." },
  { name: "Raskot Community Hospital" },
  { name: "Bhaktapur International Hospital Pvt.Ltd." },
  { name: "Clinic One" },
  { name: "Rhythm Neuropsychiatry Hospital & Research Center Pvt. Ltd." },
  { name: "Maya Metro Hospital pvt. Ltd.", logo: "/images/clients/maya-metro-hospital.png" },
  { name: "Radiant Skin Care Pvt. Ltd." },
  { name: "Dr. Iwamura Hospital" },
  { name: "Dr. Priyanka's Clinic" },
  { name: "Tillottama Hospital" },
  { name: "Butwal Hospital" },
  { name: "Times Care Hospital" },
  { name: "Neuro Cardio Hospital", logo: "/images/clients/neuro-cardio-hospital.png" },
  { name: "Manmohan Hospital", logo: "/images/clients/manmohan-hospital.jpg" },
  { name: "Ministry of Social Development and Health, Gandaki Province" },
  { name: "Lumbini Provincial Hospital", logo: "/images/clients/lumbini-provincial-hospital.png" },
  { name: "SGM Hospital Pvt. Ltd", logo: "/images/clients/sgm-hospital.png" },
  { name: "Annapurna Neuro Hospital" },
  { name: "Bhagiratha Buddhashanti Hospital" },
  { name: "Gorkha Kalika Hospital Pvt.Ltd." },
  { name: "Star Hospital Limited" },
  { name: "Matrika Eye Center" },
  { name: "Tilottama Hospital Pvt. Ltd." },
  { name: "Sudur Paschim International Dialysis Center" },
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

/**
 * The single initial letter shown inside the avatar for clients without a logo
 * (matches the reference: "M" for Medi Plus Hospital, "P" for Padma Nursing Home, ...).
 */
export function initialOf(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && w.length > 1);
  const word = words.find((w) => !/^(Pvt|Hospital|Center|Health)$/i.test(w)) || words[0];
  return (word || name).charAt(0).toUpperCase();
}
