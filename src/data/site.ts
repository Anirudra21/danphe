export interface SocialLink {
  label: string;
  href: string;
  icon: "facebook" | "instagram" | "linkedin" | "youtube";
}

export const SITE = {
  name: "Danphe Health",
  company: "Imark Digital Pvt. Ltd.",
  tagline: "a complete solution for HIMS with EMR",
  description:
    "Danphe Health is a complete solution for HIMS with EMR, offering precision in healthcare information management",
  url: "https://danphehealth.com",
  email: "info@danphehealth.com",
  phone: "+977-9852088004",
  phoneDisplay: "+977-9852088004",
  address: "Imark Digital Pvt. Ltd. Dillibazar, Kathmandu, Nepal",
  copyright: "© Copyright 2024. All Rights Reserved.",
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3532.32398903228!2d85.32684882524008!3d27.707281275494772!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb197f4baea3f5%3A0x55e4bb647cf623f8!2sImark%20Digital!5e0!3m2!1sen!2snp!4v1707112335014!5m2!1sen!2snp",
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/DapheHealth", icon: "facebook" as const },
    { label: "Instagram", href: "https://www.instagram.com/danphe_health/", icon: "instagram" as const },
    { label: "LinkedIn", href: "#", icon: "linkedin" as const },
    { label: "YouTube", href: "#", icon: "youtube" as const },
  ],
} as const;

/** Links shown in the mobile navigation drawer (matches the reference site). */
export const DRAWER_LINKS = [
  { label: "Company", href: "/company" },
  { label: "Our Solution", href: "/solutions" },
  { label: "Our Clients", href: "/clients" },
  { label: "News & Events", href: "/news-events" },
  { label: "Career", href: "/careers" },
  { label: "Danphe Community", href: "/danphe-community" },
  { label: "Contact Us", href: "/contact" },
] as const;
