"use client";

import { useEffect, useState, type CSSProperties } from "react";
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
import { HelpCircle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { adminFetch } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { faqPairSchema, type FaqAdminRow } from "@/lib/modules";

/**
 * Global FAQ manager (home + /faqs page): add/edit dialog, delete
 * confirmation and drag-and-drop reordering, all persisted immediately via
 * the admin FAQ APIs.
 */
export function FaqsManager({ faqs, canWrite }: { faqs: FaqAdminRow[]; canWrite: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(faqs);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ question: "", answer: "" });
  const [dialogErrors, setDialogErrors] = useState<{ question?: string; answer?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FaqAdminRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Keep local state in sync when the server component re-renders.
  useEffect(() => {
    setItems(faqs);
  }, [faqs]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function openAdd() {
    setEditingId(null);
    setDraft({ question: "", answer: "" });
    setDialogErrors({});
    setDialogOpen(true);
  }

  function openEdit(faq: FaqAdminRow) {
    setEditingId(faq.id);
    setDraft({ question: faq.question, answer: faq.answer });
    setDialogErrors({});
    setDialogOpen(true);
  }

  async function submitDialog(event: React.FormEvent) {
    event.preventDefault();
    const parsed = faqPairSchema.safeParse({
      question: draft.question.trim(),
      answer: draft.answer.trim(),
    });
    if (!parsed.success) {
      const next: { question?: string; answer?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key === "question" || key === "answer") next[key] = issue.message;
      }
      setDialogErrors(next);
      return;
    }
    setSubmitting(true);
    try {
      if (editingId === null) {
        const data = await adminFetch<{ faq: FaqAdminRow }>("/api/admin/faqs", {
          method: "POST",
          body: JSON.stringify({ ...parsed.data, scope: "GLOBAL" }),
        });
        setItems((prev) => [...prev, data.faq]);
        toast({ title: "FAQ added" });
      } else {
        const data = await adminFetch<{ faq: FaqAdminRow }>(`/api/admin/faqs/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(parsed.data),
        });
        setItems((prev) => prev.map((f) => (f.id === data.faq.id ? data.faq : f)));
        toast({ title: "FAQ updated" });
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast({
        title: editingId === null ? "Could not add the FAQ" : "Could not update the FAQ",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/admin/faqs/${deleteTarget.id}`, { method: "DELETE" });
      const removed = deleteTarget;
      setItems((prev) => prev.filter((f) => f.id !== removed.id));
      toast({ title: "FAQ deleted" });
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      toast({
        title: "Could not delete the FAQ",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((f) => f.id === active.id);
    const newIndex = items.findIndex((f) => f.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(items, oldIndex, newIndex);
    const previous = items;
    setItems(reordered);
    void (async () => {
      try {
        await adminFetch("/api/admin/faqs/reorder", {
          method: "PATCH",
          body: JSON.stringify({ ids: reordered.map((f) => f.id) }),
        });
      } catch (err) {
        setItems(previous);
        toast({
          title: "Could not save the new order",
          description: (err as Error).message,
          variant: "destructive",
        });
      }
    })();
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {items.length} global {items.length === 1 ? "FAQ" : "FAQs"} — shown on the homepage and
          /faqs. Module-specific FAQs live in each module&apos;s editor.
        </p>
        {canWrite ? (
          <Button type="button" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add FAQ
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-7 w-7" aria-hidden />}
          title="No global FAQs yet"
          description="Add the first question visitors see on the homepage and the FAQs page."
          action={
            canWrite ? (
              <Button type="button" onClick={openAdd}>
                <Plus className="mr-2 h-4 w-4" aria-hidden />
                Add FAQ
              </Button>
            ) : undefined
          }
        />
      ) : (
        <DndContext
          id="global-faqs"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={items.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {items.map((faq, index) => (
                <SortableFaqRow
                  key={faq.id}
                  faq={faq}
                  index={index}
                  canWrite={canWrite}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => !submitting && setDialogOpen(v)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId === null ? "Add global FAQ" : "Edit global FAQ"}</DialogTitle>
            <DialogDescription>Shown in the order listed on the homepage and /faqs.</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={submitDialog} className="space-y-4" aria-label="FAQ details">
            <div className="space-y-1.5">
              <Label htmlFor="global-faq-question">Question</Label>
              <Textarea
                id="global-faq-question"
                rows={2}
                maxLength={300}
                placeholder="e.g. Is DANPHE Health available on-premise?"
                value={draft.question}
                onChange={(e) => setDraft((d) => ({ ...d, question: e.target.value }))}
                aria-invalid={!!dialogErrors.question}
              />
              <div className="flex items-center justify-between">
                {dialogErrors.question ? (
                  <p className="text-xs text-destructive" role="alert">
                    {dialogErrors.question}
                  </p>
                ) : (
                  <span />
                )}
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {draft.question.length}/300
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="global-faq-answer">Answer</Label>
              <Textarea
                id="global-faq-answer"
                rows={6}
                maxLength={3000}
                placeholder="Plain-text answer shown under the question."
                value={draft.answer}
                onChange={(e) => setDraft((d) => ({ ...d, answer: e.target.value }))}
                aria-invalid={!!dialogErrors.answer}
              />
              <div className="flex items-center justify-between">
                {dialogErrors.answer ? (
                  <p className="text-xs text-destructive" role="alert">
                    {dialogErrors.answer}
                  </p>
                ) : (
                  <span />
                )}
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {draft.answer.length}/3000
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : null}
                {editingId === null ? "Add FAQ" : "Save FAQ"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete this FAQ?"
        description={
          deleteTarget
            ? `"${truncate(deleteTarget.question, 90)}" will be removed from the homepage and the FAQs page.`
            : undefined
        }
        confirmLabel="Delete FAQ"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function SortableFaqRow({
  faq,
  index,
  canWrite,
  onEdit,
  onDelete,
}: {
  faq: FaqAdminRow;
  index: number;
  canWrite: boolean;
  onEdit: (faq: FaqAdminRow) => void;
  onDelete: (faq: FaqAdminRow) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: faq.id });

  const style: CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-start gap-2 rounded-xl border border-border bg-card p-3 shadow-sm ${
        isDragging ? "z-10 shadow-lg ring-1 ring-ring/40" : ""
      }`}
    >
      {canWrite ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder FAQ ${index + 1}`}
          className="mt-0.5 inline-flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
            <circle cx="5" cy="3" r="1.3" />
            <circle cx="11" cy="3" r="1.3" />
            <circle cx="5" cy="8" r="1.3" />
            <circle cx="11" cy="8" r="1.3" />
            <circle cx="5" cy="13" r="1.3" />
            <circle cx="11" cy="13" r="1.3" />
          </svg>
        </button>
      ) : (
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center text-muted-foreground/40">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
            <circle cx="5" cy="3" r="1.3" />
            <circle cx="11" cy="3" r="1.3" />
            <circle cx="5" cy="8" r="1.3" />
            <circle cx="11" cy="8" r="1.3" />
            <circle cx="5" cy="13" r="1.3" />
            <circle cx="11" cy="13" r="1.3" />
          </svg>
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{faq.question}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {truncate(faq.answer.replace(/\s+/g, " "), 100)}
        </p>
      </div>
      {canWrite ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onEdit(faq)}
            aria-label={`Edit FAQ ${index + 1}`}
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDelete(faq)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete FAQ ${index + 1}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      ) : null}
    </li>
  );
}
