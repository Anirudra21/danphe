"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/admin/empty-state";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { formatBytes } from "@/components/admin/media/format";
import {
  FileText,
  ImagePlus,
  Loader2,
  Pencil,
  Search,
  Trash2,
  Upload,
  ExternalLink,
} from "lucide-react";

export interface MediaRow {
  id: string;
  path: string;
  publicUrl: string;
  filename: string;
  folder: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  altText: string;
  thumbUrl: string;
  source: string;
  uploadedBy: string;
  createdAt: string;
}

interface Usage {
  entity: string;
  id: string;
  label: string;
}

const FOLDER_WHITELIST = ["uploads", "clients", "modules", "brand", "downloads", "misc"];

/**
 * Media library: searchable/filterable grid, upload, rename + alt-text edit,
 * delete with a "used in" guard. Static assets shipped in /public are
 * read-only (registered by the seed so they remain referenceable).
 */
export function MediaLibrary({
  initialAssets,
  folders,
}: {
  initialAssets: MediaRow[];
  folders: string[];
}) {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaRow[]>(initialAssets);
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("all");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detail, setDetail] = useState<MediaRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaRow | null>(null);
  const [forceUsages, setForceUsages] = useState<Usage[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const isImage = (m: string) => m !== "application/pdf";

  const load = useCallback(
    async (term: string, folderFilter: string) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (term) qs.set("search", term);
        if (folderFilter !== "all") qs.set("folder", folderFilter);
        const data = await adminFetch<{ assets: MediaRow[] }>(`/api/admin/media?${qs.toString()}`);
        setAssets(data.assets);
      } catch (err) {
        toast({ title: "Could not load the media library", description: (err as Error).message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  // Debounced server-side search
  useEffect(() => {
    const t = setTimeout(() => void load(search, folder), 350);
    return () => clearTimeout(t);
  }, [search, folder, load]);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", folder === "all" ? "uploads" : folder);
      const data = await adminFetch<{ asset: MediaRow }>("/api/admin/media", { method: "POST", body: form });
      setAssets((prev) => [data.asset, ...prev]);
      toast({ title: "Uploaded", description: `${data.asset.filename} (${formatBytes(data.asset.size)})` });
    } catch (err) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleSaveDetail() {
    if (!detail) return;
    try {
      const data = await adminFetch<{ asset: MediaRow }>(`/api/admin/media/${detail.id}`, {
        method: "PATCH",
        body: JSON.stringify({ filename: detail.filename, altText: detail.altText }),
      });
      setAssets((prev) => prev.map((a) => (a.id === data.asset.id ? { ...a, ...data.asset } : a)));
      setDetail(null);
      toast({ title: "Saved", description: "File details updated." });
    } catch (err) {
      toast({ title: "Could not save", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function handleDelete(force: boolean) {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/media/${deleteTarget.id}${force ? "?force=true" : ""}`, { method: "DELETE" });
      setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      setDeleteTarget(null);
      setForceUsages(null);
      toast({ title: "Deleted", description: `${deleteTarget.filename} removed from the library.` });
    } catch (err) {
      const e = err as Error & { status?: number; data?: { usages?: Usage[] } };
      if (e.status === 409 && e.data?.usages) {
        // still in use - show references and offer a forced deletion
        setForceUsages(e.data.usages ?? []);
        toast({ title: "File is still in use", description: "Review the references below.", variant: "destructive" });
      } else {
        toast({ title: "Could not delete", description: e.message, variant: "destructive" });
      }
    } finally {
      setDeleting(false);
    }
  }

  const canWrite = true; // route-level guard: editors+admins reach this page

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, alt text or path..."
            className="pl-9"
            aria-label="Search media"
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleUpload(f);
          }}
        />
        <Button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || !canWrite}>
          {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Upload className="mr-2 h-4 w-4" aria-hidden />}
          {uploading ? "Uploading..." : "Upload file"}
        </Button>
      </div>

      <Tabs value={folder} onValueChange={setFolder}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all">All ({assets.length})</TabsTrigger>
          {folders
            .filter((f) => f && f !== ".")
            .map((f) => (
              <TabsTrigger key={f} value={f}>
                {f}
              </TabsTrigger>
            ))}
        </TabsList>
      </Tabs>

      {loading && assets.length === 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={<ImagePlus className="h-7 w-7" aria-hidden />}
          title="No files match"
          description="Try a different search or folder, or upload a new file."
          action={
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Upload className="mr-2 h-4 w-4" aria-hidden /> Upload file
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {assets.map((a) => (
            <li key={a.id}>
              <div className="group overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40">
                <button
                  type="button"
                  onClick={() => setDetail(a)}
                  className="block w-full"
                  aria-label={`Open details for ${a.filename}`}
                >
                  <div className="flex h-32 items-center justify-center bg-muted">
                    {isImage(a.mimeType) ? (
                      <Image
                        src={a.thumbUrl || a.publicUrl}
                        alt={a.altText || a.filename}
                        width={200}
                        height={128}
                        className="h-full w-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <FileText className="h-10 w-10 text-muted-foreground" aria-hidden />
                    )}
                  </div>
                </button>
                <div className="space-y-1 px-3 py-2">
                  <p className="truncate text-xs font-medium text-foreground" title={a.filename}>
                    {a.filename}
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10px] text-muted-foreground">{a.folder}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {a.source === "STATIC" ? <Badge variant="outline" className="px-1.5 text-[9px]">static</Badge> : null}
                      <button
                        type="button"
                        onClick={() => setDetail(a)}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label={`Edit ${a.filename}`}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      {a.source !== "STATIC" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(a);
                            setForceUsages(null);
                          }}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Delete ${a.filename}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Detail / edit dialog */}
      <Dialog open={detail !== null} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="sm:max-w-md">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="truncate pr-6">File details</DialogTitle>
                <DialogDescription>Rename the file or improve its alt text.</DialogDescription>
              </DialogHeader>
              <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                {isImage(detail.mimeType) ? (
                  <Image
                    src={detail.thumbUrl || detail.publicUrl}
                    alt={detail.altText || detail.filename}
                    width={480}
                    height={160}
                    className="h-full w-full object-contain"
                    unoptimized
                  />
                ) : (
                  <FileText className="h-12 w-12 text-muted-foreground" aria-hidden />
                )}
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p className="break-all">{detail.path}</p>
                <p>
                  {formatBytes(detail.size)}
                  {detail.width ? ` - ${detail.width}x${detail.height}` : ""} - {detail.mimeType} -
                  {detail.source === "STATIC" ? " static asset" : ` uploaded by ${detail.uploadedBy || "unknown"}`}
                </p>
                <a
                  href={detail.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Open file <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="media-filename">Filename</Label>
                  <Input
                    id="media-filename"
                    value={detail.filename}
                    onChange={(e) => setDetail({ ...detail, filename: e.target.value })}
                    maxLength={200}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="media-alt">Alt text (accessibility)</Label>
                  <Textarea
                    id="media-alt"
                    value={detail.altText}
                    onChange={(e) => setDetail({ ...detail, altText: e.target.value })}
                    rows={3}
                    maxLength={500}
                    placeholder="Describe the image for screen readers"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDetail(null)}>
                  Cancel
                </Button>
                <Button onClick={() => void handleSaveDetail()}>Save</Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => {
          if (!v) {
            setDeleteTarget(null);
            setForceUsages(null);
          }
        }}
        title={forceUsages ? "Delete anyway?" : "Delete file?"}
        description={
          forceUsages
            ? "Forcing deletion leaves the referencing content pointing at a missing file. Prefer removing the references first."
            : `This permanently removes "${deleteTarget?.filename}" from the library and disk.`
        }
        confirmLabel={forceUsages ? "Force delete" : "Delete"}
        loading={deleting}
        onConfirm={() => void handleDelete(Boolean(forceUsages))}
      >
        {forceUsages && forceUsages.length > 0 ? (
          <ul className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/50 p-2 text-xs">
            {forceUsages.map((u) => (
              <li key={`${u.entity}-${u.id}`} className="flex items-center gap-2">
                <Badge variant="secondary">{u.entity}</Badge>
                <span className="truncate">{u.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
