"use client";

import { useRef, useState } from "react";
import { CheckCircle2, ExternalLink, FileDown, FileText, Loader2, Save, UploadCloud } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/admin/empty-state";
import {
  MAX_PDF_MB,
  downloadLabel,
  type DownloadRow,
  type DownloadVersionRow,
} from "@/components/admin/downloads/shared";

const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pathHref(path: string): string {
  return path.startsWith("/") ? path : `/uploads/${path}`;
}

export function DownloadsManager({ initialDownloads }: { initialDownloads: DownloadRow[] }) {
  const { toast } = useToast();
  const [downloads, setDownloads] = useState<DownloadRow[]>(initialDownloads);
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialDownloads.map((d) => [d.slug, d.name]))
  );
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);

  function nameDirty(d: DownloadRow): boolean {
    return (names[d.slug] ?? d.name).trim() !== d.name;
  }

  async function saveName(d: DownloadRow) {
    const name = (names[d.slug] ?? d.name).trim();
    if (name.length < 2 || name.length > 150) {
      toast({ title: "Check the file name", description: "Name must be 2-150 characters.", variant: "destructive" });
      return;
    }
    setSavingSlug(d.slug);
    try {
      const data = await adminFetch<{ download: DownloadRow }>(`/api/admin/downloads/${d.slug}`, {
        method: "PUT",
        body: JSON.stringify({ name }),
      });
      setDownloads((prev) => prev.map((x) => (x.slug === d.slug ? data.download : x)));
      setNames((prev) => ({ ...prev, [d.slug]: data.download.name }));
      toast({ title: "Name saved", description: data.download.name });
    } catch (err) {
      toast({ title: "Could not save the name", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSavingSlug(null);
    }
  }

  async function uploadVersion(d: DownloadRow, file: File) {
    const isPdf =
      file.type === "application/pdf" ||
      (file.type === "" && file.name.toLowerCase().endsWith(".pdf"));
    if (!isPdf) {
      toast({
        title: "Only PDF files are accepted",
        description: `"${file.name}" does not look like a PDF.`,
        variant: "destructive",
      });
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast({
        title: "File too large",
        description: `PDF uploads are limited to ${MAX_PDF_MB} MB (selected ${Math.ceil(file.size / 1024 / 1024)} MB).`,
        variant: "destructive",
      });
      return;
    }

    setUploadingSlug(d.slug);
    try {
      const form = new FormData();
      form.append("file", file);
      const data = await adminFetch<{ download: DownloadRow; version: DownloadVersionRow }>(
        `/api/admin/downloads/${d.slug}/upload`,
        { method: "POST", body: form }
      );
      setDownloads((prev) => prev.map((x) => (x.slug === d.slug ? data.download : x)));
      setNames((prev) => ({ ...prev, [d.slug]: data.download.name }));
      toast({
        title: `Version ${data.version.version} uploaded`,
        description: `${d.slug === "brochure" ? "Brochure" : "Presentation"} links now serve the new file.`,
      });
    } catch (err) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploadingSlug(null);
    }
  }

  return (
    <div className="min-w-0">
      <PageHeader
        title="Downloads"
        description="Public PDF downloads served by the site. Uploading a new version updates the public links immediately."
      />

      <p className="mb-4 text-sm text-muted-foreground">
        Note: the public site links update immediately after upload.
      </p>

      {downloads.length === 0 ? (
        <EmptyState icon={<FileDown className="h-7 w-7" aria-hidden />} title="No downloads" description="Run the database seed to restore the default downloads." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {downloads.map((d) => (
            <DownloadCard
              key={d.slug}
              download={d}
              nameValue={names[d.slug] ?? d.name}
              nameDirty={nameDirty(d)}
              saving={savingSlug === d.slug}
              uploading={uploadingSlug === d.slug}
              onNameChange={(value) => setNames((prev) => ({ ...prev, [d.slug]: value }))}
              onSaveName={() => void saveName(d)}
              onUpload={(file) => void uploadVersion(d, file)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DownloadCard({
  download,
  nameValue,
  nameDirty,
  saving,
  uploading,
  onNameChange,
  onSaveName,
  onUpload,
}: {
  download: DownloadRow;
  nameValue: string;
  nameDirty: boolean;
  saving: boolean;
  uploading: boolean;
  onNameChange: (value: string) => void;
  onSaveName: () => void;
  onUpload: (file: File) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onUpload(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <FileText className="h-5 w-5 text-muted-foreground" aria-hidden />
          {downloadLabel(download.slug)}
          <Badge variant="secondary" className="ml-auto font-mono text-[10px]">v{download.currentVersion}</Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="grid gap-5">
        <div className="grid gap-1.5">
          <Label htmlFor={`download-name-${download.slug}`}>Display name</Label>
          <div className="flex gap-2">
            <Input
              id={`download-name-${download.slug}`}
              value={nameValue}
              maxLength={150}
              onChange={(e) => onNameChange(e.target.value)}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={onSaveName}
              disabled={saving || !nameDirty}
              className="shrink-0"
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Save className="mr-2 h-4 w-4" aria-hidden />}
              Save
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Current file</p>
            <p className="truncate font-mono text-xs text-foreground">{download.path}</p>
          </div>
          <a
            href={pathHref(download.path)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Open
            <span className="sr-only">{`current ${download.name} file (opens in a new tab)`}</span>
          </a>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={`download-file-${download.slug}`} className="text-sm">
            Upload new version (PDF, max {MAX_PDF_MB} MB)
          </Label>
          <input
            ref={fileRef}
            id={`download-file-${download.slug}`}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden />
                <span className="text-sm font-medium text-foreground">Uploading new version...</span>
                <span className="h-1 w-40 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full w-1/2 animate-pulse rounded-full bg-primary" />
                </span>
              </>
            ) : (
              <>
                <UploadCloud className="h-6 w-6 text-muted-foreground" aria-hidden />
                <span className="text-sm font-medium text-foreground">
                  Click to choose a PDF file
                </span>
                <span className="text-xs text-muted-foreground">
                  Version {download.currentVersion + 1} will be created and the public link will switch instantly.
                </span>
              </>
            )}
          </button>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium text-foreground">Version history</p>
          {download.versions.length === 0 ? (
            <p className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              No uploaded versions yet — the current file is the static asset shipped with the site.
            </p>
          ) : (
            <ul className="grid max-h-56 gap-1.5 overflow-y-auto scrollbar-thin pr-1">
              {download.versions.map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border/60 px-3 py-2 text-xs"
                >
                  <Badge variant={v.version === download.currentVersion ? "default" : "secondary"} className="font-mono">
                    v{v.version}
                  </Badge>
                  {v.version === download.currentVersion ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-label="Current version" />
                  ) : null}
                  <span className="text-muted-foreground">{formatDateTime(v.createdAt)}</span>
                  {v.uploadedBy ? (
                    <span className="text-muted-foreground">by {v.uploadedBy}</span>
                  ) : null}
                  <a
                    href={pathHref(v.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Open
                    <span className="sr-only">{`version ${v.version} of ${download.name} (opens in a new tab)`}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
