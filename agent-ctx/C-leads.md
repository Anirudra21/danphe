# Task C — Leads (admin dashboard)

Agent: C (Leads)
Scope: /admin/leads page, leads client components, /api/admin/leads* routes. No shared files modified (admin-nav, api-helpers, auth, schema, shell untouched).

## Files created
- `src/components/admin/leads/shared.ts` — pure types/constants (LeadType, LeadStatus, LeadRow, LeadNoteRow, STATUS labels/badge classes, date formatters). Imported by both client components and API routes.
- `src/components/admin/leads/status-badge.tsx` — colored pipeline badge.
- `src/components/admin/leads/leads-workspace.tsx` — client tabs (Demo Requests / Contact Messages / Newsletter Subscribers) with live per-type counts (seeded summary, updated from list totals).
- `src/components/admin/leads/leads-table.tsx` — per-type table: server-side pagination (10/25/50, prev/next, "Page X of Y", total), 400ms-debounced search, collapsible filter row (status, country, hospital type, institution size, assignee incl. "unassigned", from/to dates), sortable headers (aria-sort + arrows, API sort whitelist), checkbox selection + select-all (indeterminate), bulk bar (set status / assign / delete via ConfirmDialog) with optimistic updates + revert on error, skeleton rows, EmptyState, CSV/XLSX export links, row click → detail drawer.
- `src/components/admin/leads/lead-detail-sheet.tsx` — right Sheet (w-full sm:max-w-lg): full submitted fields, 6-chip status pipeline (optimistic PATCH, revert on failure), assignee select, notes list + add-note textarea, timestamps, delete (ConfirmDialog).
- `src/app/admin/(dashboard)/leads/page.tsx` — server component: getServerSession + requirePermission("leads:read") in try/catch → redirect /admin; loads assignee users + summary counts; PageHeader.
- `src/lib/leads.ts` — server helpers: strict query-param parsing (422 on bad type/status/sort/order/date), per-type where builders (search ORs, filters, date range end-of-day), sort mapping per type, serializers (ISO dates), findLeadById with auto-detection across the three tables.
- `src/app/api/admin/leads/route.ts` — GET list (type required; page/pageSize max 100; search/status/country/hospitalType/institutionSize/assignee/sort/order/from/to; assignee include; totals) + PATCH bulk (assertSameOrigin first, leads:write, zod: type + ids max 200 + status | assigneeId | action:"delete"; notes cleanup on delete; one writeAudit UPDATE/DELETE with {count, ids: first 20}; returns {ok, affected}).
- `src/app/api/admin/leads/[id]/route.ts` — Next 16 `params: Promise<{id}>`. GET (lead + notes asc + assignee, type hint or auto-detect), PATCH (status/assigneeId, audit before/after, returns serialized lead), DELETE (lead + LeadNote rows, audit), POST (add note, zod body 1..2000, audit CREATE LeadNote, 201).
- `src/app/api/admin/leads/export/route.ts` — GET leads:read, same filters minus pagination, format=csv|xlsx. CSV: manual, UTF-8 BOM, quoted+escaped fields, CRLF, `danphe-leads-{type}-{date}.csv`. XLSX: exceljs (dynamic import, CJS-shape tolerant), teal #0d9488 bold white header, content-based column widths, frozen header row, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. writeAudit EXPORT {count, format}.

## Sidebar
`/admin/leads` already present in `src/lib/admin-nav.ts` (Overview group) — verified, NOT modified.

## Verification results (all pass)
- Auth curl (admin): GET `/api/admin/leads?type=demo&page=1` → 200, `total: 12` (seeded), rows serialized with assignee.
- Search `search=anita` → 1; `sort=organization&order=asc` → alphabetical; `assignee=unassigned&country=Nepal` → 7; `page=2` works; invalid sort → 422; missing type → 422; unauthenticated → 401; EDITOR → 403 + page 307 → /admin; SALES → 200 on API and page.
- PATCH bulk status on seeded id → `{ok:true,affected:1}`; bulk assign/unassign → affected 1; bulk delete on scratch contact (with note) → affected 1, note rows cleaned; newsletter assignee PATCH → 422; no-op body → 422; cross-origin PATCH (Origin: evil) → 403 CSRF.
- GET [id] auto-detect → 200 lead + notes; POST note → 201 with author email; PATCH single → 200 + audit; DELETE scratch newsletter → ok, lead+note gone.
- Export CSV → 200, `text/csv; charset=utf-8`, `attachment; filename="danphe-leads-demo-2026-11-25.csv"`, BOM (EF BB BF) + CRLF + quoted cells, filter (status=CONTACTED) respected.
- Export XLSX → 200, correct mime + filename, valid file (parsed back with exceljs: sheet "Demo Requests", 13 rows × 16 cols, header bold white FFFFFFFF on teal FF0D9488).
- Browser (agent-browser, headless Chrome): login → /admin/leads renders tabs with counts 12/8/10; table rows + sortable headers; row click opens drawer (pipeline chips, assignee combobox, notes); chip click PATCHes status (toast "Status updated"); note added ("NOTES (2)"); checkboxes → bulk bar → "Contacted" applied to 2 ("2 leads set to Contacted." toast); debounced search "nabin" filters; empty state "No leads match the filters"; pagination "Page 2 of 2" with Next disabled; mobile 390px layout wraps; no console errors / page errors.
- `bunx tsc --noEmit`: zero errors in my files (remaining errors are in other agents' files: media/[id], admin-shell, content.ts — untouched).
- `bun eslint <my files>`: exit 0, no warnings. Full `bun run lint` shows only admin-shell.tsx errors (other agent).
- dev.log: no errors from my routes; only expected 200/201/422/401/403 entries. (Note: the platform dev server died mid-session; restarted via `.zscripts/dev.sh`, port 3000 healthy again.)

## Notes for other agents
- Audit entries written: UPDATE/DELETE/EXPORT for DemoRequest|ContactMessage|NewsletterSubscriber and CREATE for LeadNote.
- Mutations made during verification: seeded lead Sarah Johnson (demo) → status WON, assignee cycled then unassigned, 2 notes added; two demo leads set CONTACTED; scratch contact + newsletter rows created and deleted. Counts: demo 12, contact 8, newsletter 10 (unchanged after scratch cleanup).
