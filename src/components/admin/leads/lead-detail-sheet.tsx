"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, StickyNote, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { adminFetch } from "@/lib/client-api";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { StatusBadge } from "@/components/admin/leads/status-badge";
import {
  LEAD_STATUSES,
  LEAD_TYPE_META,
  STATUS_LABELS,
  formatLeadDate,
  formatLeadDateTime,
  leadDisplayName,
  type AssigneeOption,
  type LeadDetailResponse,
  type LeadNoteRow,
  type LeadRow,
  type LeadStatus,
} from "@/components/admin/leads/shared";

/**
 * Right-side drawer with the full lead record: every submitted field, the
 * 6-step status pipeline (clickable chips), assignee select, internal notes
 * and a delete action. Status/assignee changes are optimistic — the row in
 * the parent table is updated through onUpdated and reverted on failure.
 */
export function LeadDetailSheet({
  lead,
  users,
  onUpdated,
  onDeleted,
  onClose,
}: {
  lead: LeadRow | null;
  users: AssigneeOption[];
  onUpdated: (row: LeadRow) => void;
  onDeleted: (id: string) => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [detail, setDetail] = useState<LeadRow | null>(null);
  const [notes, setNotes] = useState<LeadNoteRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const seq = useRef(0);

  const leadId = lead?.id ?? null;
  const type = lead?.type;

  // Load the full record (fields + notes) whenever a different lead opens.
  useEffect(() => {
    if (!leadId) {
      setDetail(null);
      setNotes([]);
      setNoteBody("");
      return;
    }
    const requestId = ++seq.current;
    setLoading(true);
    (async () => {
      try {
        const data = await adminFetch<LeadDetailResponse>(
          `/api/admin/leads/${leadId}${type ? `?type=${type}` : ""}`
        );
        if (requestId !== seq.current) return;
        setDetail(data.lead);
        setNotes(data.notes);
      } catch (err) {
        if (requestId !== seq.current) return;
        toast({
          variant: "destructive",
          title: "Could not load this lead",
          description: err instanceof Error ? err.message : undefined,
        });
        onClose();
      } finally {
        if (requestId === seq.current) setLoading(false);
      }
    })();
  }, [leadId, type, onClose, toast]);

  async function patchLead(patch: { status?: LeadStatus; assigneeId?: string | null }) {
    if (!detail) return;
    const before = detail;
    const optimistic: LeadRow = { ...detail, ...patch };
    if (patch.assigneeId !== undefined) {
      optimistic.assignee = patch.assigneeId
        ? { id: patch.assigneeId, name: users.find((u) => u.id === patch.assigneeId)?.name ?? "" }
        : null;
    }
    setDetail(optimistic);
    onUpdated(optimistic);
    setUpdating(true);
    try {
      const res = await adminFetch<{ ok: boolean; lead: LeadRow }>(`/api/admin/leads/${detail.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setDetail(res.lead);
      onUpdated(res.lead);
      if (patch.status) {
        toast({
          title: "Status updated",
          description: `${leadDisplayName(before)} is now ${STATUS_LABELS[patch.status]}.`,
        });
      } else {
        toast({
          title: "Assignee updated",
          description: patch.assigneeId
            ? `${leadDisplayName(before)} was assigned to ${res.lead.assignee?.name ?? "a teammate"}.`
            : `${leadDisplayName(before)} is now unassigned.`,
        });
      }
    } catch (err) {
      setDetail(before);
      onUpdated(before);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err instanceof Error ? err.message : "The change was reverted.",
      });
    } finally {
      setUpdating(false);
    }
  }

  async function addNote() {
    if (!detail || !noteBody.trim()) return;
    setSavingNote(true);
    try {
      const res = await adminFetch<{ ok: boolean; note: LeadNoteRow }>(`/api/admin/leads/${detail.id}`, {
        method: "POST",
        body: JSON.stringify({ body: noteBody.trim() }),
      });
      setNotes((ns) => [...ns, res.note]);
      setNoteBody("");
      toast({ title: "Note added" });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not add note",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSavingNote(false);
    }
  }

  async function deleteLead() {
    if (!detail) return;
    try {
      await adminFetch(`/api/admin/leads/${detail.id}`, { method: "DELETE" });
      toast({
        title: "Lead deleted",
        description: `${leadDisplayName(detail)} and their notes were removed.`,
      });
      setDeleteOpen(false);
      onDeleted(detail.id);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Could not delete this lead",
        description: err instanceof Error ? err.message : undefined,
      });
      setDeleteOpen(false);
    }
  }

  const meta = type ? LEAD_TYPE_META[type] : null;
  const shown = detail ?? lead; // optimistic row while the record loads
  const title = shown
    ? type === "demo"
      ? shown.organization || leadDisplayName(shown)
      : type === "contact"
        ? leadDisplayName(shown)
        : shown.email
    : "";
  const subtitle = shown
    ? `${type === "newsletter" ? LEAD_TYPE_META.newsletter.label : shown.email} · Created ${formatLeadDate(shown.createdAt)}`
    : "";

  const fields: { label: string; value: string | undefined }[] = [];
  if (shown && type) {
    if (type !== "newsletter") {
      fields.push(
        { label: "First Name", value: shown.firstName },
        { label: "Last Name", value: shown.lastName },
        { label: "Email", value: shown.email },
        { label: "Phone", value: shown.phone }
      );
    } else {
      fields.push({ label: "Email", value: shown.email });
    }
    if (type === "demo") {
      fields.push(
        { label: "Country", value: shown.country },
        { label: "Address", value: shown.address },
        { label: "Organization", value: shown.organization },
        { label: "Institution Size", value: shown.institutionSize },
        { label: "Hospital Type", value: shown.hospitalType }
      );
    }
    fields.push(
      { label: "Source", value: shown.source },
      { label: "Created", value: formatLeadDateTime(shown.createdAt) },
      { label: "Updated", value: formatLeadDateTime(shown.updatedAt) }
    );
  }

  return (
    <Sheet
      open={!!lead}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle className="truncate text-base">{title}</SheetTitle>
          <SheetDescription className="truncate">{subtitle}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading || !shown || !type || !meta ? (
            <div className="space-y-4 p-4">
              <Skeleton className="h-7 w-32" />
              <div className="flex flex-wrap gap-2">
                {LEAD_STATUSES.map((s) => (
                  <Skeleton key={s} className="h-7 w-24" />
                ))}
              </div>
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-6 p-4">
              {/* Status pipeline */}
              <section aria-label="Status pipeline">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Status
                  </h3>
                  {updating ? (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      Saving…
                    </span>
                  ) : (
                    <StatusBadge status={shown.status} />
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Set status">
                  {LEAD_STATUSES.map((s) => {
                    const current = shown.status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={updating || current}
                        onClick={() => void patchLead({ status: s })}
                        aria-pressed={current}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                          current
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-100"
                        }`}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Assignee */}
              {meta.hasAssignee ? (
                <section aria-label="Assignee">
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <UserRound className="size-3.5" aria-hidden />
                    Assignee
                  </h3>
                  <Select
                    value={shown.assigneeId ?? "unassigned"}
                    onValueChange={(v) => void patchLead({ assigneeId: v === "unassigned" ? null : v })}
                    disabled={updating}
                  >
                    <SelectTrigger className="w-full" aria-label="Assign this lead">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </section>
              ) : null}

              {/* Submitted fields */}
              <section aria-label="Lead details">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Submitted details
                </h3>
                <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.label} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{f.label}</dt>
                      <dd className="break-words text-sm text-foreground">
                        {f.value && f.value !== "" ? f.value : "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
                {type !== "newsletter" ? (
                  <div className="mt-3 min-w-0">
                    <span className="text-xs text-muted-foreground">Message</span>
                    <p className="mt-0.5 whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 text-sm text-foreground">
                      {shown.message && shown.message !== "" ? shown.message : "—"}
                    </p>
                  </div>
                ) : null}
              </section>

              {/* Notes */}
              <section aria-label="Internal notes">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <StickyNote className="size-3.5" aria-hidden />
                  Notes ({notes.length})
                </h3>
                <div className="space-y-2">
                  {notes.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
                      No notes yet. Add the first one below.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                      {notes.map((note) => (
                        <li key={note.id} className="rounded-lg border border-border bg-muted/40 p-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                            <span className="text-xs font-semibold text-foreground">
                              {note.authorEmail || "Unknown author"}
                            </span>
                            <time className="text-[11px] text-muted-foreground" dateTime={note.createdAt}>
                              {formatLeadDateTime(note.createdAt)}
                            </time>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                            {note.body}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="space-y-2">
                    <Textarea
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Add an internal note (visible to admins and sales only)…"
                      aria-label="New note"
                      rows={3}
                      maxLength={2000}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">{noteBody.length}/2000</span>
                      <Button
                        size="sm"
                        disabled={!noteBody.trim() || savingNote}
                        onClick={() => void addNote()}
                      >
                        {savingNote ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                        Add note
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>

        <SheetFooter className="border-t border-border">
          <Button
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
            disabled={loading || !shown}
          >
            <Trash2 className="size-4" aria-hidden />
            Delete lead
          </Button>
        </SheetFooter>
      </SheetContent>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this lead?"
        description={`${title || "This lead"} and all of their notes will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={deleteLead}
      />
    </Sheet>
  );
}
