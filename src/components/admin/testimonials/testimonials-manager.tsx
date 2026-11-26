"use client";

import { useState } from "react";
import Image from "next/image";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Loader2, Pencil, Plus, Quote, RefreshCw, Trash2 } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { MediaPickerField } from "@/components/admin/media/media-picker";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { truncateQuote, type TestimonialRow } from "@/components/admin/testimonials/shared";

interface TestimonialForm {
  quote: string;
  name: string;
  organization: string;
  logo: { path: string; publicUrl: string; altText?: string } | null;
}

const EMPTY_FORM: TestimonialForm = { quote: "", name: "", organization: "", logo: null };

export function TestimonialsManager({ initialTestimonials }: { initialTestimonials: TestimonialRow[] }) {
  const { toast } = useToast();
  const [items, setItems] = useState<TestimonialRow[]>(initialTestimonials);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialRow | null>(null);
  const [form, setForm] = useState<TestimonialForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sensors = useSortSensors();

  async function refresh() {
    setLoading(true);
    try {
      const data = await adminFetch<{ testimonials: TestimonialRow[] }>("/api/admin/testimonials");
      setItems(data.testimonials);
    } catch (err) {
      toast({ title: "Could not reload testimonials", description: (err as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(row: TestimonialRow) {
    setEditing(row);
    setForm({
      quote: row.quote,
      name: row.name,
      organization: row.organization,
      logo: row.logoPath ? { path: row.logoPath, publicUrl: row.logoUrl ?? row.logoPath } : null,
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function saveForm() {
    const quote = form.quote.trim();
    const name = form.name.trim();
    if (quote.length < 5 || quote.length > 1000) {
      setFormError("Quote must be 5-1000 characters.");
      return;
    }
    if (name.length < 2 || name.length > 150) {
      setFormError("Name must be 2-150 characters.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        quote,
        name,
        organization: form.organization.trim(),
        logoPath: form.logo?.path ?? null,
      };
      if (editing) {
        const data = await adminFetch<{ testimonial: TestimonialRow }>(`/api/admin/testimonials/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setItems((prev) => prev.map((t) => (t.id === editing.id ? data.testimonial : t)));
        toast({ title: "Testimonial updated", description: name });
      } else {
        const data = await adminFetch<{ testimonial: TestimonialRow }>("/api/admin/testimonials", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setItems((prev) => [...prev, data.testimonial]);
        toast({ title: "Testimonial added", description: name });
      }
      setDialogOpen(false);
    } catch (err) {
      const message = (err as Error).message;
      setFormError(message);
      toast({ title: editing ? "Update failed" : "Could not add testimonial", description: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: TestimonialRow) {
    setBusyId(row.id);
    const before = items;
    setItems((prev) => prev.map((t) => (t.id === row.id ? { ...t, active: !t.active } : t)));
    try {
      await adminFetch(`/api/admin/testimonials/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ active: !row.active }),
      });
    } catch (err) {
      setItems(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    const before = items;
    setItems((prev) => prev.filter((t) => t.id !== deleteId));
    try {
      await adminFetch(`/api/admin/testimonials/${deleteId}`, { method: "DELETE" });
      toast({ title: "Testimonial deleted" });
      setDeleteId(null);
    } catch (err) {
      setItems(before);
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((t) => t.id === active.id);
    const to = items.findIndex((t) => t.id === over.id);
    if (from === -1 || to === -1) return;
    const next = arrayMove(items, from, to);
    const before = items;
    setItems(next);
    try {
      await adminFetch("/api/admin/testimonials/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((t) => t.id) }),
      });
    } catch (err) {
      setItems(before);
      toast({ title: "Reorder reverted", description: (err as Error).message, variant: "destructive" });
    }
  }

  const deleteTarget = items.find((t) => t.id === deleteId) ?? null;
  const activeCount = items.filter((t) => t.active).length;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Testimonials"
        description="Quotes shown in the homepage testimonial slider. Reorder cards to change their sequence."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="mr-2 h-4 w-4" aria-hidden />}
              Refresh
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add testimonial
            </Button>
          </>
        }
      />

      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {loading
          ? "Reloading..."
          : `${items.length} ${items.length === 1 ? "testimonial" : "testimonials"}, ${activeCount} active`}
      </p>

      {items.length === 0 ? (
        <EmptyState
          icon={<Quote className="h-7 w-7" aria-hidden />}
          title="No testimonials yet"
          description="Add the first client quote to populate the public testimonial slider."
          action={
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add testimonial
            </Button>
          }
        />
      ) : (
        <DndContext id="admin-testimonials-list" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto scrollbar-thin pr-1" aria-label="Testimonials, in display order">
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <li key={`skeleton-${i}`}>
                      <Card>
                        <CardContent className="flex gap-4 p-4">
                          <Skeleton className="h-10 w-10 rounded-lg" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-3 w-32" />
                          </div>
                        </CardContent>
                      </Card>
                    </li>
                  ))
                : items.map((row) => (
                    <SortableTestimonialCard
                      key={row.id}
                      row={row}
                      busy={busyId === row.id}
                      onEdit={() => openEdit(row)}
                      onDelete={() => setDeleteId(row.id)}
                      onToggleActive={() => void toggleActive(row)}
                    />
                  ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => !saving && setDialogOpen(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit testimonial from ${editing.name}` : "Add testimonial"}</DialogTitle>
            <DialogDescription>
              Active testimonials appear on the public homepage in the configured order.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="testimonial-quote">Quote</Label>
              <Textarea
                id="testimonial-quote"
                value={form.quote}
                onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
                placeholder="MI Kidney Centre is focusing on spreading Dialysis services..."
                rows={5}
                maxLength={1000}
                aria-describedby="testimonial-quote-hint"
              />
              <p id="testimonial-quote-hint" className="text-xs text-muted-foreground">
                5-1000 characters. {form.quote.trim().length}/1000
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="testimonial-name">Client name</Label>
                <Input
                  id="testimonial-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Mark International Kidney Center"
                  maxLength={150}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="testimonial-organization">Organization</Label>
                <Input
                  id="testimonial-organization"
                  value={form.organization}
                  onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                  placeholder="Mark International Kidney Center"
                  maxLength={150}
                />
              </div>
            </div>

            <MediaPickerField
              label="Organization logo"
              folder="images/clients"
              aspect="wide"
              value={form.logo}
              onChange={(media) => setForm((f) => ({ ...f, logo: media }))}
            />

            {formError ? (
              <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void saveForm()} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {editing ? "Save changes" : "Add testimonial"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => !deleting && setDeleteId(v ? deleteId : null)}
        title="Delete testimonial?"
        description={
          deleteTarget
            ? `The quote from "${deleteTarget.name}" will be removed from the public site immediately.`
            : "This testimonial will be removed."
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function SortableTestimonialCard({
  row,
  busy,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  row: TestimonialRow;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: row.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "relative z-20 opacity-80" : undefined}
    >
      <Card className={row.active ? "" : "opacity-70"}>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder testimonial from ${row.name}`}
            className="flex h-9 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden />
          </button>

          {row.logoUrl ? (
            <Image
              src={row.logoUrl}
              alt={`${row.name} logo`}
              width={56}
              height={40}
              className="h-10 w-14 shrink-0 rounded-md border border-border bg-muted object-contain p-1"
              unoptimized
            />
          ) : null}

          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">
              <Quote className="mr-1 inline h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              {truncateQuote(row.quote)}
            </p>
            <p className="mt-2 text-sm font-medium text-foreground">{row.name}</p>
            {row.organization ? (
              <p className="text-xs text-muted-foreground">{row.organization}</p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
            <div className="flex items-center gap-2">
              <Switch
                checked={row.active}
                onCheckedChange={onToggleActive}
                disabled={busy}
                aria-label={`Toggle visibility of the testimonial from ${row.name}`}
              />
              <span className="text-xs text-muted-foreground sm:hidden">{row.active ? "Active" : "Hidden"}</span>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit testimonial from ${row.name}`}>
                <Pencil className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onDelete}
                aria-label={`Delete testimonial from ${row.name}`}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}
