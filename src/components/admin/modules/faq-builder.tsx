"use client";

import { useState, type CSSProperties } from "react";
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
import { HelpCircle, Pencil, Plus, Trash2 } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { faqPairSchema } from "@/lib/modules";

export interface FaqPair {
  question: string;
  answer: string;
}

interface FaqDraft {
  question: string;
  answer: string;
}

/**
 * Module-scoped FAQ builder: add/edit dialogs, delete confirmation and
 * drag-and-drop reordering. The parent owns the faqs array; it is submitted
 * with the module (replace-all semantics on the API side).
 */
export function FaqBuilder({
  faqs,
  onChange,
  error,
  canWrite,
}: {
  faqs: FaqPair[];
  onChange: (faqs: FaqPair[]) => void;
  error?: string;
  canWrite: boolean;
}) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<FaqDraft>({ question: "", answer: "" });
  const [dialogErrors, setDialogErrors] = useState<{ question?: string; answer?: string }>({});
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function openAdd() {
    setEditingIndex(null);
    setDraft({ question: "", answer: "" });
    setDialogErrors({});
    setDialogOpen(true);
  }

  function openEdit(index: number) {
    setEditingIndex(index);
    setDraft({ question: faqs[index]?.question ?? "", answer: faqs[index]?.answer ?? "" });
    setDialogErrors({});
    setDialogOpen(true);
  }

  function submitDialog(event: React.FormEvent) {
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
    const value = { question: parsed.data.question, answer: parsed.data.answer };
    if (editingIndex === null) {
      onChange([...faqs, value]);
      toast({ title: "FAQ added" });
    } else {
      const next = [...faqs];
      next[editingIndex] = value;
      onChange(next);
      toast({ title: "FAQ updated" });
    }
    setDialogOpen(false);
  }

  function confirmDelete() {
    if (deleteIndex === null) return;
    const next = faqs.filter((_, i) => i !== deleteIndex);
    onChange(next);
    toast({ title: "FAQ removed" });
    setDeleteIndex(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = Number(String(active.id).split("-")[1]);
    const newIndex = Number(String(over.id).split("-")[1]);
    if (Number.isNaN(oldIndex) || Number.isNaN(newIndex)) return;
    onChange(arrayMove(faqs, oldIndex, newIndex));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" role="status">
          {faqs.length} module-specific {faqs.length === 1 ? "FAQ" : "FAQs"} — saved together with
          the module.
        </p>
        {canWrite ? (
          <Button type="button" variant="outline" size="sm" onClick={openAdd}>
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Add FAQ
          </Button>
        ) : null}
      </div>

      {faqs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
          <HelpCircle className="mx-auto mb-2 h-6 w-6 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium text-foreground">No module FAQs yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            These questions appear on the module&apos;s solution page. Global FAQs are managed
            separately.
          </p>
        </div>
      ) : (
        <DndContext
          id="module-faq-builder"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={faqs.map((_, i) => `faq-${i}`)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-2">
              {faqs.map((f, index) => (
                <SortableFaqRow
                  key={`faq-${index}`}
                  id={`faq-${index}`}
                  index={index}
                  faq={f}
                  canWrite={canWrite}
                  onEdit={openEdit}
                  onDelete={setDeleteIndex}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {/* Add / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingIndex === null ? "Add FAQ" : "Edit FAQ"}</DialogTitle>
            <DialogDescription>
              Shown on this module&apos;s solution page in the order listed.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={submitDialog} className="space-y-4" aria-label="FAQ details">
            <div className="space-y-1.5">
              <Label htmlFor="faq-dialog-question">Question</Label>
              <Textarea
                id="faq-dialog-question"
                rows={2}
                maxLength={300}
                placeholder="e.g. Does this module support insurance billing?"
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
              <Label htmlFor="faq-dialog-answer">Answer</Label>
              <Textarea
                id="faq-dialog-answer"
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
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingIndex === null ? "Add FAQ" : "Save FAQ"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation (portaled outside the module form) */}
      <ConfirmDialog
        open={deleteIndex !== null}
        onOpenChange={(v) => !v && setDeleteIndex(null)}
        title="Remove this FAQ?"
        description={
          deleteIndex !== null && faqs[deleteIndex]
            ? `"${faqs[deleteIndex].question}" will be removed when the module is saved.`
            : "This FAQ will be removed when the module is saved."
        }
        confirmLabel="Remove FAQ"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function SortableFaqRow({
  id,
  index,
  faq,
  canWrite,
  onEdit,
  onDelete,
}: {
  id: string;
  index: number;
  faq: FaqPair;
  canWrite: boolean;
  onEdit: (index: number) => void;
  onDelete: (index: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: CSSProperties = {
    transform: transform ? `translate3d(0, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-start gap-2 rounded-lg border border-border bg-background p-3 ${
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
          className="mt-0.5 inline-flex h-7 w-7 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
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
        <span className="mt-0.5 inline-flex h-7 w-7 items-center justify-center text-muted-foreground/40">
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
        <p className="truncate text-sm font-medium text-foreground">{faq.question}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{faq.answer}</p>
      </div>
      {canWrite ? (
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onEdit(index)}
            aria-label={`Edit FAQ ${index + 1}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onDelete(index)}
            aria-label={`Remove FAQ ${index + 1}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      ) : null}
    </li>
  );
}
