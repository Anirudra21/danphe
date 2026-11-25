"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { adminFetch, qs } from "@/lib/client-api";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Eye, History, Loader2, Search } from "lucide-react";

export interface AuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: string | null;
  after: string | null;
  ip: string;
  createdAt: string;
}

const ACTION_BADGES: Record<string, string> = {
  CREATE: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  UPDATE: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  DELETE: "bg-destructive/10 text-destructive border-destructive/30",
  LOGIN: "bg-primary/10 text-primary border-primary/30",
  LOGIN_FAILED: "bg-destructive/10 text-destructive border-destructive/30",
  EXPORT: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30",
  PASSWORD_RESET: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30",
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function prettyJson(value: string | null): string {
  if (!value) return "-";
  try {
    const parsed = JSON.parse(value);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return value;
  }
}

/**
 * Read-only audit trail viewer with filters, pagination and a before/after
 * diff dialog for every entry.
 */
export function AuditLogViewer({
  initialEntries,
  initialTotal,
  actions,
  entities,
}: {
  initialEntries: AuditEntry[];
  initialTotal: number;
  actions: string[];
  entities: string[];
}) {
  const { toast } = useToast();
  const [entries, setEntries] = useState<AuditEntry[]>(initialEntries);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState("all");
  const [entity, setEntity] = useState("all");
  const [actor, setActor] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<AuditEntry | null>(null);

  const pageSize = 25;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const load = useCallback(
    async (opts: { page: number }) => {
      setLoading(true);
      try {
        const data = await adminFetch<{ entries: AuditEntry[]; total: number }>(
          `/api/admin/audit${qs({
            page: opts.page,
            pageSize,
            action: action === "all" ? undefined : action,
            entity: entity === "all" ? undefined : entity,
            actor: actor || undefined,
            from: from || undefined,
            to: to || undefined,
            search: search || undefined,
          })}`
        );
        setEntries(data.entries);
        setTotal(data.total);
        setPage(opts.page);
      } catch (err) {
        toast({ title: "Could not load the audit log", description: (err as Error).message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    },
    [action, entity, actor, from, to, search, toast]
  );

  // Reload (resetting to page 1) whenever a filter changes
  useEffect(() => {
    const t = setTimeout(() => void load({ page: 1 }), 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1.5">
            <Label htmlFor="audit-action" className="text-xs">Action</Label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger id="audit-action" aria-label="Filter by action">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                {actions.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-entity" className="text-xs">Entity</Label>
            <Select value={entity} onValueChange={setEntity}>
              <SelectTrigger id="audit-entity" aria-label="Filter by entity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All entities</SelectItem>
                {entities.map((e) => (
                  <SelectItem key={e} value={e}>{e}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-actor" className="text-xs">Actor (email)</Label>
            <Input id="audit-actor" value={actor} onChange={(e) => setActor(e.target.value)} placeholder="admin@..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-from" className="text-xs">From</Label>
            <Input id="audit-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-to" className="text-xs">To</Label>
            <Input id="audit-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="audit-search" className="text-xs">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="audit-search" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" placeholder="Any field..." />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<History className="h-7 w-7" aria-hidden />}
                title="No matching entries"
                description="Adjust the filters or widen the date range."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <caption className="sr-only">Audit log entries</caption>
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="px-4 py-3 font-medium">When</th>
                    <th scope="col" className="px-4 py-3 font-medium">Actor</th>
                    <th scope="col" className="px-4 py-3 font-medium">Action</th>
                    <th scope="col" className="px-4 py-3 font-medium">Entity</th>
                    <th scope="col" className="px-4 py-3 font-medium">IP</th>
                    <th scope="col" className="px-4 py-3 font-medium sr-only">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr
                      key={e.id}
                      className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-muted/30"
                      onClick={() => setDetail(e)}
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                        {formatDateTime(e.createdAt)}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3">{e.actorEmail || "system"}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={ACTION_BADGES[e.action] ?? ""}>
                          {e.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium">{e.entity}</span>
                        {e.entityId ? (
                          <span className="ml-1.5 text-xs text-muted-foreground" title={e.entityId}>
                            {e.entityId.length > 10 ? `${e.entityId.slice(0, 8)}...` : e.entityId}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{e.ip || "-"}</td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`View details for ${e.action} ${e.entity}`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setDetail(e);
                          }}
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {total} entr{total === 1 ? "y" : "ies"} - page {page} of {pages}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void load({ page: Math.max(1, page - 1) })} disabled={page <= 1 || loading}>
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden /> Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => void load({ page: Math.min(pages, page + 1) })} disabled={page >= pages || loading}>
            Next <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Detail dialog with before/after */}
      <Dialog open={detail !== null} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge variant="outline" className={ACTION_BADGES[detail.action] ?? ""}>{detail.action}</Badge>
                  <span>{detail.entity}</span>
                </DialogTitle>
                <DialogDescription>
                  {formatDateTime(detail.createdAt)} by {detail.actorEmail || "system"}
                  {detail.ip ? ` from ${detail.ip}` : ""}
                </DialogDescription>
              </DialogHeader>
              {detail.entityId ? (
                <p className="break-all rounded-lg bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
                  id: {detail.entityId}
                </p>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Before</p>
                  <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                    {prettyJson(detail.before)}
                  </pre>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">After</p>
                  <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                    {prettyJson(detail.after)}
                  </pre>
                </div>
              </div>
            </>
          ) : null}
          {loading ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Loading...
            </p>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
