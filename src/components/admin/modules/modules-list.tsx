"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  Copy,
  FileQuestion,
  GripVertical,
  Landmark,
  Pencil,
  Plus,
  Puzzle,
  Radiation,
  Search,
  ShieldCheck,
  Siren,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { CreateModuleDialog } from "@/components/admin/modules/create-module-dialog";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import {
  CATEGORY_LABELS,
  type ModuleAdminRow,
  type ModuleCategory,
} from "@/lib/modules";

type CategoryFilter = "ALL" | ModuleCategory;

/** Lucide glyph for an ADDITIONAL module's icon key (static components only). */
function AdditionalIconGlyph({ iconKey, className }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case "radiology":
      return <Radiation className={className} aria-hidden />;
    case "finance":
      return <Landmark className={className} aria-hidden />;
    case "hr":
      return <Users className={className} aria-hidden />;
    case "emergency":
      return <Siren className={className} aria-hidden />;
    case "telehealth":
      return <Video className={className} aria-hidden />;
    case "insurance":
      return <ShieldCheck className={className} aria-hidden />;
    default:
      return <Puzzle className={className} aria-hidden />;
  }
}

/**
 * Modules admin list: search + category filter, per-category drag-and-drop
 * reordering, inline publish toggles, duplicate/delete and a create dialog.
 */
export function ModulesList({
  modules,
  canWrite,
}: {
  modules: ModuleAdminRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(modules);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ModuleAdminRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const busyIdRef = useRef<string | null>(null);

  // Keep local state in sync when the server component re-renders.
  useEffect(() => {
    setItems(modules);
  }, [modules]);

  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      items.filter(
        (m) =>
          (categoryFilter === "ALL" || m.category === categoryFilter) &&
          (!q || m.title.toLowerCase().includes(q) || m.slug.toLowerCase().includes(q))
      ),
    [items, q, categoryFilter]
  );

  const showCore = categoryFilter === "ALL" || categoryFilter === "CORE";
  const showAdditional = categoryFilter === "ALL" || categoryFilter === "ADDITIONAL";
  const coreRows = filtered.filter((m) => m.category === "CORE");
  const additionalRows = filtered.filter((m) => m.category === "ADDITIONAL");

  // --- Mutations ----------------------------------------------------------

  async function persistReorder(category: ModuleCategory, orderedIds: string[], previous: ModuleAdminRow[]) {
    try {
      await adminFetch("/api/admin/modules/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: orderedIds }),
      });
    } catch (err) {
      setItems(previous);
      toast({
        title: "Could not save the new order",
        description: (err as Error).message,
        variant: "destructive",
      });
    }
  }

  /** Drag end handler operating on the FULL (unfiltered) category list so a
   *  filtered view still reorders correctly. */
  function handleDragEnd(category: ModuleCategory, event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const full = items.filter((m) => m.category === category);
    const oldIndex = full.findIndex((m) => m.id === active.id);
    const newIndex = full.findIndex((m) => m.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(full, oldIndex, newIndex);
    const previous = items;
    setItems((prev) => {
      const next = [...prev.filter((m) => m.category !== category), ...reordered];
      return next;
    });
    void persistReorder(category, reordered.map((m) => m.id), previous);
  }

  async function togglePublished(mod: ModuleAdminRow, next: boolean) {
    if (busyIdRef.current === mod.id) return;
    busyIdRef.current = mod.id;
    const previous = items;
    setItems((prev) => prev.map((m) => (m.id === mod.id ? { ...m, published: next } : m)));
    try {
      await adminFetch(`/api/admin/modules/${mod.id}`, {
        method: "PATCH",
        body: JSON.stringify({ published: next }),
      });
      toast({
        title: next ? "Module published" : "Module unpublished",
        description: mod.title,
      });
      router.refresh();
    } catch (err) {
      setItems(previous);
      toast({
        title: "Could not update the publish state",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      busyIdRef.current = null;
    }
  }

  async function duplicate(mod: ModuleAdminRow) {
    try {
      const data = await adminFetch<{ module: ModuleAdminRow }>(
        `/api/admin/modules/${mod.id}/duplicate`,
        { method: "POST" }
      );
      setItems((prev) => [...prev, data.module]);
      toast({ title: "Module duplicated", description: `${data.module.title} (unpublished copy)` });
      router.refresh();
    } catch (err) {
      toast({ title: "Could not duplicate the module", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/modules/${deleteTarget.id}`, { method: "DELETE" });
      const removed = deleteTarget;
      setItems((prev) => prev.filter((m) => m.id !== removed.id));
      toast({ title: "Module deleted", description: removed.title });
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast({ title: "Could not delete the module", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  // --- Render -------------------------------------------------------------

  const noResults = filtered.length === 0;

  return (
    <div className="min-w-0">
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or slug..."
              className="pl-9"
              aria-label="Search modules"
            />
          </div>
          <Tabs
            value={categoryFilter}
            onValueChange={(v) => setCategoryFilter(v as CategoryFilter)}
            aria-label="Filter by category"
          >
            <TabsList className="grid w-full grid-cols-3 sm:w-auto">
              <TabsTrigger value="ALL">All</TabsTrigger>
              <TabsTrigger value="CORE">Core</TabsTrigger>
              <TabsTrigger value="ADDITIONAL">Additional</TabsTrigger>
            </TabsList>
          </Tabs>
          {canWrite ? (
            <Button type="button" onClick={() => setCreateOpen(true)} className="sm:ml-1">
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              New module
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
          {noResults
            ? "No modules match the current filters"
            : `${filtered.length} of ${items.length} modules · ${
                filtered.filter((m) => m.published).length
              } published · drag rows to reorder within a category`}
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Puzzle className="h-7 w-7" aria-hidden />}
          title="No modules yet"
          description="Create the first core or additional module for the Danphe Health platform."
          action={
            canWrite ? (
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" aria-hidden />
                New module
              </Button>
            ) : undefined
          }
        />
      ) : noResults ? (
        <EmptyState
          icon={<FileQuestion className="h-7 w-7" aria-hidden />}
          title="No matches"
          description="Try a different search term or category filter."
        />
      ) : (
        <div className="space-y-6">
          {showCore && coreRows.length > 0 ? (
            <ModuleGroup
              label="Core modules"
              hint="Solution pages served at /solution/{slug}"
              category="CORE"
              visibleIds={coreRows.map((m) => m.id)}
              items={items}
              canWrite={canWrite}
              onDragEnd={handleDragEnd}
              onTogglePublished={togglePublished}
              onDuplicate={duplicate}
              onDelete={setDeleteTarget}
            />
          ) : null}
          {showAdditional && additionalRows.length > 0 ? (
            <ModuleGroup
              label="Additional modules"
              hint="Platform capabilities listed on /solutions"
              category="ADDITIONAL"
              visibleIds={additionalRows.map((m) => m.id)}
              items={items}
              canWrite={canWrite}
              onDragEnd={handleDragEnd}
              onTogglePublished={togglePublished}
              onDuplicate={duplicate}
              onDelete={setDeleteTarget}
            />
          ) : null}
        </div>
      )}

      <CreateModuleDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title ?? ""}"?`}
        description="This permanently removes the module and its module-scoped FAQs. The action cannot be undone."
        confirmLabel="Delete module"
        loading={deleting}
        onConfirm={handleDelete}
      >
        {deleteTarget ? (
          <div className="rounded-md bg-muted/60 px-3 py-2 text-sm">
            <p>
              <span className="text-muted-foreground">Slug:</span>{" "}
              <span className="font-mono">{deleteTarget.slug}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Attached FAQs:</span> {deleteTarget.faqCount}
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Category group (table + drag-and-drop)
// ---------------------------------------------------------------------------

function ModuleGroup({
  label,
  hint,
  category,
  visibleIds,
  items,
  canWrite,
  onDragEnd,
  onTogglePublished,
  onDuplicate,
  onDelete,
}: {
  label: string;
  hint: string;
  category: ModuleCategory;
  visibleIds: string[];
  items: ModuleAdminRow[];
  canWrite: boolean;
  onDragEnd: (category: ModuleCategory, event: DragEndEvent) => void;
  onTogglePublished: (mod: ModuleAdminRow, next: boolean) => void;
  onDuplicate: (mod: ModuleAdminRow) => void;
  onDelete: (mod: ModuleAdminRow) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const visible = items.filter((m) => visibleIds.includes(m.id));

  return (
    <section aria-label={label}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1 px-1">
        <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-foreground">
          {label}
          <span className="ml-2 text-xs font-normal normal-case text-muted-foreground">
            ({visible.length})
          </span>
        </h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <DndContext
        id={`modules-list-${category.toLowerCase()}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(event) => onDragEnd(category, event)}
      >
        <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
            <table className="w-full min-w-[840px] border-collapse text-sm">
              <caption className="sr-only">{label} - drag rows to reorder</caption>
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="w-10 px-2 py-2.5">
                    <span className="sr-only">Reorder</span>
                  </th>
                  <th scope="col" className="w-14 px-2 py-2.5">
                    Icon
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Title
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Slug
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    Features
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    <span title="Search engine optimization">SEO</span>
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center">
                    Published
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <SortableModuleRow
                    key={m.id}
                    module={m}
                    canWrite={canWrite}
                    onTogglePublished={onTogglePublished}
                    onDuplicate={onDuplicate}
                    onDelete={onDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sortable table row
// ---------------------------------------------------------------------------

function SortableModuleRow({
  module: mod,
  canWrite,
  onTogglePublished,
  onDuplicate,
  onDelete,
}: {
  module: ModuleAdminRow;
  canWrite: boolean;
  onTogglePublished: (mod: ModuleAdminRow, next: boolean) => void;
  onDuplicate: (mod: ModuleAdminRow) => void;
  onDelete: (mod: ModuleAdminRow) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: mod.id });

  // Constrain the drag preview to the vertical axis (rows stay aligned).
  const style: CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition,
    ...(isDragging ? { position: "relative", zIndex: 30 } : {}),
  };

  const isAdditional = mod.category === "ADDITIONAL";

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`border-b border-border last:border-b-0 hover:bg-accent/40 ${
        isDragging ? "bg-accent shadow-lg ring-1 ring-ring/40" : ""
      }`}
    >
      <td className="px-2 py-2.5 align-middle">
        {canWrite ? (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${mod.title}`}
            className="inline-flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <span className="inline-flex h-8 w-8 items-center justify-center text-muted-foreground/40">
            <GripVertical className="h-4 w-4" aria-hidden />
          </span>
        )}
      </td>
      <td className="px-2 py-2.5 align-middle">
        {isAdditional ? (
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"
            title={mod.iconPath || "No icon key"}
          >
            <AdditionalIconGlyph iconKey={mod.iconPath} className="h-5 w-5" />
          </span>
        ) : mod.iconPath ? (
          <img
            src={mod.iconPath}
            alt=""
            width={36}
            height={36}
            loading="lazy"
            className="h-9 w-9 object-contain"
          />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Puzzle className="h-4 w-4" aria-hidden />
          </span>
        )}
      </td>
      <td className="max-w-[240px] px-3 py-2.5 align-middle">
        <Link
          href={`/admin/content/modules/${mod.id}`}
          className="font-medium text-foreground underline-offset-2 hover:underline"
        >
          <span className="block truncate">{mod.title}</span>
        </Link>
        <span className="block truncate text-xs text-muted-foreground">{mod.tagline}</span>
      </td>
      <td className="px-3 py-2.5 align-middle">
        <span className="font-mono text-xs text-muted-foreground">{mod.slug}</span>
      </td>
      <td className="px-3 py-2.5 align-middle">
        <Badge variant={mod.category === "CORE" ? "secondary" : "outline"}>
          {CATEGORY_LABELS[mod.category]}
        </Badge>
      </td>
      <td className="px-3 py-2.5 text-center align-middle">
        <span className="text-sm text-foreground">{mod.features.length}</span>
        {mod.keyFeatures.length > 0 ? (
          <span className="ml-1 text-xs text-muted-foreground">({mod.keyFeatures.length} key)</span>
        ) : null}
        {mod.faqCount > 0 ? (
          <span className="block text-[11px] text-muted-foreground">{mod.faqCount} FAQs</span>
        ) : null}
      </td>
      <td className="px-3 py-2.5 text-center align-middle">
        <span
          role="img"
          aria-label={mod.seoTitle ? "SEO title set" : "No SEO title"}
          title={mod.seoTitle ? `SEO title: ${mod.seoTitle}` : "No SEO title"}
          className={`inline-block h-2.5 w-2.5 rounded-full ${
            mod.seoTitle ? "bg-primary" : "bg-muted-foreground/25"
          }`}
        />
      </td>
      <td className="px-3 py-2.5 text-center align-middle">
        <div className="flex items-center justify-center gap-2">
          <Switch
            checked={mod.published}
            onCheckedChange={(v) => onTogglePublished(mod, v)}
            disabled={!canWrite}
            aria-label={`${mod.published ? "Unpublish" : "Publish"} ${mod.title}`}
          />
          <span className="text-xs text-muted-foreground">
            {mod.published ? "Live" : "Draft"}
          </span>
        </div>
      </td>
      <td className="px-3 py-2.5 align-middle">
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`/admin/content/modules/${mod.id}`}
              aria-label={`Edit ${mod.title}`}
              title="Edit"
            >
              <Pencil className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
          {canWrite ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDuplicate(mod)}
                aria-label={`Duplicate ${mod.title}`}
                title="Duplicate"
              >
                <Copy className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(mod)}
                aria-label={`Delete ${mod.title}`}
                title="Delete"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </>
          ) : null}
        </div>
      </td>
    </tr>
  );
}
