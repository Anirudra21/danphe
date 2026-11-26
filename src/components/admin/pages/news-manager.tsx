"use client";

import { useState } from "react";
import Image from "next/image";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ImagePlus, Loader2, Newspaper, Pencil, Plus, Trash2 } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { MediaPickerDialog } from "@/components/admin/media/media-picker";
import type { NewsRow } from "@/components/admin/pages/shared";

interface NewsForm {
  title: string;
  date: string;
  author: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  link: string;
}

const EMPTY_FORM: NewsForm = {
  title: "",
  date: "",
  author: "",
  image: "",
  imageAlt: "",
  excerpt: "",
  link: "",
};

export function NewsManager({ initialPosts }: { initialPosts: NewsRow[] }) {
  const { toast } = useToast();
  const [posts, setPosts] = useState<NewsRow[]>(initialPosts);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<NewsRow | null>(null);
  const [form, setForm] = useState<NewsForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sensors = useSortSensors();

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(row: NewsRow) {
    setEditing(row);
    setForm({
      title: row.title,
      date: row.date,
      author: row.author,
      image: row.image,
      imageAlt: row.imageAlt,
      excerpt: row.excerpt,
      link: row.link,
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function saveForm() {
    const title = form.title.trim();
    if (title.length < 2 || title.length > 300) {
      setFormError("Title must be 2-300 characters.");
      return;
    }
    if (form.date !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(form.date.trim())) {
      setFormError("Date must be in YYYY-MM-DD format (e.g. 2024-01-08).");
      return;
    }
    if (form.link !== "" && !form.link.trim().startsWith("http://") && !form.link.trim().startsWith("https://")) {
      setFormError("Link must start with http:// or https:// (or leave it empty).");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        date: form.date.trim(),
        author: form.author.trim(),
        image: form.image.trim(),
        imageAlt: form.imageAlt.trim(),
        excerpt: form.excerpt.trim(),
        link: form.link.trim(),
      };
      if (editing) {
        const data = await adminFetch<{ post: NewsRow }>(`/api/admin/news/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setPosts((prev) => prev.map((p) => (p.id === editing.id ? data.post : p)));
        toast({ title: "News post updated", description: title });
      } else {
        const data = await adminFetch<{ post: NewsRow }>("/api/admin/news", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setPosts((prev) => [...prev, data.post]);
        toast({ title: "News post added", description: title });
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: NewsRow) {
    setBusyId(row.id);
    const before = posts;
    setPosts((prev) => prev.map((p) => (p.id === row.id ? { ...p, active: !p.active } : p)));
    try {
      await adminFetch(`/api/admin/news/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ active: !row.active }),
      });
    } catch (err) {
      setPosts(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    const before = posts;
    setPosts((prev) => prev.filter((p) => p.id !== deleteId));
    try {
      await adminFetch(`/api/admin/news/${deleteId}`, { method: "DELETE" });
      toast({ title: "News post deleted" });
      setDeleteId(null);
    } catch (err) {
      setPosts(before);
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = posts.findIndex((p) => p.id === active.id);
    const newIndex = posts.findIndex((p) => p.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(posts, oldIndex, newIndex);
    setPosts(next);
    try {
      await adminFetch("/api/admin/news/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      });
    } catch (err) {
      setPosts(posts);
      toast({ title: "Reorder failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">News Posts</h2>
          <p className="text-sm text-muted-foreground">Cards shown on the /news-events page.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          Add post
        </Button>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="h-8 w-8" aria-hidden />}
          title="No news posts"
          description="Add articles and announcements to show on the news page."
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={posts.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3">
              {posts.map((post) => (
                <SortableNewsRow
                  key={post.id}
                  post={post}
                  busy={busyId === post.id}
                  onEdit={() => openEdit(post)}
                  onToggle={() => void toggleActive(post)}
                  onDelete={() => setDeleteId(post.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit news post" : "Add news post"}</DialogTitle>
            <DialogDescription>Each post renders as a card on the news &amp; events page.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5">Title</Label>
              <Textarea value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} rows={2} maxLength={300} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5">Date (YYYY-MM-DD)</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  maxLength={40}
                />
              </div>
              <div>
                <Label className="mb-1.5">Author</Label>
                <Input
                  value={form.author}
                  onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                  maxLength={150}
                  placeholder="Danphe Health"
                />
              </div>
            </div>
            <div>
              <Label className="mb-1.5">Image URL</Label>
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {form.image ? (
                    <Image src={form.image} alt="" width={96} height={56} className="h-full w-full object-cover" unoptimized />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-muted-foreground" aria-hidden />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Input
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    placeholder="/images/news/... or uploaded URL"
                    maxLength={1000}
                  />
                  <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => setPickerOpen(true)}>
                    Browse
                  </Button>
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-1.5">Image alt text</Label>
              <Input value={form.imageAlt} onChange={(e) => setForm((f) => ({ ...f, imageAlt: e.target.value }))} maxLength={300} />
            </div>
            <div>
              <Label className="mb-1.5">Excerpt</Label>
              <Textarea value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} rows={4} maxLength={2000} />
            </div>
            <div>
              <Label className="mb-1.5">External link (optional)</Label>
              <Input
                value={form.link}
                onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                maxLength={1000}
                placeholder="https://example.com/article"
              />
            </div>
            {formError ? (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void saveForm()} disabled={saving}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : null}
              {editing ? "Save changes" : "Add post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        folder="uploads"
        kind="image"
        title="Post image"
        onSelect={(m) => setForm((f) => ({ ...f, image: m.publicUrl }))}
      />

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete news post?"
        description="The post is removed from the news page immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function SortableNewsRow({
  post,
  busy,
  onEdit,
  onToggle,
  onDelete,
}: {
  post: NewsRow;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: post.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-xl border border-border bg-card p-3 ${isDragging ? "opacity-60 shadow-lg" : ""}`}
    >
      <button
        type="button"
        className="cursor-grab touch-none p-1 text-muted-foreground hover:text-foreground"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-5 w-5" aria-hidden />
      </button>
      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-border">
        {post.image ? (
          <Image src={post.image} alt="" fill sizes="96px" className="object-cover" unoptimized />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
            <Newspaper className="h-5 w-5" aria-hidden />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium text-foreground">{post.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {post.date || "no date"} · {post.author || "unknown author"}
          {post.link ? " · linked" : ""}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Badge variant={post.active ? "secondary" : "outline"}>{post.active ? "Shown" : "Hidden"}</Badge>
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Shown</Label>
          <Switch checked={post.active} onCheckedChange={onToggle} disabled={busy} aria-label={`Toggle ${post.title}`} />
        </div>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${post.title}`}>
          <Pencil className="h-4 w-4" aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete ${post.title}`}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </li>
  );
}
