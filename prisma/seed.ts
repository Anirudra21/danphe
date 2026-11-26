/**
 * Idempotent seed script - migrates all content hardcoded in src/data/* into
 * the database so the admin dashboard can manage it.
 *
 *   bun run db:seed
 *
 * Behavior:
 *  - Content rows are upserted (running the seed again resets content to the
 *    code defaults - useful after schema changes).
 *  - Users are created only if missing (passwords are never reset).
 *  - Static files under public/ are registered in the MediaAsset table.
 *  - Sample leads power the dashboard charts; disable with
 *    SEED_SAMPLE_LEADS=false.
 *
 * Targets the local SQLite database at db/custom.db (DATABASE_URL).
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { MODULES } from "../src/data/modules";
import { ADDITIONAL_MODULES, PLATFORM_PLANS } from "../src/data/additional-modules";
import { CLIENTS, MARQUEE_CLIENTS } from "../src/data/clients";
import { TESTIMONIALS, FAQS } from "../src/data/testimonials";
import { GLOBE_COUNTRIES } from "../src/data/countries";
import { SITE } from "../src/data/site";
import { PAGES } from "../src/lib/page-content";
import { SEO_PAGES } from "../src/lib/seo";

const db = new PrismaClient();

const ADDITIONAL_SLUGS: Record<string, string> = {
  "Radiology Management": "radiology-management",
  "Finance And Account Management": "finance-and-account-management",
  "HR & Payroll Management": "hr-and-payroll-management",
  "Emergency Management": "emergency-management",
  "Telehealth Application": "telehealth-application",
  "Health Insurance": "health-insurance",
};

function initialsFor(name: string): string {
  const words = name
    .replace(/\([^)]*\)/g, " ")
    .split(/[\s&]+/)
    .filter((w) => w.length > 1);
  const letters = words.slice(0, 3).map((w) => w[0]!.toUpperCase());
  return letters.length > 0 ? letters.join("") : name.slice(0, 2).toUpperCase();
}

async function seedUsers() {
  // First super-admin from the environment (create-only, never reset).
  const email = (process.env.FIRST_SUPERADMIN_EMAIL ?? "admin@danphehealth.com").toLowerCase();
  const password = process.env.FIRST_SUPERADMIN_PASSWORD ?? "Danphe@Admin2024!";
  const existing = await db.user.findUnique({ where: { email } });
  if (!existing) {
    await db.user.create({
      data: {
        email,
        name: "Danphe Admin",
        passwordHash: await bcrypt.hash(password, 12),
        role: "SUPER_ADMIN",
        active: true,
      },
    });
    console.log(`[seed] created super-admin ${email}`);
  } else {
    console.log(`[seed] super-admin ${email} already exists (left untouched)`);
  }

  // Local demo accounts for the two other roles (create-only).
  const demoAccounts = [
    { email: "editor@danphehealth.com", password: "Editor@2024!", role: "EDITOR", name: "Demo Editor" },
    { email: "sales@danphehealth.com", password: "Sales@2024!", role: "SALES", name: "Demo Sales" },
  ];
  for (const acc of demoAccounts) {
    const found = await db.user.findUnique({ where: { email: acc.email } });
    if (!found) {
      await db.user.create({
        data: {
          email: acc.email,
          name: acc.name,
          passwordHash: await bcrypt.hash(acc.password, 12),
          role: acc.role,
          active: true,
        },
      });
      console.log(`[seed] created demo ${acc.role.toLowerCase()} ${acc.email}`);
    }
  }
}

async function seedModules() {
  let order = 0;
  for (const m of MODULES) {
    await db.module.upsert({
      where: { slug: m.slug },
      create: {
        slug: m.slug,
        title: m.title,
        category: "CORE",
        order: order++,
        tagline: m.tagline,
        description: `<p>${m.description}</p>`,
        descriptionText: m.description,
        features: JSON.stringify(m.features),
        keyFeatures: JSON.stringify(m.keyFeatures.slice(0, 4)),
        iconPath: m.icon,
        imagePath: m.image,
        imageAlt: m.imageAlt,
        published: true,
      },
      update: {
        title: m.title,
        category: "CORE",
        order: order - 1,
        tagline: m.tagline,
        description: `<p>${m.description}</p>`,
        descriptionText: m.description,
        features: JSON.stringify(m.features),
        keyFeatures: JSON.stringify(m.keyFeatures.slice(0, 4)),
        iconPath: m.icon,
        imagePath: m.image,
        imageAlt: m.imageAlt,
        published: true,
      },
    });
  }

  let addOrder = 0;
  for (const m of ADDITIONAL_MODULES) {
    const slug = ADDITIONAL_SLUGS[m.title] ?? `additional-${addOrder}`;
    await db.module.upsert({
      where: { slug },
      create: {
        slug,
        title: m.title,
        category: "ADDITIONAL",
        order: addOrder++,
        tagline: "",
        description: "",
        descriptionText: m.description,
        iconPath: m.icon,
        published: true,
      },
      update: {
        title: m.title,
        category: "ADDITIONAL",
        order: addOrder - 1,
        descriptionText: m.description,
        iconPath: m.icon,
        published: true,
      },
    });
  }
  console.log(`[seed] modules: ${MODULES.length} core + ${ADDITIONAL_MODULES.length} additional`);
}

async function seedClients() {
  let order = 0;
  // Only the curated marquee list shows on the homepage carousel. Match by
  // logo path - the marquee entries use shortened hospital names.
  const marqueeLogos = new Set(MARQUEE_CLIENTS.map((m) => m.logo));
  for (const c of CLIENTS) {
    // Stable pseudo-ids: clients have no natural unique key, so match by name.
    const existing = await db.client.findFirst({ where: { name: c.name } });
    const data = {
      name: c.name,
      logoPath: c.logo ?? null,
      initials: initialsFor(c.name),
      order: order++,
      featured: false,
      showInMarquee: c.logo ? marqueeLogos.has(c.logo) : false,
    };
    if (existing) {
      await db.client.update({ where: { id: existing.id }, data });
    } else {
      await db.client.create({ data });
    }
  }
  console.log(`[seed] clients: ${CLIENTS.length} (${MARQUEE_CLIENTS.length} in marquee)`);
}

async function seedTestimonials() {
  let order = 0;
  for (const t of TESTIMONIALS) {
    const existing = await db.testimonial.findFirst({ where: { name: t.name } });
    const data = {
      quote: t.quote,
      name: t.name,
      organization: t.name,
      logoPath: t.logo,
      order: order++,
      active: true,
    };
    if (existing) {
      await db.testimonial.update({ where: { id: existing.id }, data });
    } else {
      await db.testimonial.create({ data });
    }
  }
  console.log(`[seed] testimonials: ${TESTIMONIALS.length}`);
}

async function seedFaqs() {
  let order = 0;
  for (const f of FAQS) {
    const existing = await db.faq.findFirst({ where: { question: f.question } });
    const data = {
      question: f.question,
      answer: f.answer,
      scope: "GLOBAL",
      moduleSlug: null,
      order: order++,
    };
    if (existing) {
      await db.faq.update({ where: { id: existing.id }, data });
    } else {
      await db.faq.create({ data });
    }
  }
  console.log(`[seed] global FAQs: ${FAQS.length}`);
}

const HERO_CONTENT = {
  badge: "Open-Source  •  Enterprise-Grade  •  HMIS/EMR/EHR",
  heading: "Enterprise-Grade, Open-Source Hospital Management System",
  subtitle: "Complete HIMS with Integrated EMR & EHR — Trusted by 60+ Hospitals",
  ctaPrimary: { label: "Schedule a Demo", href: "/schedule-a-demo" },
  ctaSecondary: { label: "Explore Solutions", href: "/solutions" },
  stats: [
    { icon: "Building2", value: 60, suffix: "+", label: "Hospitals" },
    { icon: "Layers", value: 9, suffix: "+", label: "Integrated Modules" },
    { icon: "Globe", value: 100, suffix: "%", label: "Web-Based" },
    { icon: "Clock", value: 24, suffix: "/7", label: "Support" },
  ],
};

const ABOUT_POINTS = [
  "Helping our customer to take lead in their business using Information Technology",
  "Time tested products to increase customer operational efficiency immediately",
  "Availability of information's in right product will help in right decision making",
];

const CTA_CONTENT = {
  badge: "Transform Your Healthcare Operations",
  heading: "Subscribe for a Transformative Demo of Our Cutting-Edge Solutions!",
  text: "Subscribe now for a personalized demo and unlock the future with innovative solutions tailored to enhance efficiency and elevate your overall experience.",
  primaryCta: { label: "Schedule a Demo", href: "/schedule-a-demo" },
  secondaryCta: { label: "Contact Us", href: "/contact" },
};

const HOME_SECTIONS: { key: string; content: Record<string, unknown> }[] = [
  { key: "hero", content: HERO_CONTENT },
  { key: "marquee", content: {} },
  { key: "about", content: { points: ABOUT_POINTS } },
  { key: "modules", content: {} },
  { key: "outcomes", content: {} },
  { key: "trusted", content: {} },
  { key: "why", content: {} },
  { key: "opensource", content: {} },
  { key: "technology", content: {} },
  { key: "globe", content: {} },
  { key: "testimonials", content: {} },
  { key: "faq", content: {} },
  { key: "contact", content: {} },
  { key: "cta", content: CTA_CONTENT },
];

async function seedHomeSections() {
  let order = 0;
  for (const s of HOME_SECTIONS) {
    await db.homeSection.upsert({
      where: { key: s.key },
      create: { key: s.key, content: JSON.stringify(s.content), visible: true, order: order++ },
      // Existing rows keep their content (admins may have edited it) but the
      // canonical order is restored on re-seed.
      update: { order: order - 1 },
    });
  }
  // The three content-bearing sections are synced to the code defaults so the
  // rendered site matches the reference build after a fresh seed.
  await db.homeSection.update({
    where: { key: "hero" },
    data: { content: JSON.stringify(HERO_CONTENT) },
  });
  await db.homeSection.update({
    where: { key: "about" },
    data: { content: JSON.stringify({ points: ABOUT_POINTS }) },
  });
  await db.homeSection.update({
    where: { key: "cta" },
    data: { content: JSON.stringify(CTA_CONTENT) },
  });
  console.log(`[seed] homepage sections: ${HOME_SECTIONS.length}`);
}

async function seedPageSections() {
  let order = 0;
  let count = 0;
  for (const page of PAGES) {
    for (const section of page.sections) {
      await db.pageSection.upsert({
        where: { key: section.key },
        create: {
          key: section.key,
          content: JSON.stringify(section.defaults),
          visible: true,
          order: order++,
        },
        // Existing rows keep admin edits; only order is restored.
        update: { order: order - 1 },
      });
      count++;
    }
  }
  console.log(`[seed] page sections: ${count}`);
}

async function seedPageSeo() {
  for (const page of SEO_PAGES) {
    await db.pageSeo.upsert({
      where: { key: page.key },
      create: {
        key: page.key,
        title: "",
        description: "",
        keywords: "[]",
        sitemapIncluded: true,
        sitemapPriority: page.priority,
        sitemapChangeFreq: page.changeFreq,
      },
      update: {
        sitemapIncluded: true,
        sitemapPriority: page.priority,
        sitemapChangeFreq: page.changeFreq,
      },
    });
  }
  console.log(`[seed] page SEO rows: ${SEO_PAGES.length}`);
}

const TEAM = [
  { name: "Ram P. Dhungana", role: "Chairman", photo: "/images/team/ram-dhungana.jpg" },
  { name: "Dr Prabhat Adhikari, MD", role: "Co-Founder and\nClinical Director", photo: "/images/team/prabhat-adhikari.jpg" },
  { name: "Shiv P Koirala", role: "Co-Founder and\nTechnical Director", photo: "/images/team/shiv-koirala.jpg" },
  { name: "Dr.Binod Dhungana, MD, MBA", role: "Co-founder and Director", photo: "/images/team/binod-dhungana.jpg" },
];

async function seedTeam() {
  const existing = await db.teamMember.count();
  if (existing > 0) {
    console.log(`[seed] team members: ${existing} (kept)`);
    return;
  }
  let order = 0;
  for (const member of TEAM) {
    await db.teamMember.create({ data: { ...member, order: order++, active: true } });
  }
  console.log(`[seed] team members: ${TEAM.length}`);
}

const JOBS = [
  {
    title: "Senior React Developer",
    department: "Engineering",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "We are looking for an experienced React developer to join our frontend team working on Danphe HMIS.",
  },
  {
    title: "QA Engineer",
    department: "Quality Assurance",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "Join our QA team to ensure the highest quality of our hospital management software.",
  },
];

async function seedJobs() {
  const existing = await db.jobOpening.count();
  if (existing > 0) {
    console.log(`[seed] job openings: ${existing} (kept)`);
    return;
  }
  let order = 0;
  for (const job of JOBS) {
    await db.jobOpening.create({ data: { ...job, email: "", active: true, order: order++ } });
  }
  console.log(`[seed] job openings: ${JOBS.length}`);
}

const NEWS = [
  {
    title: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    date: "2024-01-08",
    author: "Danphe Health",
    image: "/images/news/hipaa-compliance.jpg",
    imageAlt: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    excerpt:
      "In the ever-evolving realm of healthcare, safeguarding patient information is of paramount importance. The Health Insurance Portability and Accountability Act (HIPAA) plays a central role in ensuring the confidentiality, integrity, and availability of patient data.",
    link: "",
  },
  {
    title: "2023 Recap of AI developments",
    date: "2024-01-03",
    author: "Digwatch",
    image: "/images/news/ai-recap.png",
    imageAlt: "2023 Recap of AI developments",
    excerpt:
      "In the swiftly evolving landscape of the artificial intelligence technology, returning to the incipit of this revolutionary invention's precise moment of origin is complex. However, in the third decade of the 20th century, the earliest materialisation of such ideas and concepts occurred in literature.",
    link: "",
  },
  {
    title: "Importance of Electronic Health Records in Nursing",
    date: "2023-05-04",
    author: "Regis College",
    image: "/images/news/ehr-nursing.jpg",
    imageAlt: "Importance of Electronic Health Records in Nursing",
    excerpt:
      "In 2009, only 12% of hospitals used EHRs, according to the Office of the National Coordinator for Health Information Technology. By 2021 — thanks in part to $27 billion in financial incentives from Congress — EHRs were almost universal, with 96% of hospitals adopting them.",
    link: "",
  },
  {
    title: "How do electronic health records (EHR or EMR) make healthcare better?",
    date: "2023-02-17",
    author: "Eduhealth System",
    image: "/images/news/ehr-emr-better.jpg",
    imageAlt: "How do electronic health records (EHR or EMR) make healthcare better?",
    excerpt:
      "There is a growing interest in EHRs around the world. Technology and innovations are changing the health industry, governments and organizations are focusing on providing better health services to the public.",
    link: "",
  },
];

async function seedNews() {
  const existing = await db.newsPost.count();
  if (existing > 0) {
    console.log(`[seed] news posts: ${existing} (kept)`);
    return;
  }
  let order = 0;
  for (const post of NEWS) {
    await db.newsPost.create({ data: { ...post, active: true, order: order++ } });
  }
  console.log(`[seed] news posts: ${NEWS.length}`);
}

async function seedGlobe() {
  let order = 0;
  for (const g of GLOBE_COUNTRIES) {
    const existing = await db.globeMarker.findFirst({ where: { name: g.name } });
    const data = {
      name: g.name,
      lat: g.lat,
      lng: g.lng,
      metric: g.metric,
      type: g.type,
      isHighlighted: g.highlighted === true,
      order: order++,
    };
    if (existing) {
      await db.globeMarker.update({ where: { id: existing.id }, data });
    } else {
      await db.globeMarker.create({ data });
    }
  }
  // Exactly one highlighted marker survives the seed.
  const firstHighlighted = await db.globeMarker.findFirst({ where: { isHighlighted: true }, orderBy: { order: "asc" } });
  if (firstHighlighted) {
    await db.globeMarker.updateMany({
      where: { isHighlighted: true, NOT: { id: firstHighlighted.id } },
      data: { isHighlighted: false },
    });
  }
  console.log(`[seed] globe markers: ${GLOBE_COUNTRIES.length}`);
}

async function seedPricing() {
  let order = 0;
  for (const p of PLATFORM_PLANS) {
    const slug = p.name.toLowerCase();
    await db.pricingPlan.upsert({
      where: { slug },
      create: {
        slug,
        name: p.name,
        description: p.description ?? "",
        highlight: Boolean(p.highlight),
        features: JSON.stringify(p.items),
        order: order++,
      },
      update: {
        name: p.name,
        description: p.description ?? "",
        highlight: Boolean(p.highlight),
        features: JSON.stringify(p.items),
        order: order - 1,
      },
    });
  }
  console.log(`[seed] pricing plans: ${PLATFORM_PLANS.length}`);
}

async function seedDownloads() {
  const downloads = [
    { slug: "brochure", name: "Danphe HMIS Brochure", path: "/downloads/danphe-hmis-brochure.pdf" },
    { slug: "presentation", name: "Danphe Presentation", path: "/downloads/danphe-presentation.pdf" },
  ];
  for (const d of downloads) {
    await db.download.upsert({
      where: { slug: d.slug },
      create: { slug: d.slug, name: d.name, path: d.path, currentVersion: 1 },
      update: { name: d.name, path: d.path },
    });
  }
  console.log(`[seed] downloads: ${downloads.length}`);
}

async function seedSettings() {
  const settings: Record<string, string> = {
    "site.name": SITE.name,
    "company.name": SITE.company,
    "site.url": SITE.url,
    "site.tagline": SITE.tagline,
    "site.description": SITE.description,
    "site.copyright": SITE.copyright,
    "site.footerText": "",
    "site.mapEmbed": SITE.mapEmbed,
    "site.maintenanceMode": "false",
    "contact.phone": SITE.phone,
    "contact.phoneDisplay": SITE.phoneDisplay,
    "contact.email": SITE.email,
    "contact.address": SITE.address,
    "site.socials": JSON.stringify(SITE.socials),
    "site.logo": "/images/brand/logo.png",
    "site.favicon": "/favicon.ico",
    "seo.defaultTitle": "Danphe Health - a complete solution for HIMS with EMR",
    "seo.defaultDescription": SITE.description,
    "seo.ogImage": "/images/og/og-image.png",
    "seo.keywords": JSON.stringify([
      "Danphe Health",
      "HIMS",
      "healthcare information management system",
      "Top HIMS system in Nepal",
      "Complete HIMS Solution in Nepal",
      "OPD management system in Nepal",
      "Payroll management system in Nepal",
    ]),
    "seo.twitterHandle": "@DanpheHealth",
    "seo.twitterCard": "summary_large_image",
    "seo.robotsMaster": "index",
    "seo.structuredData": "true",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }
  console.log(`[seed] site settings: ${Object.keys(settings).length}`);
}

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
};

async function walk(dir: string, base: string, out: string[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walk(abs, base, out);
    } else {
      const ext = path.extname(e.name).toLowerCase();
      if (MIME_BY_EXT[ext]) out.push(path.relative(base, abs));
    }
  }
}

/** Registers every static asset in public/ as a media library entry. */
async function seedMedia() {
  const publicDir = path.join(process.cwd(), "public");
  const files: string[] = [];
  await walk(publicDir, publicDir, files);

  let created = 0;
  for (const rel of files) {
    const mime = MIME_BY_EXT[path.extname(rel).toLowerCase()] ?? "application/octet-stream";
    const size = await stat(path.join(publicDir, rel))
      .then((s) => s.size)
      .catch(() => 0);
    const folder = rel.split(path.sep).slice(0, 2).join("/");
    const existing = await db.mediaAsset.findUnique({ where: { path: `/${rel}` } });
    if (existing) continue;
    await db.mediaAsset.create({
      data: {
        path: `/${rel}`,
        publicUrl: `/${rel}`,
        filename: path.basename(rel),
        originalName: path.basename(rel),
        folder,
        mimeType: mime,
        size,
        altText: "",
        source: "STATIC",
        thumbUrl: "",
        uploadedBy: "seed",
      },
    });
    created++;
  }
  console.log(`[seed] media assets: ${created} new (${files.length} total scanned)`);
}

// ---------------------------------------------------------------------------
// Sample leads (SEED_SAMPLE_LEADS=false skips)
// ---------------------------------------------------------------------------

const SAMPLE_DEMOS = [
  { firstName: "Suresh", lastName: "Karki", organization: "Chitwan Medical Trust", hospitalType: "Private Hospital", institutionSize: "101-200 Bedded", country: "Nepal", status: "NEW" },
  { firstName: "Anita", lastName: "Sharma", organization: "Lakeside Health Clinic", hospitalType: "Clinic", institutionSize: "1-25 Bedded", country: "Nepal", status: "CONTACTED" },
  { firstName: "Rajesh", lastName: "Thapa", organization: "Everest Care Hospital", hospitalType: "Private Hospital", institutionSize: "51-100 Bedded", country: "Nepal", status: "DEMO_SCHEDULED" },
  { firstName: "Priya", lastName: "Patel", organization: "Sunrise Diagnostics", hospitalType: "Diagnostic Center", institutionSize: "1-25 Bedded", country: "India", status: "NEW" },
  { firstName: "Karma", lastName: "Dorji", organization: "Thimphu Medical Center", hospitalType: "Government Hospital", institutionSize: "26-50 Bedded", country: "Bhutan", status: "CONTACTED" },
  { firstName: "Mohammed", lastName: "Rashid", organization: "Green Valley Hospital", hospitalType: "Medical College", institutionSize: "Above 201 Bedded", country: "Bangladesh", status: "WON" },
  { firstName: "Sunita", lastName: "Rai", organization: "Illam Community Hospital", hospitalType: "Government Hospital", institutionSize: "26-50 Bedded", country: "Nepal", status: "LOST" },
  { firstName: "David", lastName: "Miller", organization: "Highland Health Partners", hospitalType: "Private Hospital", institutionSize: "51-100 Bedded", country: "United States", status: "CONTACTED" },
  { firstName: "Lakshmi", lastName: "Gurung", organization: "Pokhara Nursing Home", hospitalType: "Clinic", institutionSize: "1-25 Bedded", country: "Nepal", status: "NEW" },
  { firstName: "Ayesha", lastName: "Khan", organization: "Metro Pharma Distribution", hospitalType: "Pharmacy", institutionSize: "", country: "Nepal", status: "SPAM" },
  { firstName: "Bikash", lastName: "Yadav", organization: "Janakpur Health House", hospitalType: "Private Hospital", institutionSize: "26-50 Bedded", country: "Nepal", status: "WON" },
  { firstName: "Sarah", lastName: "Johnson", organization: "Nairobi Care Group", hospitalType: "Private Hospital", institutionSize: "51-100 Bedded", country: "Kenya", status: "NEW" },
];

const SAMPLE_CONTACTS = [
  { firstName: "Nabin", lastName: "Bhandari", message: "We are evaluating HIMS solutions for our 150-bed hospital. Could you share detailed pricing and implementation timelines?" },
  { firstName: "Maya", lastName: "Gurung", message: "Interested in the pharmacy and inventory modules specifically. Do they integrate with our existing accounting software?" },
  { firstName: "Deepak", lastName: "Shrestha", message: "Our diagnostic center needs lab management with machine interfacing. Is bidirectional LIS integration supported?" },
  { firstName: "Rebecca", lastName: "Lim", message: "Looking for a solution compliant with our national insurance claim workflow. Can DANPHE handle real-time claims?" },
  { firstName: "Arjun", lastName: "Basnet", message: "Please send us the brochure and a quotation for a 50-bedded private hospital." },
  { firstName: "Kiran", lastName: "Adhikari", message: "We currently use a legacy system. What does data migration typically involve?" },
  { firstName: "Pooja", lastName: "Maharjan", message: "Do you offer training for nursing staff and administrators? How long is onboarding?" },
  { firstName: "Sanjay", lastName: "Agrawal", message: "Testing your contact form - please ignore. Checking spam filters." },
];

const SAMPLE_SUBSCRIBERS = [
  "dr.sharma@chitwanmedical.np",
  "admin@lakesidehealth.com",
  "it@everestcare.com.np",
  "ops@sunrisediagnostics.in",
  "info@thimphumedical.bt",
  "director@greenvalleyhospital.com",
  "hr@illamcommunity.org",
  "david.miller@highlandhealth.org",
  "nursing@pokharanh.com",
  "marketing@metrophanep.com",
];

async function seedSampleLeads() {
  if (process.env.SEED_SAMPLE_LEADS === "false") {
    console.log("[seed] sample leads skipped (SEED_SAMPLE_LEADS=false)");
    return;
  }
  const existing = await db.demoRequest.count({ where: { source: "seed" } });
  if (existing > 0) {
    console.log(`[seed] sample leads already present (${existing})`);
    return;
  }

  const daysAgo = (d: number, jitterHours = 0) =>
    new Date(Date.now() - d * 24 * 60 * 60 * 1000 - jitterHours * 60 * 60 * 1000);

  for (let i = 0; i < SAMPLE_DEMOS.length; i++) {
    const s = SAMPLE_DEMOS[i];
    await db.demoRequest.create({
      data: {
        firstName: s.firstName,
        lastName: s.lastName,
        email: `${s.firstName.toLowerCase()}.${s.lastName.toLowerCase()}@example.com`,
        phone: `+977-98${String(10000000 + i * 13571).slice(0, 8)}`,
        country: s.country,
        address: `${s.organization}, Main Street`,
        organization: s.organization,
        institutionSize: s.institutionSize,
        hospitalType: s.hospitalType,
        message: "We would like to see a live demo of the DANPHE HMIS platform.",
        status: s.status,
        source: "seed",
        createdAt: daysAgo(30 - i * 2, i),
      },
    });
  }

  for (let i = 0; i < SAMPLE_CONTACTS.length; i++) {
    const c = SAMPLE_CONTACTS[i];
    await db.contactMessage.create({
      data: {
        firstName: c.firstName,
        lastName: c.lastName,
        email: `${c.firstName.toLowerCase()}.${c.lastName.toLowerCase()}@example.com`,
        phone: `+977-98${String(20000000 + i * 24681).slice(0, 8)}`,
        message: c.message,
        status: i % 3 === 0 ? "NEW" : i % 3 === 1 ? "CONTACTED" : "DEMO_SCHEDULED",
        source: "seed",
        createdAt: daysAgo(20 - i * 2, i),
      },
    });
  }

  for (let i = 0; i < SAMPLE_SUBSCRIBERS.length; i++) {
    await db.newsletterSubscriber.upsert({
      where: { email: SAMPLE_SUBSCRIBERS[i] },
      create: {
        email: SAMPLE_SUBSCRIBERS[i],
        status: "NEW",
        source: "seed",
        createdAt: daysAgo(25 - i * 2, i),
      },
      update: {},
    });
  }
  console.log(
    `[seed] sample leads: ${SAMPLE_DEMOS.length} demos, ${SAMPLE_CONTACTS.length} contacts, ${SAMPLE_SUBSCRIBERS.length} subscribers`
  );
}

async function main() {
  console.log("[seed] starting...");
  await seedUsers();
  await seedModules();
  await seedClients();
  await seedTestimonials();
  await seedFaqs();
  await seedHomeSections();
  await seedPageSections();
  await seedPageSeo();
  await seedTeam();
  await seedJobs();
  await seedNews();
  await seedGlobe();
  await seedPricing();
  await seedDownloads();
  await seedSettings();
  await seedMedia();
  await seedSampleLeads();
  console.log("[seed] done.");
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
