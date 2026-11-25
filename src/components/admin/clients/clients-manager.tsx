"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Building2,
  ExternalLink,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { MediaPickerField } from "@/components/admin/media/media-picker";
import { InitialsAvatar } from "@/components/admin/initials-avatar";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { initialsFromName, type ClientRow } from "@/components/admin/clients/shared";

interface ClientForm {
  name: string;
  url: string;
  logo: { path: string; publicUrl: string; altText?: string } | null;
  featured: boolean;
  showInMarquee: boolean;
}

const EMPTY_FORM: ClientForm = {
  name: "",
  url: "",
  logo: null,
  featured: false,
  showInMarquee: true,
};

/** Reorders the full list after a drag within the (possibly filtered) view. */
function reorderAll(all: ClientRow[], visible: ClientRow[], activeId: string, overId: string): ClientRow[] | null {
  if (activeId === overId) return null;
  const visibleIds = new Set(visible.map((v) => v.id));
  const from = visible.findIndex((v) => v.id === activeId);
  const to = visible.findIndex((v) => v.id === overId);
  if (from === -1 || to === -1) return null;
  const reordered = arrayMove(visible, from, to);
  const result = [...all];
  let k = 0;
  for (let i = 0; i < result.length; i++) {
    if (visibleIds.has(result[i].id)) result[i] = reordered[k++];
  }
  return result;
}

export function ClientsManager({ initialClients }: { initialClients: ClientRow[] }) {
  const { toast } = useToast();
  const [items, setItems] = useState<ClientRow[]>(initialClients);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [form, setForm] = useState<ClientForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const sensors = useSortSensors();

  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () => (needle ? items.filter((c) => c.name.toLowerCase().includes(needle)) : items),
    [items, needle]
  );

  async function refresh() {
    setLoading(true);
    try {
      const data = await adminFetch<{ clients: ClientRow[] }>("/api/admin/clients");
      setItems(data.clients);
    } catch (err) {
      toast({ title: "Could not reload clients", description: (err as Error).message, variant: "destructive" });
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

  function openEdit(row: ClientRow) {
    setEditing(row);
    setForm({
      name: row.name,
      url: row.url ?? "",
      logo: row.logoPath ? { path: row.logoPath, publicUrl: row.logoUrl ?? row.logoPath } : null,
      featured: row.featured,
      showInMarquee: row.showInMarquee,
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function saveForm() {
    const name = form.name.trim();
    if (name.length < 2 || name.length > 150) {
      setFormError("Client name must be 2-150 characters.");
      return;
    }
    const url = form.url.trim();
    if (url !== "" && !/^https?:\/\//i.test(url)) {
      setFormError("Website URL must start with http:// or https://.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        url: url === "" ? null : url,
        logoPath: form.logo?.path ?? null,
        featured: form.featured,
        showInMarquee: form.showInMarquee,
      };
      if (editing) {
        const data = await adminFetch<{ client: ClientRow }>(`/api/admin/clients/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setItems((prev) => prev.map((c) => (c.id === editing.id ? data.client : c)));
        toast({ title: "Client updated", description: name });
      } else {
        const data = await adminFetch<{ client: ClientRow }>("/api/admin/clients", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setItems((prev) => [...prev, data.client]);
        toast({ title: "Client added", description: name });
      }
      setDialogOpen(false);
    } catch (err) {
      const message = (err as Error).message;
      setFormError(message);
      toast({ title: editing ? "Update failed" : "Could not add client", description: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(row: ClientRow, patch: { featured?: boolean; showInMarquee?: boolean }) {
    setBusyId(row.id);
    const before = items;
    setItems((prev) => prev.map((c) => (c.id === row.id ? { ...c, ...patch } : c)));
    try {
      await adminFetch(`/api/admin/clients/${row.id}`, { method: "PUT", body: JSON.stringify(patch) });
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
    setItems((prev) => prev.filter((c) => c.id !== deleteId));
    try {
      await adminFetch(`/api/admin/clients/${deleteId}`, { method: "DELETE" });
      toast({ title: "Client deleted" });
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
    const next = reorderAll(items, visible, String(active.id), String(over.id));
    if (!next) return;
    const before = items;
    setItems(next);
    try {
      await adminFetch("/api/admin/clients/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((c) => c.id) }),
      });
    } catch (err) {
      setItems(before);
      toast({ title: "Reorder reverted", description: (err as Error).message, variant: "destructive" });
    }
  }

  const deleteTarget = items.find((c) => c.id === deleteId) ?? null;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Clients"
        description="Manage the hospitals and clinics shown in the client marquee and logo grids."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="mr-2 h-4 w-4" aria-hidden />}
              Refresh
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add client
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by name..."
            className="pl-9"
            aria-label="Search clients by name"
          />
        </div>
        <p className="text-sm text-muted-foreground" role="status">
          {loading
            ? "Reloading..."
            : needle
              ? `${visible.length} of ${items.length} clients match "${search.trim()}"`
              : `${items.length} ${items.length === 1 ? "client" : "clients"}`}
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-7 w-7" aria-hidden />}
          title="No clients yet"
          description="Add the first hospital or clinic to populate the public client sections."
          action={
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add client
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" aria-hidden />}
          title="No matches"
          description={`No client name contains "${search.trim()}". Try a different search.`}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
            <div className="min-w-[720px] overflow-x-auto">
              <DndContext id="admin-clients-list" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={visible.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-card">
                      <TableRow>
                        <TableHead className="w-10"><span className="sr-only">Reorder</span></TableHead>
                        <TableHead className="w-16">Logo</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="w-56">Website</TableHead>
                        <TableHead className="w-24 text-center">Featured</TableHead>
                        <TableHead className="w-28 text-center">Marquee</TableHead>
                        <TableHead className="w-24 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading
                        ? Array.from({ length: 6 }).map((_, i) => (
                            <TableRow key={`skeleton-${i}`}>
                              <TableCell colSpan={7}>
                                <div className="flex items-center gap-3">
                                  <Skeleton className="h-10 w-10 rounded-lg" />
                                  <Skeleton className="h-4 w-48" />
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        : visible.map((row) => (
                            <SortableClientRow
                              key={row.id}
                              row={row}
                              busy={busyId === row.id}
                              onEdit={() => openEdit(row)}
                              onDelete={() => setDeleteId(row.id)}
                              onToggleFeatured={() => void toggleFlag(row, { featured: !row.featured })}
                              onToggleMarquee={() => void toggleFlag(row, { showInMarquee: !row.showInMarquee })}
                            />
                          ))}
                    </TableBody>
                  </Table>
                </SortableContext>
              </DndContext>
            </div>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => !saving && setDialogOpen(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Add client"}</DialogTitle>
            <DialogDescription>
              Clients without a logo render a teal initials tile on the public site.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="client-name">Client name</Label>
              <Input
                id="client-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Mark International Kidney Center"
                maxLength={150}
                aria-describedby="client-name-hint"
              />
              <p id="client-name-hint" className="text-xs text-muted-foreground">
                2-150 characters. Initials are generated automatically.
              </p>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="client-url">Website URL (optional)</Label>
              <Input
                id="client-url"
                type="url"
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://example.com"
              />
            </div>

            <div className="flex flex-wrap items-start gap-6">
              <MediaPickerField
                label="Logo"
                folder="images/clients"
                aspect="wide"
                value={form.logo}
                onChange={(media) => setForm((f) => ({ ...f, logo: media }))}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium text-foreground">Fallback avatar</p>
                <div className="flex items-center gap-3">
                  <InitialsAvatar name={form.name} size="md" />
                  <p className="max-w-[180px] text-xs text-muted-foreground">
                    Shown when no logo is set. Initials:{" "}
                    <span className="font-semibold text-foreground">{initialsFromName(form.name) || "—"}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  id="client-featured"
                  checked={form.featured}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, featured: v }))}
                />
                <Label htmlFor="client-featured" className="font-normal">Featured</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="client-marquee"
                  checked={form.showInMarquee}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, showInMarquee: v }))}
                />
                <Label htmlFor="client-marquee" className="font-normal">Show in marquee</Label>
              </div>
            </div>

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
              {editing ? "Save changes" : "Add client"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => !deleting && setDeleteId(v ? deleteId : null)}
        title="Delete client?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from the public site immediately.`
            : "This client will be removed."
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function SortableClientRow({
  row,
  busy,
  onEdit,
  onDelete,
  onToggleFeatured,
  onToggleMarquee,
}: {
  row: ClientRow;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFeatured: () => void;
  onToggleMarquee: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: row.id });

  return (
    <TableRow
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "relative z-20 opacity-80 shadow-lg" : undefined}
    >
      <TableCell className="w-10">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${row.name}`}
          className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
      </TableCell>
      <TableCell className="w-16">
        {row.logoUrl ? (
          <Image
            src={row.logoUrl}
            alt={`${row.name} logo`}
            width={48}
            height={32}
            className="h-10 w-14 rounded-md border border-border bg-muted object-contain p-1"
            unoptimized
          />
        ) : (
          <InitialsAvatar name={row.name} initials={row.initials} size="md" />
        )}
      </TableCell>
      <TableCell className="max-w-[260px]">
        <p className="truncate font-medium text-foreground">{row.name}</p>
        {row.initials ? <p className="text-xs text-muted-foreground">Initials: {row.initials}</p> : null}
      </TableCell>
      <TableCell className="max-w-[220px]">
        {row.url ? (
          <a
            href={row.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 truncate text-sm text-teal-700 hover:underline dark:text-teal-400"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{row.url.replace(/^https?:\/\//, "")}</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-center">
        <button
          type="button"
          onClick={onToggleFeatured}
          disabled={busy}
          aria-pressed={row.featured}
          aria-label={row.featured ? `Remove featured flag from ${row.name}` : `Mark ${row.name} as featured`}
          title={row.featured ? "Featured" : "Not featured"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <Star
            className={`h-5 w-5 ${row.featured ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`}
            aria-hidden
          />
        </button>
      </TableCell>
      <TableCell className="text-center">
        <Switch
          checked={row.showInMarquee}
          onCheckedChange={onToggleMarquee}
          disabled={busy}
          aria-label={`Toggle ${row.name} in the marquee`}
        />
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${row.name}`}>
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label={`Delete ${row.name}`}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
