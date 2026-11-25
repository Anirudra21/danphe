"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Search, Upload, ImagePlus, Check, X, FileText } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";

export interface MediaAssetLite {
  id: string;
  path: string;
  publicUrl: string;
  filename: string;
  folder: string;
  mimeType: string;
  altText: string;
  thumbUrl: string;
  source: string;
}

export interface PickedMedia {
  id: string;
  path: string;
  publicUrl: string;
  altText: string;
}

/**
 * Media library picker dialog - lists library assets (searchable) and allows
 * uploads. Every image picker in the dashboard routes through this component
 * so no remote image URLs are ever stored.
 */
export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  accept = "image/*",
  kind = "image",
  folder = "uploads",
  title = "Select media",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: PickedMedia) => void;
  accept?: string;
  /** image | pdf */
  kind?: "image" | "pdf";
  folder?: string;
  title?: string;
}) {
  const { toast } = useToast();
  const [assets, setAssets] = useState<MediaAssetLite[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (term: string) => {
      setLoading(true);
      try {
        const data = await adminFetch<{ assets: MediaAssetLite[] }>(
          `/api/admin/media?search=${encodeURIComponent(term)}`
        );
        setAssets(
          data.assets.filter((a) =>
            kind === "pdf" ? a.mimeType === "application/pdf" : a.mimeType !== "application/pdf"
          )
        );
      } catch (err) {
        toast({ title: "Could not load the media library", description: (err as Error).message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    },
    [kind, toast]
  );

  useEffect(() => {
    if (open) void load(search);
  }, [open, search, load]);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", folder);
      const data = await adminFetch<{ asset: MediaAssetLite }>("/api/admin/media", { method: "POST", body: form });
      await load(search);
      setSelected(data.asset.id);
      toast({ title: "Uploaded", description: data.asset.filename });
    } catch (err) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const chosen = assets.find((a) => a.id === selected) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Pick a file from the library or upload a new one. Uploads are optimized to WebP
            automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files..."
              className="pl-9"
              aria-label="Search media"
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUpload(f);
            }}
          />
          <Button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Upload className="mr-2 h-4 w-4" aria-hidden />}
            {uploading ? "Uploading..." : "Upload"}
          </Button>
          <Button
            type="button"
            disabled={!chosen}
            onClick={() => {
              if (chosen) {
                onSelect({ id: chosen.id, path: chosen.path, publicUrl: chosen.publicUrl, altText: chosen.altText });
                onOpenChange(false);
              }
            }}
          >
            <Check className="mr-2 h-4 w-4" aria-hidden />
            Use selected
          </Button>
        </div>

        <ScrollArea className="h-[55vh] pr-3">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden /> Loading library...
            </div>
          ) : assets.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No files yet. Upload the first one.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(a.id === selected ? null : a.id)}
                    aria-pressed={a.id === selected}
                    className={`group w-full overflow-hidden rounded-lg border text-left transition-colors ${
                      a.id === selected ? "border-primary ring-2 ring-ring" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex h-24 items-center justify-center bg-muted">
                      {a.mimeType === "application/pdf" ? (
                        <FileText className="h-8 w-8 text-muted-foreground" aria-hidden />
                      ) : (
                        <Image
                          src={a.thumbUrl || a.publicUrl}
                          alt={a.altText || a.filename}
                          width={96}
                          height={96}
                          className="h-full w-full object-cover"
                          unoptimized
                        />
                      )}
                    </div>
                    <div className="truncate px-2 py-1.5 text-xs text-foreground">{a.filename}</div>
                    <div className="px-2 pb-1.5 text-[10px] text-muted-foreground">{a.folder}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Form field for picking media: preview + Change/Clear buttons. Renders an
 * placeholder tile when empty.
 */
export function MediaPickerField({
  value,
  onChange,
  label,
  folder = "uploads",
  kind = "image",
  aspect = "square",
}: {
  value: { path: string; publicUrl: string; altText?: string } | null;
  onChange: (media: { path: string; publicUrl: string; altText?: string } | null) => void;
  label: string;
  folder?: string;
  kind?: "image" | "pdf";
  aspect?: "square" | "wide";
}) {
  const [open, setOpen] = useState(false);
  const isImage = kind === "image";

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-foreground">{label}</p>
      <div className="flex items-center gap-3">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted ${
            aspect === "square" ? "h-16 w-16" : "h-16 w-28"
          }`}
        >
          {value && isImage ? (
            <Image
              src={value.publicUrl}
              alt={value.altText ?? ""}
              width={112}
              height={64}
              className="h-full w-full object-cover"
              unoptimized
            />
          ) : value ? (
            <FileText className="h-7 w-7 text-muted-foreground" aria-hidden />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
              {value ? "Change" : "Select"}
            </Button>
            {value ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} aria-label="Remove selection">
                <X className="h-4 w-4" aria-hidden />
              </Button>
            ) : null}
          </div>
          {value ? (
            <p className="max-w-[220px] truncate text-xs text-muted-foreground">{value.path}</p>
          ) : (
            <p className="text-xs text-muted-foreground">Nothing selected</p>
          )}
        </div>
      </div>

      <MediaPickerDialog
        open={open}
        onOpenChange={setOpen}
        folder={folder}
        kind={kind}
        title={label}
        onSelect={(m) => onChange({ path: m.path, publicUrl: m.publicUrl, altText: m.altText })}
      />
    </div>
  );
}
