"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { adminFetch, qs } from "@/lib/client-api";
import { COUNTRIES, HOSPITAL_TYPES, INSTITUTION_SIZES } from "@/data/form-options";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyState } from "@/components/admin/empty-state";
import { LeadDetailSheet } from "@/components/admin/leads/lead-detail-sheet";
import { StatusBadge } from "@/components/admin/leads/status-badge";
import {
  LEAD_STATUSES,
  LEAD_TYPE_META,
  STATUS_LABELS,
  formatLeadDate,
  leadDisplayName,
  type AssigneeOption,
  type LeadRow,
  type LeadType,
  type LeadsListResponse,
} from "@/components/admin/leads/shared";

const PAGE_SIZES = [10, 25, 50] as const;

interface ColumnDef {
  key: string;
  label: string;
  /** API sort field (whitelist: createdAt, updatedAt, organization, email, status, name). */
  sortable?: string;
  className?: string;
}

function columnsFor(type: LeadType): ColumnDef[] {
  if (type === "demo") {
    return [
      { key: "organization", label: "Organization", sortable: "organization" },
      { key: "email", label: "Email", sortable: "email" },
      { key: "phone", label: "Phone" },
      { key: "country", label: "Country" },
      { key: "hospitalType", label: "Hospital Type" },
      { key: "institutionSize", label: "Institution Size" },
      { key: "status", label: "Status", sortable: "status" },
      { key: "assignee", label: "Assignee" },
      { key: "createdAt", label: "Created", sortable: "createdAt" },
    ];
  }
  if (type === "contact") {
    return [
      { key: "name", label: "Name", sortable: "name" },
      { key: "email", label: "Email", sortable: "email" },
      { key: "phone", label: "Phone" },
      { key: "message", label: "Message", className: "max-w-[240px]" },
      { key: "status", label: "Status", sortable: "status" },
      { key: "assignee", label: "Assignee" },
      { key: "createdAt", label: "Created", sortable: "createdAt" },
    ];
  }
  return [
    { key: "email", label: "Email", sortable: "email" },
    { key: "status", label: "Status", sortable: "status" },
    { key: "source", label: "Source" },
    { key: "createdAt", label: "Created", sortable: "createdAt" },
  ];
}

function minWidthFor(type: LeadType): string {
  if (type === "demo") return "min-w-[1000px]";
  if (type === "contact") return "min-w-[900px]";
  return "min-w-[620px]";
}

/** Sortable column header: real <button> inside th, with aria-sort. */
function SortHeader({
  label,
  field,
  sort,
  order,
  onSort,
  className,
}: {
  label: string;
  field: string;
  sort: string;
  order: "asc" | "desc";
  onSort: (field: string) => void;
  className?: string;
}) {
  const active = sort === field;
  const state = active ? (order === "asc" ? "ascending" : "descending") : "none";
  return (
    <TableHead scope="col" aria-sort={state} className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xs text-left uppercase tracking-wide transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={`Sort by ${label}${active ? (order === "asc" ? ", ascending" : ", descending") : ""}`}
      >
        {label}
        {active ? (
          order === "asc" ? (
            <ArrowUp className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <ArrowDown className="size-3.5 shrink-0" aria-hidden />
          )
        ) : (
          <ArrowUpDown className="size-3.5 shrink-0 opacity-40" aria-hidden />
        )}
      </button>
    </TableHead>
  );
}

function SkeletonRows({ cols, rows = 6 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={`skeleton-${i}`} aria-hidden>
          {Array.from({ length: cols }).map((__, j) => (
            <TableCell key={j} className="px-4 py-3.5">
              <Skeleton className="h-4 w-full max-w-[150px]" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function LeadsTable({
  type,
  users,
  onTotal,
}: {
  type: LeadType;
  users: AssigneeOption[];
  onTotal: (type: LeadType, total: number) => void;
}) {
  const { toast } = useToast();
  const meta = LEAD_TYPE_META[type];
  const columns = useMemo(() => columnsFor(type), [type]);

  // ---- list state (server-driven) ----
  const [rows, setRows] = useState<LeadRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [loading, setLoading] = useState(true);

  // ---- search (debounced 400ms) ----
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // ---- filters ----
  const [status, setStatus] = useState("all");
  const [country, setCountry] = useState("all");
  const [hospitalType, setHospitalType] = useState("all");
  const [institutionSize, setInstitutionSize] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // ---- sorting ----
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  // ---- selection / bulk ----
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  // ---- detail drawer ----
  const [detail, setDetail] = useState<LeadRow | null>(null);

  const visibleIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const allSelected = rows.length > 0 && visibleIds.every((id) => selected.has(id));
  const someSelected = !allSelected && visibleIds.some((id) => selected.has(id));

  const hasFilters =
    search !== "" ||
    status !== "all" ||
    (type === "demo" && (country !== "all" || hospitalType !== "all" || institutionSize !== "all")) ||
    (type !== "newsletter" && assignee !== "all") ||
    from !== "" ||
    to !== "";

  // Reset to the first page (and drop the selection) whenever filters change.
  const filterKey = [
    search,
    status,
    country,
    hospitalType,
    institutionSize,
    assignee,
    from,
    to,
    sort,
    order,
    pageSize,
  ].join("|");
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [filterKey]);

  // Drop stale selected ids when the visible rows change (page/filter/delete).
  useEffect(() => {
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => visibleIds.includes(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [visibleIds]);

  // ---- data fetching ----
  const seq = useRef(0);
  const fetchLeads = useCallback(async () => {
    const requestId = ++seq.current;
    setLoading(true);
    try {
      const query = qs({
        type,
        page,
        pageSize,
        search,
        status: status !== "all" ? status : undefined,
        country: type === "demo" && country !== "all" ? country : undefined,
        hospitalType: type === "demo" && hospitalType !== "all" ? hospitalType : undefined,
        institutionSize: type === "demo" && institutionSize !== "all" ? institutionSize : undefined,
        assignee: type !== "newsletter" && assignee !== "all" ? assignee : undefined,
        from: from || undefined,
        to: to || undefined,
        sort,
        order,
      });
      const data = await adminFetch<LeadsListResponse>(`/api/admin/leads${query}`);
      if (requestId !== seq.current) return; // stale response
      // If the last page emptied out (deletions, filters), step back one page.
      if (data.leads.length === 0 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
        return;
      }
      setRows(data.leads);
      setTotal(data.total);
      onTotal(type, data.total);
    } catch (err) {
      if (requestId !== seq.current) return;
      toast({
        variant: "destructive",
        title: "Could not load leads",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      if (requestId === seq.current) setLoading(false);
    }
  }, [
    type,
    page,
    pageSize,
    search,
    status,
    country,
    hospitalType,
    institutionSize,
    assignee,
    from,
    to,
    sort,
    order,
    onTotal,
    toast,
  ]);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  // ---- interactions ----
  function toggleSort(field: string) {
    if (sort === field) {
      setOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSort(field);
      setOrder("asc");
    }
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearFilters() {
    setSearchInput("");
    setStatus("all");
    setCountry("all");
    setHospitalType("all");
    setInstitutionSize("all");
    setAssignee("all");
    setFrom("");
    setTo("");
  }

  function notifyError(title: string, err: unknown) {
    toast({
      variant: "destructive",
      title,
      description: err instanceof Error ? err.message : "Please try again.",
    });
  }

  // Bulk: optimistic status change, revert + destructive toast on failure.
  async function applyBulkStatus() {
    if (!bulkStatus || selected.size === 0) return;
    const ids = [...selected];
    const prevRows = rows;
    const nextStatus = bulkStatus;
    setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, status: nextStatus as LeadRow["status"] } : r)));
    setBulkBusy(true);
    try {
      const res = await adminFetch<{ ok: boolean; affected: number }>("/api/admin/leads", {
        method: "PATCH",
        body: JSON.stringify({ type, ids, status: nextStatus }),
      });
      toast({
        title: "Status updated",
        description: `${res.affected} ${res.affected === 1 ? "lead" : "leads"} set to ${STATUS_LABELS[nextStatus as LeadRow["status"]]}.`,
      });
      setBulkStatus("");
    } catch (err) {
      setRows(prevRows);
      notifyError("Bulk status update failed", err);
    } finally {
      setBulkBusy(false);
    }
  }

  // Bulk: optimistic assignee change (null = unassign).
  async function applyBulkAssign() {
    if (!bulkAssignee || selected.size === 0) return;
    const ids = [...selected];
    const prevRows = rows;
    const assigneeId = bulkAssignee === "unassigned" ? null : bulkAssignee;
    const assigneeName = assigneeId ? users.find((u) => u.id === assigneeId)?.name ?? null : null;
    setRows((rs) =>
      rs.map((r) =>
        ids.includes(r.id)
          ? { ...r, assigneeId: assigneeId ?? null, assignee: assigneeId ? { id: assigneeId, name: assigneeName ?? "" } : null }
          : r
      )
    );
    setBulkBusy(true);
    try {
      const res = await adminFetch<{ ok: boolean; affected: number }>("/api/admin/leads", {
        method: "PATCH",
        body: JSON.stringify({ type, ids, assigneeId }),
      });
      toast({
        title: assigneeId ? "Leads assigned" : "Leads unassigned",
        description: `${res.affected} ${res.affected === 1 ? "lead" : "leads"} updated.`,
      });
      setBulkAssignee("");
    } catch (err) {
      setRows(prevRows);
      notifyError("Bulk assignment failed", err);
    } finally {
      setBulkBusy(false);
    }
  }

  // Bulk delete: optimistic removal, server sync, revert on failure.
  async function applyBulkDelete() {
    if (selected.size === 0) return;
    const ids = [...selected];
    const prevRows = rows;
    const prevTotal = total;
    setRows((rs) => rs.filter((r) => !ids.includes(r.id)));
    setTotal((t) => Math.max(0, t - ids.length));
    setBulkBusy(true);
    try {
      const res = await adminFetch<{ ok: boolean; affected: number }>("/api/admin/leads", {
        method: "PATCH",
        body: JSON.stringify({ type, ids, action: "delete" }),
      });
      toast({
        title: "Leads deleted",
        description: `${res.affected} ${res.affected === 1 ? "lead" : "leads"} and their notes were removed.`,
      });
      setSelected(new Set());
      setDeleteOpen(false);
      await fetchLeads(); // re-sync pagination and totals with the server
    } catch (err) {
      setRows(prevRows);
      setTotal(prevTotal);
      setDeleteOpen(false);
      notifyError("Bulk delete failed", err);
    } finally {
      setBulkBusy(false);
    }
  }

  // Drawer callbacks — keep the table row in sync optimistically.
  function handleRowUpdated(updated: LeadRow) {
    setRows((rs) => rs.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
    setDetail((d) => (d && d.id === updated.id ? { ...d, ...updated } : d));
  }

  function handleRowDeleted(id: string) {
    setRows((rs) => rs.filter((r) => r.id !== id));
    setTotal((t) => Math.max(0, t - 1));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setDetail(null);
    void fetchLeads();
  }

  function renderCell(row: LeadRow, key: string) {
    switch (key) {
      case "organization":
        return (
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setDetail(row)}
              className="cursor-pointer truncate text-left font-semibold text-foreground underline-offset-2 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {row.organization || leadDisplayName(row)}
            </button>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{leadDisplayName(row)}</p>
          </div>
        );
      case "name":
        return (
          <button
            type="button"
            onClick={() => setDetail(row)}
            className="cursor-pointer text-left font-semibold text-foreground underline-offset-2 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {leadDisplayName(row)}
          </button>
        );
      case "email":
        return (
          <span className="block max-w-[220px] truncate" title={row.email}>
            {row.email}
          </span>
        );
      case "phone":
        return <span className="whitespace-nowrap text-muted-foreground">{row.phone || "—"}</span>;
      case "country":
        return <span className="whitespace-nowrap">{row.country || "—"}</span>;
      case "hospitalType":
        return <span className="whitespace-nowrap text-muted-foreground">{row.hospitalType || "—"}</span>;
      case "institutionSize":
        return <span className="whitespace-nowrap text-muted-foreground">{row.institutionSize || "—"}</span>;
      case "message": {
        const text = row.message ?? "";
        const truncated = text.length > 60 ? `${text.slice(0, 60)}…` : text;
        return (
          <span className="block max-w-[240px] truncate text-muted-foreground" title={text || undefined}>
            {truncated || "—"}
          </span>
        );
      }
      case "status":
        return <StatusBadge status={row.status} />;
      case "assignee":
        return row.assignee ? (
          <span className="whitespace-nowrap">{row.assignee.name}</span>
        ) : (
          <span className="text-muted-foreground italic">Unassigned</span>
        );
      case "source":
        return <span className="text-muted-foreground capitalize">{row.source || "—"}</span>;
      case "createdAt":
        return (
          <span className="whitespace-nowrap text-muted-foreground" title={row.createdAt}>
            {formatLeadDate(row.createdAt)}
          </span>
        );
      default:
        return null;
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const showSkeleton = loading && rows.length === 0;
  const showEmpty = !loading && rows.length === 0;

  const exportQuery = qs({
    type,
    search,
    status: status !== "all" ? status : undefined,
    country: type === "demo" && country !== "all" ? country : undefined,
    hospitalType: type === "demo" && hospitalType !== "all" ? hospitalType : undefined,
    institutionSize: type === "demo" && institutionSize !== "all" ? institutionSize : undefined,
    assignee: type !== "newsletter" && assignee !== "all" ? assignee : undefined,
    from: from || undefined,
    to: to || undefined,
    sort,
    order,
  });

  const filterControlClass = "w-full sm:w-[160px]";

  return (
    <div className="min-w-0">
      <section
        aria-label={`${meta.plural} table`}
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        {/* Toolbar: search + export */}
        <div className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search ${meta.plural.toLowerCase()} by name, email${type === "demo" ? ", organization" : ""}…`}
              aria-label={`Search ${meta.plural}`}
              className="pl-9"
            />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={`/api/admin/leads/export${exportQuery}${exportQuery ? "&" : "?"}format=csv`} download>
                <Download className="size-4" aria-hidden />
                CSV
              </a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={`/api/admin/leads/export${exportQuery}${exportQuery ? "&" : "?"}format=xlsx`} download>
                <FileSpreadsheet className="size-4" aria-hidden />
                XLSX
              </a>
            </Button>
          </div>
        </div>

        {/* Filters (collapsible) */}
        <Collapsible defaultOpen className="border-b border-border">
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <CollapsibleTrigger className="inline-flex cursor-pointer items-center gap-1.5 rounded-xs text-xs font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <SlidersHorizontal className="size-3.5" aria-hidden />
              Filters
              {hasFilters ? (
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">on</span>
              ) : null}
            </CollapsibleTrigger>
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 text-xs text-muted-foreground">
                <RotateCcw className="size-3.5" aria-hidden />
                Clear
              </Button>
            ) : null}
          </div>
          <CollapsibleContent>
            <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger size="sm" className={filterControlClass} aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {LEAD_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {type === "demo" ? (
                <>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger size="sm" className={filterControlClass} aria-label="Filter by country">
                      <SelectValue placeholder="Country" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All countries</SelectItem>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={hospitalType} onValueChange={setHospitalType}>
                    <SelectTrigger size="sm" className={filterControlClass} aria-label="Filter by hospital type">
                      <SelectValue placeholder="Hospital type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All hospital types</SelectItem>
                      {HOSPITAL_TYPES.map((h) => (
                        <SelectItem key={h} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={institutionSize} onValueChange={setInstitutionSize}>
                    <SelectTrigger size="sm" className={filterControlClass} aria-label="Filter by institution size">
                      <SelectValue placeholder="Institution size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All sizes</SelectItem>
                      {INSTITUTION_SIZES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </>
              ) : null}

              {type !== "newsletter" ? (
                <Select value={assignee} onValueChange={setAssignee}>
                  <SelectTrigger size="sm" className={filterControlClass} aria-label="Filter by assignee">
                    <SelectValue placeholder="Assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All assignees</SelectItem>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}

              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  aria-label="Created from date"
                  className={`${filterControlClass} h-8`}
                />
                <span className="text-xs text-muted-foreground" aria-hidden>
                  to
                </span>
                <Input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  aria-label="Created to date"
                  className={`${filterControlClass} h-8`}
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Bulk action bar */}
        {selected.size > 0 ? (
          <div
            className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 p-2"
            role="toolbar"
            aria-label="Bulk lead actions"
          >
            <span className="px-1 text-sm font-semibold text-foreground">
              {selected.size} selected
            </span>
            <span className="flex-1" aria-hidden />
            <Select value={bulkStatus || undefined} onValueChange={setBulkStatus}>
              <SelectTrigger size="sm" className="w-[150px]" aria-label="Set status for selected leads">
                <SelectValue placeholder="Set status…" />
              </SelectTrigger>
              <SelectContent>
                {LEAD_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="secondary" disabled={!bulkStatus || bulkBusy} onClick={() => void applyBulkStatus()}>
              Apply
            </Button>
            {meta.hasAssignee ? (
              <>
                <Select value={bulkAssignee || undefined} onValueChange={setBulkAssignee}>
                  <SelectTrigger size="sm" className="w-[150px]" aria-label="Assign selected leads">
                    <SelectValue placeholder="Assign…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassign</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="secondary" disabled={!bulkAssignee || bulkBusy} onClick={() => void applyBulkAssign()}>
                  Assign
                </Button>
              </>
            ) : null}
            <Button
              size="sm"
              variant="destructive"
              disabled={bulkBusy}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete
            </Button>
            <Button size="sm" variant="ghost" disabled={bulkBusy} onClick={() => setSelected(new Set())}>
              <X className="size-4" aria-hidden />
              Clear
            </Button>
          </div>
        ) : null}

        {/* Table */}
        {showEmpty ? (
          <div className="p-4">
            <EmptyState
              icon={<Search className="h-7 w-7" aria-hidden />}
              title="No leads match the filters"
              description={
                hasFilters
                  ? "Try adjusting the search or clearing some filters."
                  : `${meta.plural} submitted through the website will appear here.`
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    <RotateCcw className="size-4" aria-hidden />
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className={minWidthFor(type)} aria-busy={loading}>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-10">
                    <Checkbox
                      checked={allSelected ? true : someSelected ? "indeterminate" : false}
                      onCheckedChange={() => {
                        if (allSelected) {
                          setSelected((prev) => {
                            const next = new Set(prev);
                            visibleIds.forEach((id) => next.delete(id));
                            return next;
                          });
                        } else {
                          setSelected((prev) => {
                            const next = new Set(prev);
                            visibleIds.forEach((id) => next.add(id));
                            return next;
                          });
                        }
                      }}
                      aria-label="Select all leads on this page"
                    />
                  </TableHead>
                  {columns.map((col) =>
                    col.sortable ? (
                      <SortHeader
                        key={col.key}
                        label={col.label}
                        field={col.sortable}
                        sort={sort}
                        order={order}
                        onSort={toggleSort}
                        className={col.className}
                      />
                    ) : (
                      <TableHead key={col.key} scope="col" className={col.className}>
                        {col.label}
                      </TableHead>
                    )
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {showSkeleton ? (
                  <SkeletonRows cols={columns.length + 1} />
                ) : (
                  rows.map((row) => (
                    <TableRow
                      key={row.id}
                      onClick={() => setDetail(row)}
                      className="cursor-pointer"
                      data-state={selected.has(row.id) ? "selected" : undefined}
                    >
                      <TableCell
                        className="w-10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={selected.has(row.id)}
                          onCheckedChange={() => toggleRow(row.id)}
                          aria-label={`Select ${row.email}`}
                        />
                      </TableCell>
                      {columns.map((col) => (
                        <TableCell key={col.key} className={col.className}>
                          {renderCell(row, col.key)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">
              {total} {total === 1 ? meta.label.toLowerCase() : meta.plural.toLowerCase()}
            </span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => setPageSize(Number(v))}
            >
              <SelectTrigger size="sm" className="w-[76px]" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="hidden sm:inline">per page</span>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" aria-hidden />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <span className="min-w-[90px] text-center text-sm text-muted-foreground" aria-live="polite">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </section>

      {/* Detail drawer */}
      <LeadDetailSheet
        lead={detail}
        users={users}
        onUpdated={handleRowUpdated}
        onDeleted={handleRowDeleted}
        onClose={() => setDetail(null)}
      />

      {/* Bulk delete confirmation */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${selected.size} ${selected.size === 1 ? "lead" : "leads"}?`}
        description="This permanently removes the selected leads and all of their internal notes. This action cannot be undone."
        confirmLabel="Delete"
        loading={bulkBusy}
        onConfirm={applyBulkDelete}
      />
    </div>
  );
}
