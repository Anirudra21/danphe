"use client";

import { useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Briefcase, GripVertical, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { JOB_TYPES, type JobRow } from "@/components/admin/pages/shared";

interface JobForm {
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  email: string;
}

const EMPTY_FORM: JobForm = {
  title: "",
  department: "",
  location: "",
  type: "Full-time",
  description: "",
  email: "",
};

export function JobsManager({ initialJobs }: { initialJobs: JobRow[] }) {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobRow[]>(initialJobs);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<JobRow | null>(null);
  const [form, setForm] = useState<JobForm>(EMPTY_FORM);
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

  function openEdit(row: JobRow) {
    setEditing(row);
    setForm({
      title: row.title,
      department: row.department,
      location: row.location,
      type: row.type,
      description: row.description,
      email: row.email,
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function saveForm() {
    const title = form.title.trim();
    if (title.length < 2 || title.length > 150) {
      setFormError("Title must be 2-150 characters.");
      return;
    }
    if (form.email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Enter a valid email address (or leave it empty to use the page default).");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        department: form.department.trim(),
        location: form.location.trim(),
        type: form.type,
        description: form.description.trim(),
        email: form.email.trim(),
      };
      if (editing) {
        const data = await adminFetch<{ job: JobRow }>(`/api/admin/jobs/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setJobs((prev) => prev.map((j) => (j.id === editing.id ? data.job : j)));
        toast({ title: "Job opening updated", description: title });
      } else {
        const data = await adminFetch<{ job: JobRow }>("/api/admin/jobs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setJobs((prev) => [...prev, data.job]);
        toast({ title: "Job opening added", description: title });
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: JobRow) {
    setBusyId(row.id);
    const before = jobs;
    setJobs((prev) => prev.map((j) => (j.id === row.id ? { ...j, active: !j.active } : j)));
    try {
      await adminFetch(`/api/admin/jobs/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ active: !row.active }),
      });
    } catch (err) {
      setJobs(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    const before = jobs;
    setJobs((prev) => prev.filter((j) => j.id !== deleteId));
    try {
      await adminFetch(`/api/admin/jobs/${deleteId}`, { method: "DELETE" });
      toast({ title: "Job opening deleted" });
      setDeleteId(null);
    } catch (err) {
      setJobs(before);
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = jobs.findIndex((j) => j.id === active.id);
    const newIndex = jobs.findIndex((j) => j.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(jobs, oldIndex, newIndex);
    setJobs(next);
    try {
      await adminFetch("/api/admin/jobs/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((j) => j.id) }),
      });
    } catch (err) {
      setJobs(jobs);
      toast({ title: "Reorder failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Job Openings</h2>
          <p className="text-sm text-muted-foreground">Shown in the “Open Positions” grid on /careers.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          Add job
        </Button>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-8 w-8" aria-hidden />}
          title="No job openings"
          description="Add openings to show them on the careers page."
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={jobs.map((j) => j.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3">
              {jobs.map((job) => (
                <SortableJobRow
                  key={job.id}
                  job={job}
                  busy={busyId === job.id}
                  onEdit={() => openEdit(job)}
                  onToggle={() => void toggleActive(job)}
                  onDelete={() => setDeleteId(job.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit job opening" : "Add job opening"}</DialogTitle>
            <DialogDescription>Openings render on the careers page with an email apply button.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5">Title</Label>
              <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={150} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5">Department</Label>
                <Input
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  maxLength={100}
                  placeholder="Engineering"
                />
              </div>
              <div>
                <Label className="mb-1.5">Location</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  maxLength={100}
                  placeholder="Kathmandu, Nepal"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5">Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5">Apply email (optional)</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  maxLength={150}
                  placeholder="careers@danphehealth.com"
                />
              </div>
            </div>
            <div>
              <Label className="mb-1.5">Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={4}
                maxLength={3000}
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
              {editing ? "Save changes" : "Add job"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete job opening?"
        description="The opening is removed from the careers page immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function SortableJobRow({
  job,
  busy,
  onEdit,
  onToggle,
  onDelete,
}: {
  job: JobRow;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: job.id });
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
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{job.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {job.department}
          {job.department && job.location ? " · " : ""}
          {job.location} · {job.type}
          {job.email ? ` · ${job.email}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Badge variant={job.active ? "secondary" : "outline"}>{job.active ? "Open" : "Hidden"}</Badge>
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Open</Label>
          <Switch checked={job.active} onCheckedChange={onToggle} disabled={busy} aria-label={`Toggle ${job.title}`} />
        </div>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${job.title}`}>
          <Pencil className="h-4 w-4" aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete ${job.title}`}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </li>
  );
}
