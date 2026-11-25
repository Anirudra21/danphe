import type { MetadataRoute } from "next";
import { MODULES } from "@/data/modules";

const BASE = "https://danphehealth.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/company`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/solutions`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/schedule-a-demo`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/clients`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/news-events`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/careers`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/faqs`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE}/danphe-community`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/contact`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms-and-conditions`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const modulePages: MetadataRoute.Sitemap = MODULES.map((m) => ({
    url: `${BASE}/solution/${m.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...modulePages];
}
