/** Download + version history row as serialized by the admin API + pages. */
export interface DownloadVersionRow {
  id: string;
  path: string;
  version: number;
  uploadedBy: string;
  createdAt: string;
}

export interface DownloadRow {
  id: string;
  slug: string;
  name: string;
  path: string;
  currentVersion: number;
  updatedAt: string;
  versions: DownloadVersionRow[];
}

export const MAX_PDF_MB = 25;

/** Slug -> friendly label used by the page header/cards. */
export const DOWNLOAD_LABELS: Record<string, string> = {
  brochure: "Company brochure",
  presentation: "Sales presentation",
};

export function downloadLabel(slug: string): string {
  return DOWNLOAD_LABELS[slug] ?? slug;
}

export function serializeVersion(v: {
  id: string;
  path: string;
  version: number;
  uploadedBy: string;
  createdAt: Date;
}): DownloadVersionRow {
  return {
    id: v.id,
    path: v.path,
    version: v.version,
    uploadedBy: v.uploadedBy,
    createdAt: v.createdAt.toISOString(),
  };
}

export function serializeDownload(d: {
  id: string;
  slug: string;
  name: string;
  path: string;
  currentVersion: number;
  updatedAt: Date;
  versions: { id: string; path: string; version: number; uploadedBy: string; createdAt: Date }[];
}): DownloadRow {
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    path: d.path,
    currentVersion: d.currentVersion,
    updatedAt: d.updatedAt.toISOString(),
    versions: d.versions.map(serializeVersion),
  };
}
