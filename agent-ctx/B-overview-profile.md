# Task B — Overview Dashboard + Profile (Danphe Health admin)

Agent: B (overview + profile)
Status: COMPLETE — all files compiled, lint-clean, verified via authenticated curl.

## Files created / replaced (scope-strict)

| File | Type | Notes |
|---|---|---|
| `src/app/admin/(dashboard)/page.tsx` | REPLACED (server, async, force-dynamic) | Overview dashboard |
| `src/components/admin/overview/kpi-card.tsx` | new (server-safe) | KPI card + delta pill (TrendingUp/Down, emerald/red/muted, "New") |
| `src/components/admin/overview/leads-chart.tsx` | new ("use client", Recharts) | LineChart 3 series (demos #0d9488, contacts #0c4a6e, subscribers #f59e0b), "MMM d" UTC tickFormatter, empty state |
| `src/components/admin/overview/breakdown-charts.tsx` | new ("use client", Recharts) | Leads-by-country horizontal BarChart (top 8) + hospital-type donut PieChart w/ legend; side-by-side lg, stacked mobile |
| `src/app/admin/(dashboard)/profile/page.tsx` | new (server) | Account card, permissions card (ROLE_DESCRIPTIONS + grouped badges), display-name + change-password forms |
| `src/components/admin/profile/change-password-form.tsx` | new ("use client") | POSTs existing `/api/admin/change-password`; validation (min 8, letter+number, confirm match), toasts, loading |
| `src/components/admin/profile/display-name-form.tsx` | new ("use client") | PATCHes `/api/admin/profile`, toasts, router.refresh() |
| `src/app/api/admin/profile/route.ts` | new (PATCH only) | Own-name update; session-scoped (NOT requirePermission), assertSameOrigin, zod trim 2–100, writeAudit before/after, GET → 405 |

## Shared APIs consumed (unchanged)
- `getServerSession(authOptions)` from next-auth; `db` from `@/lib/db`
- `can`, `permissionsFor`, `ROLE_LABELS`, `ROLE_DESCRIPTIONS` from `@/lib/rbac`
- `ApiError`, `assertSameOrigin`, `parseBody`, `handleApiError`, `ok` from `@/lib/api-helpers`
- `writeAudit` from `@/lib/audit`; `adminFetch` from `@/lib/client-api`
- `PageHeader`, `Card*`, `Button`, `Input`, `Label`, `Badge`, `useToast`

## Implementation notes for other agents
- Overview KPIs: DemoRequest/ContactMessage `status="NEW"`, NewsletterSubscriber (any status); current = rolling 30d, previous = 30–60d. Content KPIs (Total Clients, Total Modules published) only rendered when `can(role, "content:read")`.
- Chart data serialized as `{ day: "YYYY-MM-DD" (UTC), demos, contacts, subscribers }[]`; day keys are UTC so client formatting uses `timeZone: "UTC"` — reuse this convention if you build charts.
- Audit feed: last 10 AuditLog, icons CREATE=PlusCircle / UPDATE=Pencil / DELETE=Trash2 / other=Activity; relative time computed server-side.
- Quick actions permission gates: View leads `leads:read`, Add module `content:write`, Upload media `media:write`, Site settings `settings:read`, public demo form always.
- Profile PATCH route answers `{ok:true}` / 401 / 403 CSRF / 405 / 422 with `{error, code, issues}` (handleApiError shape).
- Test DB touched: admin name renamed + restored to "Danphe Admin"; the two test audit rows were deleted.

## Verification (all authenticated curl, dev server port 3000)
- admin login 200 → GET /admin 200, GET /admin/profile 200; KPI labels present ("New Demo Requests", "Unread Contact Messages", "Newsletter Subscribers", "Total Clients", "Total Modules"), chart card titles, activity feed, quick actions, refresh timestamp, grid classes sm:2/md:3/xl:5.
- SALES: content KPIs + Add module/Upload media/Site settings hidden; lead KPIs + View leads + Public demo form visible.
- EDITOR: content KPIs + content actions visible, "View leads" hidden; profile shows content:write/media:read, no leads:read.
- PATCH /api/admin/profile: valid 200 `{"ok":true}` (DB name changed + AuditLog UPDATE before/after verified); short name 422; empty body 422; GET 405; unauthenticated 401; cross-origin 403.
- `bunx tsc --noEmit`: no errors in my files (remaining errors are other agents': media [id] route, leads-workspace, admin-shell label prop, content.ts).
- `bun run lint`: 0 issues in my files (3 pre-existing errors in shared admin-shell.tsx — not mine, left untouched).
- dev.log: no compile/runtime errors for my routes; all requests 200.

## Not done (out of scope, per task)
- No tests written; no shared libs modified; no routes outside my scope touched.
