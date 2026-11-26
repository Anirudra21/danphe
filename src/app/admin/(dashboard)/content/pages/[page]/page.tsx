import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { getPageDef } from "@/lib/page-content";
import { PagesManager } from "@/components/admin/pages/pages-manager";
import type { SectionRow, TeamRow, JobRow, NewsRow } from "@/components/admin/pages/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/pages/[page] — section editor for one public page (plus its
 * tabular entity — team members, jobs or news posts — when applicable).
 * Requires content:read.
 */
export default async function PageDetailAdminPage({ params }: { params: Promise<{ page: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let allowed = false;
  try {
    await requirePermission("content:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const { page: pageKey } = await params;
  const pageDef = getPageDef(pageKey);
  if (!pageDef) notFound();

  const rows = await db.pageSection.findMany({
    where: { key: { startsWith: `${pageDef.key}.` } },
    orderBy: { order: "asc" },
  });
  const byKey = new Map(rows.map((r) => [r.key, r] as const));

  // Registry order wins; DB rows carry admin edits; missing rows render
  // defaults (visible) so a fresh section is immediately editable.
  const sections: SectionRow[] = pageDef.sections.map((s, index) => {
    const row = byKey.get(s.key);
    let content: Record<string, unknown> = {};
    if (row) {
      try {
        const parsed = JSON.parse(row.content);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          content = { ...s.defaults, ...(parsed as Record<string, unknown>) };
        } else {
          content = { ...s.defaults };
        }
      } catch {
        content = { ...s.defaults };
      }
    } else {
      content = { ...s.defaults };
    }
    return {
      id: row?.id ?? `new:${s.key}`,
      key: s.key,
      content,
      visible: row?.visible ?? true,
      order: row?.order ?? index,
      updatedAt: row?.updatedAt?.toISOString() ?? new Date(0).toISOString(),
    };
  });

  let initialTeam: TeamRow[] | undefined;
  let initialJobs: JobRow[] | undefined;
  let initialNews: NewsRow[] | undefined;
  if (pageDef.entity === "team") {
    const members = await db.teamMember.findMany({ orderBy: { order: "asc" } });
    initialTeam = members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      photo: m.photo,
      order: m.order,
      active: m.active,
    }));
  } else if (pageDef.entity === "jobs") {
    const jobs = await db.jobOpening.findMany({ orderBy: { order: "asc" } });
    initialJobs = jobs.map((j) => ({
      id: j.id,
      title: j.title,
      department: j.department,
      location: j.location,
      type: j.type,
      description: j.description,
      email: j.email,
      order: j.order,
      active: j.active,
    }));
  } else if (pageDef.entity === "news") {
    const posts = await db.newsPost.findMany({ orderBy: { order: "asc" } });
    initialNews = posts.map((p) => ({
      id: p.id,
      title: p.title,
      date: p.date,
      author: p.author,
      image: p.image,
      imageAlt: p.imageAlt,
      excerpt: p.excerpt,
      link: p.link,
      order: p.order,
      active: p.active,
    }));
  }

  return (
    <PagesManager
      page={pageDef}
      initialSections={sections}
      initialTeam={initialTeam}
      initialJobs={initialJobs}
      initialNews={initialNews}
    />
  );
}
