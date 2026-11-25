import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";

export const metadata: Metadata = {
  title: "News & Events",
  description: "Stay updated with the latest happenings and upcoming events from Danphe HIMS.",
  alternates: { canonical: "/news-events" },
};

const NEWS = [
  {
    title: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    date: "Jan 8, 2024",
    author: "Danphe Health",
    image: "/images/news/hipaa-compliance.jpg",
    alt: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    excerpt:
      "In the ever-evolving realm of healthcare, safeguarding patient information is of paramount importance. The Health Insurance Portability and Accountability Act (HIPAA) plays a central role in ensuring the confidentiality, integrity, and availability of patient data.",
  },
  {
    title: "2023 Recap of AI developments",
    date: "Jan 3, 2024",
    author: "Digwatch",
    image: "/images/news/ai-recap.png",
    alt: "2023 Recap of AI developments",
    excerpt:
      "In the swiftly evolving landscape of the artificial intelligence technology, returning to the incipit of this revolutionary invention's precise moment of origin is complex. However, in the third decade of the 20th century, the earliest materialisation of such ideas and concepts occurred in literature.",
  },
  {
    title: "Importance of Electronic Health Records in Nursing",
    date: "May 4, 2023",
    author: "Regis College",
    image: "/images/news/ehr-nursing.jpg",
    alt: "Importance of Electronic Health Records in Nursing",
    excerpt:
      "In 2009, only 12% of hospitals used EHRs, according to the Office of the National Coordinator for Health Information Technology. By 2021 — thanks in part to $27 billion in financial incentives from Congress — EHRs were almost universal, with 96% of hospitals adopting them.",
  },
  {
    title: "How do electronic health records (EHR or EMR) make healthcare better?",
    date: "Feb 17, 2023",
    author: "Eduhealth System",
    image: "/images/news/ehr-emr-better.jpg",
    alt: "How do electronic health records (EHR or EMR) make healthcare better?",
    excerpt:
      "There is a growing interest in EHRs around the world. Technology and innovations are changing the health industry, governments and organizations are focusing on providing better health services to the public.",
  },
];

export default function NewsEventsPage() {
  return (
    <>
      <PageHero title="News & Events" subtitle="Stay updated with the latest happenings and upcoming events from Danphe HIMS!" />

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-8 sm:grid-cols-2">
            {NEWS.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.08}>
                <article className="h-full overflow-hidden rounded-xl border border-danphe-border bg-card py-0 shadow-sm transition-shadow hover:shadow-lg">
                  <div className="relative aspect-[16/9]">
                    <Image alt={item.alt} src={item.image} fill sizes="(max-width: 640px) 100vw, 50vw" loading="lazy" className="object-cover" />
                  </div>
                  <div className="p-6">
                    <div className="mb-3 flex items-center gap-3 text-xs text-danphe-text-light">
                      <span>
                        Posted in: {item.date}
                      </span>
                      <span aria-hidden>·</span>
                      <span>
                        Posted by: {item.author}
                      </span>
                    </div>
                    <h2 className="mb-3 line-clamp-2 text-lg font-bold text-danphe-primary">{item.title}</h2>
                    <p className="line-clamp-3 text-sm leading-relaxed text-danphe-text-light">{item.excerpt}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
