"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crosshair,
  GripVertical,
  Loader2,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { useSortSensors } from "@/components/admin/dnd/sensors";
import { MiniMap } from "@/components/admin/globe/mini-map";
import {
  LAT_MAX,
  LAT_MIN,
  LNG_MAX,
  LNG_MIN,
  MARKER_TYPES,
  formatCoordinate,
  parseCoordinate,
  type MarkerRow,
} from "@/components/admin/globe/shared";

/** Text-input draft for one marker row. */
interface MarkerDraft {
  id: string;
  name: string;
  lat: string;
  lng: string;
  metric: string;
  type: "Hospital" | "Partner";
}

type RowStatus = "idle" | "dirty" | "saving" | "saved" | "error";

const SAVE_DEBOUNCE_MS = 800;

function toDraft(row: MarkerRow): MarkerDraft {
  return {
    id: row.id,
    name: row.name,
    lat: formatCoordinate(row.lat),
    lng: formatCoordinate(row.lng),
    metric: row.metric,
    type: row.type,
  };
}

function validateDraft(draft: MarkerDraft): string | null {
  if (draft.name.trim().length < 2 || draft.name.trim().length > 80) {
    return "Name must be 2-80 characters.";
  }
  const lat = parseCoordinate(draft.lat);
  if (lat === null || lat < LAT_MIN || lat > LAT_MAX) {
    return `Latitude must be a number between ${LAT_MIN} and ${LAT_MAX}.`;
  }
  const lng = parseCoordinate(draft.lng);
  if (lng === null || lng < LNG_MIN || lng > LNG_MAX) {
    return `Longitude must be a number between ${LNG_MIN} and ${LNG_MAX}.`;
  }
  if (draft.metric.trim().length > 50) {
    return "Metric is limited to 50 characters.";
  }
  return null;
}

export function GlobeManager({ initialMarkers }: { initialMarkers: MarkerRow[] }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<MarkerRow[]>(initialMarkers);
  const [drafts, setDrafts] = useState<MarkerDraft[]>(() => initialMarkers.map(toDraft));
  const [status, setStatus] = useState<Record<string, RowStatus>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [adding, setAdding] = useState(false);

  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const sensors = useSortSensors();

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const t of map.values()) clearTimeout(t);
      map.clear();
    };
  }, []);

  const saveRow = useCallback(
    async (draft: MarkerDraft) => {
      const error = validateDraft(draft);
      if (error) {
        setStatus((s) => ({ ...s, [draft.id]: "error" }));
        setRowErrors((e) => ({ ...e, [draft.id]: error }));
        return;
      }
      setRowErrors((e) => ({ ...e, [draft.id]: "" }));
      setStatus((s) => ({ ...s, [draft.id]: "saving" }));
      const payload = {
        name: draft.name.trim(),
        lat: parseCoordinate(draft.lat) as number,
        lng: parseCoordinate(draft.lng) as number,
        metric: draft.metric.trim(),
        type: draft.type,
      };
      try {
        const data = await adminFetch<{ marker: MarkerRow }>(`/api/admin/globe/${draft.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setRows((prev) => prev.map((r) => (r.id === draft.id ? data.marker : r)));
        setStatus((s) => ({ ...s, [draft.id]: "saved" }));
      } catch (err) {
        setStatus((s) => ({ ...s, [draft.id]: "error" }));
        setRowErrors((e) => ({ ...e, [draft.id]: (err as Error).message }));
      }
    },
    []
  );

  function patchDraft(id: string, patch: Partial<MarkerDraft>) {
    setDrafts((prev) => {
      const next = prev.map((d) => (d.id === id ? { ...d, ...patch } : d));
      const draft = next.find((d) => d.id === id);
      if (draft) {
        setStatus((s) => ({ ...s, [id]: "dirty" }));
        const existing = timers.current.get(id);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(() => {
          timers.current.delete(id);
          void saveRow(draft);
        }, SAVE_DEBOUNCE_MS);
        timers.current.set(id, timer);
      }
      return next;
    });
  }

  async function addMarker() {
    setAdding(true);
    try {
      // New markers start on a sensible location (Kathmandu) instead of (0,0)
      // which would plot an ocean point on the public globe.
      const data = await adminFetch<{ marker: MarkerRow }>("/api/admin/globe", {
        method: "POST",
        body: JSON.stringify({ name: "New region", lat: 27.7, lng: 85.3, metric: "", type: "Hospital" }),
      });
      setRows((prev) => [...prev, data.marker]);
      setDrafts((prev) => [...prev, toDraft(data.marker)]);
      setSelectedId(data.marker.id);
      toast({
        title: "Marker added",
        description: "Pick coordinates on the map or type them inline — changes save automatically.",
      });
    } catch (err) {
      toast({ title: "Could not add marker", description: (err as Error).message, variant: "destructive" });
    } finally {
      setAdding(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    const timer = timers.current.get(deleteId);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(deleteId);
    }
    setDeleting(true);
    const beforeRows = rows;
    const beforeDrafts = drafts;
    setRows((prev) => prev.filter((r) => r.id !== deleteId));
    setDrafts((prev) => prev.filter((d) => d.id !== deleteId));
    if (selectedId === deleteId) setSelectedId(null);
    try {
      await adminFetch(`/api/admin/globe/${deleteId}`, { method: "DELETE" });
      toast({ title: "Marker deleted" });
      setDeleteId(null);
    } catch (err) {
      setRows(beforeRows);
      setDrafts(beforeDrafts);
      toast({ title: "Delete failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  function moveRow(id: string, direction: -1 | 1) {
    const from = rows.findIndex((r) => r.id === id);
    const to = from + direction;
    if (from === -1 || to < 0 || to >= rows.length) return;
    const next = arrayMove(rows, from, to);
    void persistOrder(next);
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = rows.findIndex((r) => r.id === active.id);
    const to = rows.findIndex((r) => r.id === over.id);
    if (from === -1 || to === -1) return;
    await persistOrder(arrayMove(rows, from, to));
  }

  async function persistOrder(next: MarkerRow[]) {
    const before = rows;
    setRows(next);
    try {
      await adminFetch("/api/admin/globe/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map((r) => r.id) }),
      });
    } catch (err) {
      setRows(before);
      toast({ title: "Reorder reverted", description: (err as Error).message, variant: "destructive" });
    }
  }

  /** Toggle the default/focus country shown highlighted on the public globe. */
  async function toggleDefault(row: MarkerRow) {
    const next = !row.isHighlighted;
    const before = rows;
    // Optimistic: exactly one highlighted row at a time.
    setRows((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, isHighlighted: next } : next ? { ...r, isHighlighted: false } : r))
    );
    try {
      await adminFetch(`/api/admin/globe/${row.id}`, {
        method: "PUT",
        body: JSON.stringify({ isHighlighted: next }),
      });
      toast({
        title: next ? "Default country updated" : "Default country cleared",
        description: next
          ? `"${row.name}" is now highlighted and focused on the public globe.`
          : "The public globe no longer highlights a default country.",
      });
    } catch (err) {
      setRows(before);
      toast({ title: "Could not update default country", description: (err as Error).message, variant: "destructive" });
    }
  }

  const selected = rows.find((r) => r.id === selectedId) ?? null;
  const selectedDraft = drafts.find((d) => d.id === selectedId) ?? null;
  const selectedMarker = selected
    ? {
        lat: parseCoordinate(selectedDraft?.lat ?? String(selected.lat)) ?? selected.lat,
        lng: parseCoordinate(selectedDraft?.lng ?? String(selected.lng)) ?? selected.lng,
      }
    : null;

  const hospitalCount = rows.filter((r) => r.type === "Hospital").length;
  const partnerCount = rows.filter((r) => r.type === "Partner").length;
  const defaultRow = rows.find((r) => r.isHighlighted) ?? null;

  return (
    <div className="min-w-0">
      <PageHeader
        title="Globe & regions"
        description="Markers plotted on the public homepage globe. Edits save automatically a moment after you stop typing."
        actions={
          <Button size="sm" onClick={() => void addMarker()} disabled={adding}>
            {adding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Plus className="mr-2 h-4 w-4" aria-hidden />}
            Add marker
          </Button>
        }
      />

      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {rows.length} markers — {hospitalCount} hospitals, {partnerCount} partners.
        {defaultRow ? ` Default country: ${defaultRow.name}.` : " No default country set."}
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-6 xl:self-start">
          <MiniMap
            marker={selectedMarker}
            selectedLabel={selected?.name ?? null}
            disabled={!selected}
            onApply={(lat, lng) => {
              if (!selectedId) return;
              patchDraft(selectedId, { lat: String(lat), lng: String(lng) });
              toast({ title: "Coordinates applied", description: `${lat}, ${lng} — saving automatically.` });
            }}
          />
        </div>

        <div>
          {rows.length === 0 ? (
            <EmptyState
              title="No markers yet"
              description="Add a marker to plot your first region on the globe."
              action={
                <Button size="sm" onClick={() => void addMarker()} disabled={adding}>
                  <Plus className="mr-2 h-4 w-4" aria-hidden />
                  Add marker
                </Button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
                <div className="min-w-[760px] overflow-x-auto">
                  <DndContext id="admin-globe-markers" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-card">
                          <TableRow>
                            <TableHead className="w-10"><span className="sr-only">Reorder</span></TableHead>
                            <TableHead className="w-44">Name</TableHead>
                            <TableHead className="w-24">Latitude</TableHead>
                            <TableHead className="w-24">Longitude</TableHead>
                            <TableHead className="w-32">Metric</TableHead>
                            <TableHead className="w-32">Type</TableHead>
                            <TableHead className="w-32">Status</TableHead>
                            <TableHead className="w-32 text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rows.map((row) => {
                            const draft = drafts.find((d) => d.id === row.id);
                            if (!draft) return null;
                            return (
                              <MarkerTableRow
                                key={row.id}
                                draft={draft}
                                isHighlighted={row.isHighlighted}
                                order={rows.findIndex((r) => r.id === row.id)}
                                total={rows.length}
                                selected={selectedId === row.id}
                                status={status[row.id] ?? "idle"}
                                error={rowErrors[row.id] ?? ""}
                                onSelect={() => setSelectedId(row.id)}
                                onChange={(patch) => patchDraft(row.id, patch)}
                                onMoveUp={() => moveRow(row.id, -1)}
                                onMoveDown={() => moveRow(row.id, 1)}
                                onDelete={() => setDeleteId(row.id)}
                                onToggleDefault={() => void toggleDefault(row)}
                              />
                            );
                          })}
                        </TableBody>
                      </Table>
                    </SortableContext>
                  </DndContext>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(v) => !deleting && setDeleteId(v ? deleteId : null)}
        title="Delete marker?"
        description={
          rows.find((r) => r.id === deleteId)
            ? `"${rows.find((r) => r.id === deleteId)?.name}" will disappear from the globe immediately.`
            : "This marker will be removed."
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function MarkerTableRow({
  draft,
  isHighlighted,
  order,
  total,
  selected,
  status,
  error,
  onSelect,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  onToggleDefault,
}: {
  draft: MarkerDraft;
  isHighlighted: boolean;
  order: number;
  total: number;
  selected: boolean;
  status: RowStatus;
  error: string;
  onSelect: () => void;
  onChange: (patch: Partial<MarkerDraft>) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onToggleDefault: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: draft.id });

  return (
    <TableRow
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${selected ? "bg-primary/5 ring-1 ring-primary/40" : ""} ${isDragging ? "relative z-20 opacity-80 shadow-lg" : ""}`}
    >
      <TableCell className="w-10">
        <div className="flex flex-col items-center gap-0.5">
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${draft.name}`}
            className="flex h-6 w-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden />
          </button>
          <div className="flex">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={order === 0}
              aria-label={`Move ${draft.name} up`}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
            >
              <ArrowUp className="h-3 w-3" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={order === total - 1}
              aria-label={`Move ${draft.name} down`}
              className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
            >
              <ArrowDown className="h-3 w-3" aria-hidden />
            </button>
          </div>
        </div>
      </TableCell>

      <TableCell className="w-44">
        <Label htmlFor={`marker-name-${draft.id}`} className="sr-only">
          Name
        </Label>
        <Input
          id={`marker-name-${draft.id}`}
          value={draft.name}
          maxLength={80}
          onChange={(e) => onChange({ name: e.target.value })}
          aria-label={`Name of ${draft.name}`}
        />
      </TableCell>

      <TableCell className="w-24">
        <Input
          type="number"
          step="0.1"
          min={LAT_MIN}
          max={LAT_MAX}
          value={draft.lat}
          onChange={(e) => onChange({ lat: e.target.value })}
          aria-label={`Latitude of ${draft.name}`}
          aria-invalid={error.includes("Latitude")}
        />
      </TableCell>

      <TableCell className="w-24">
        <Input
          type="number"
          step="0.1"
          min={LNG_MIN}
          max={LNG_MAX}
          value={draft.lng}
          onChange={(e) => onChange({ lng: e.target.value })}
          aria-label={`Longitude of ${draft.name}`}
          aria-invalid={error.includes("Longitude")}
        />
      </TableCell>

      <TableCell className="w-32">
        <Input
          value={draft.metric}
          maxLength={50}
          placeholder="60+ Hospitals"
          onChange={(e) => onChange({ metric: e.target.value })}
          aria-label={`Metric for ${draft.name}`}
        />
      </TableCell>

      <TableCell className="w-32">
        <Select value={draft.type} onValueChange={(v) => onChange({ type: v as MarkerDraft["type"] })}>
          <SelectTrigger aria-label={`Type of ${draft.name}`} className="w-[120px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MARKER_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>

      <TableCell className="w-32">
        <RowStatusCell status={status} error={error} />
      </TableCell>

      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleDefault}
            aria-pressed={isHighlighted}
            aria-label={isHighlighted ? `Clear ${draft.name} as default country` : `Set ${draft.name} as default country`}
            title={isHighlighted ? "Default country (click to clear)" : "Set as default country"}
            className={isHighlighted ? "text-amber-500 hover:text-amber-600" : "text-muted-foreground hover:text-amber-500"}
          >
            <Star className="h-4 w-4" fill={isHighlighted ? "currentColor" : "none"} aria-hidden />
          </Button>
          <Button
            variant={selected ? "default" : "ghost"}
            size="icon"
            onClick={onSelect}
            aria-pressed={selected}
            aria-label={`Select ${draft.name} on the map`}
            title="Select for map picking"
          >
            <Crosshair className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label={`Delete ${draft.name}`}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function RowStatusCell({ status, error }: { status: RowStatus; error: string }) {
  if (status === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Saving...
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-destructive" role="alert" title={error}>
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="truncate">{error || "Invalid values"}</span>
      </span>
    );
  }
  if (status === "dirty") {
    return <span className="text-xs text-muted-foreground">Unsaved</span>;
  }
  if (status === "saved") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-teal-700 dark:text-teal-400">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Saved
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground/60">—</span>;
}
