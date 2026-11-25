import { db } from "@/lib/db";

export interface MediaUsage {
  entity: string;
  id: string;
  label: string;
}

/**
 * Finds every content record that references a media path. Used by the media
 * library to warn before deletion ("used in" check).
 */
export async function findMediaUsages(path: string): Promise<MediaUsage[]> {
  const usages: MediaUsage[] = [];
  const contains = { contains: path };

  const [modules, clients, testimonials, downloads, downloadVersions, settings, homeSections] =
    await Promise.all([
      db.module.findMany({ where: { OR: [{ iconPath: contains }, { imagePath: contains }] }, select: { id: true, title: true } }),
      db.client.findMany({ where: { logoPath: contains }, select: { id: true, name: true } }),
      db.testimonial.findMany({ where: { logoPath: contains }, select: { id: true, name: true } }),
      db.download.findMany({ where: { path: contains }, select: { id: true, name: true } }),
      db.downloadVersion.findMany({ where: { path: contains }, select: { id: true, version: true, downloadId: true } }),
      db.siteSetting.findMany({ where: { value: contains }, select: { key: true } }),
      db.homeSection.findMany({ where: { content: contains }, select: { key: true } }),
    ]);

  for (const m of modules) usages.push({ entity: "Module", id: m.id, label: m.title });
  for (const c of clients) usages.push({ entity: "Client", id: c.id, label: c.name });
  for (const t of testimonials) usages.push({ entity: "Testimonial", id: t.id, label: t.name });
  for (const d of downloads) usages.push({ entity: "Download", id: d.id, label: d.name });
  for (const v of downloadVersions)
    usages.push({ entity: "DownloadVersion", id: v.id, label: `version ${v.version}` });
  for (const s of settings) usages.push({ entity: "Setting", id: s.key, label: s.key });
  for (const h of homeSections) usages.push({ entity: "Homepage", id: h.key, label: h.key });

  return usages;
}
