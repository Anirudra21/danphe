"use client";

import { useState } from "react";
import Image from "next/image";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Loader2, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import type { TeamRow } from "@/components/admin/pages/shared";

interface TeamForm {
  name: string;
  role: string;
  photo: string;
}

const EMPTY_FORM: TeamForm = { name: "", role: "", photo: "" };

export function TeamManager({ initialMembers }: { initialMembers: TeamRow[] }) {
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamRow[]>(initialMembers);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TeamRow | null>(null);
  const [form, setForm] = useState<TeamForm>(EMPTY_FORM);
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

  function openEdit(row: TeamRow) {
    setEditing(row);
    setForm({ name: row.name, role: row.role, photo: row.photo });
    setFormError(null);
    setDialogOpen(true);
  }

  async function saveForm() {
    const name = form.name.trim();
    if (name.length < 2 || name.length > 150) {
      setFormError("Name must be 2-150 characters.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = { name, role: form.role.trim(), photo: form.photo.trim() };
      if (editing) {
        const data = await adminFetch<{ member: TeamRow }>(`/api/admin/team/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setMembers((prev) => prev.map((m) => (m.id === editing.id ? data.member : m)));
        toast({ title: "Team member updated", description: name });
      } else {
        const data = await adminFetch<{ member: TeamRow }>("/api/admin/team", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMembers((prev) => [...prev, data.member]);
        toast({ title: "Team member added", description: name });
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(row: TeamRow) {
    setBusyId(row.id);
    const before = members;
    setMembers((prev) => prev.map((m) => (m.id === row.id ? { ...m, active: !m.active } : m)));
    try {
      await adminFetch(`/api/admin/team/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ active: !row.active }),
      });
    } catch (err) {
      setMembers(before);
      toast({ title: "Change reverted", description: (err as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    const before = members;
    setMembers((prev) => prev.filter((m) => m.id !== deleteId));
    try {
      await adminFetch(`/api/admin/team/${deleteId}`, { method: "DELETE" });
      toast({ title: "Team member deleted" });
      setDeleteId(null);
    } catch (err) {
      setMembers(before);
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = members.findIndex((m) => m.id === active.id);
    const newIndex = members.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(members, oldIndex, newIndex);
    setMembers(next);
    try {
      await adminFetch("/api/admin/team/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((m) => m.id) }),
      });
    } catch (err) {
      setMembers(members);
      toast({ title: "Reorder failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Team Members</h2>
          <p className="text-sm text-muted-foreground">Shown in the “Professional Team Members” grid on /company.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          Add member
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<UserRound className="h-8 w-8" aria-hidden />}
          title="No team members"
          description="Add the people shown on the company page."
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={members.map((m) => m.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-3">
              {members.map((m) => (
                <SortableMemberRow
                  key={m.id}
                  member={m}
                  busy={busyId === m.id}
                  onEdit={() => openEdit(m)}
                  onToggle={() => void toggleActive(m)}
                  onDelete={() => setDeleteId(m.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit team member" : "Add team member"}</DialogTitle>
            <DialogDescription>Members render on the company page team grid.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5">Name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={150} />
            </div>
            <div>
              <Label className="mb-1.5">Role</Label>
              <Textarea
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                rows={2}
                maxLength={200}
                placeholder="Chairman"
              />
              <p className="mt-1 text-xs text-muted-foreground">Line breaks are rendered.</p>
            </div>
            <div>
              <Label className="mb-1.5">Photo URL</Label>
              <Input
                value={form.photo}
                onChange={(e) => setForm((f) => ({ ...f, photo: e.target.value }))}
                placeholder="/images/team/... or an uploaded URL"
                maxLength={1000}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Tip: upload photos in the Media Library, then paste the URL here.
              </p>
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
              {editing ? "Save changes" : "Add member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete team member?"
        description="The member is removed from the company page immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function SortableMemberRow({
  member,
  busy,
  onEdit,
  onToggle,
  onDelete,
}: {
  member: TeamRow;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: member.id });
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
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-ring/20">
        {member.photo ? (
          <Image src={member.photo} alt="" fill sizes="48px" className="object-cover object-top" unoptimized />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
            <UserRound className="h-5 w-5" aria-hidden />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
        <p className="truncate text-xs whitespace-pre-line text-muted-foreground">{member.role}</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Shown</Label>
          <Switch checked={member.active} onCheckedChange={onToggle} disabled={busy} aria-label={`Toggle ${member.name}`} />
        </div>
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${member.name}`}>
          <Pencil className="h-4 w-4" aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete ${member.name}`}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </li>
  );
}
