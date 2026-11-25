# Task D — Modules + FAQs (Danphe Health admin)

Agent: D (Modules + FAQs)
Status: COMPLETE — all files typecheck/lint clean for my scope, verified via authenticated curl AND headless-browser (agent-browser), zero console errors on my pages.

## Files in my scope (all created; none of the shared foundation modified)

| File | Type | Notes |
|---|---|---|
| `src/app/admin/(dashboard)/content/modules/page.tsx` | server, force-dynamic | Loads all modules incl. unpublished + FAQ counts, CORE-first; gates via requirePermission("content:read"); canWrite for content:write |
| `src/app/admin/(dashboard)/content/modules/[id]/page.tsx` | server, Next 16 `params: Promise` | Module + MODULE-scope FAQs; resolves media preview URLs (MediaAsset.publicUrl, fallback /uploads/); 404 EmptyState |
| `src/app/admin/(dashboard)/content/faqs/page.tsx` | server, force-dynamic | GLOBAL FAQs ordered; FaqsManager |
| `src/components/admin/modules/modules-list.tsx` | client | Search (title/slug) + All/Core/Additional tabs + count; per-category sortable table rows (dnd-kit, aria-roledescription "sortable" from attributes); inline published Switch (optimistic PATCH + revert); Duplicate; Delete ConfirmDialog; CreateModuleDialog; EmptyState; horizontal table scroll (min-w-[840px]) |
| `src/components/admin/modules/create-module-dialog.tsx` | client | Compact create dialog (react-hook-form + zodResolver): title→auto-slug (editable), category, tagline, publish switch; 409 → slug field error; navigates to editor on create |
| `src/components/admin/modules/module-editor.tsx` | client | RHF + zodResolver (zod v4) — Basics / Tiptap Description / Features dnd + key-feature stars (max 4, toast) / Media (CORE: 2 MediaPickerField) or icon-key Select (ADDITIONAL) / FAQ builder / SEO with /60 + /160 counters; sticky save bar ("Saved HH:MM" / "Unsaved changes"); localStorage draft `module-draft-{id}` (3s debounce, restore banner, cleared on save); beforeunload + back-confirm while dirty; header: View on site (CORE), Duplicate (with dirty confirm), Delete → redirect |
| `src/components/admin/modules/rich-text-editor.tsx` + `.css` | client | Tiptap v3 (StarterKit w/ link:false + Link ext, immediatelyRender:false), sticky toolbar: Bold/Italic/H2/H3/Bullet/Ordered/Link (popover w/ apply+remove)/Undo/Redo; aria-pressed states; resetKey force-sync (draft restore / post-save sanitize); scoped CSS w/ CSS vars, min-height 200px |
| `src/components/admin/modules/faq-builder.tsx` | client | Module-scope FAQ list: add/edit Dialog (question+answer textareas, zod faqPairSchema, char counters), delete ConfirmDialog, dnd reorder; parent form owns array (replace-all on save) |
| `src/components/admin/faqs/faqs-manager.tsx` | client | GLOBAL FAQ manager: add/edit dialog, delete ConfirmDialog, dnd reorder (PATCH /reorder w/ revert), count + EmptyState |
| `src/lib/modules.ts` | isomorphic | zod schemas (create/update), ModuleAdminRow/FaqAdminRow types, slug pattern ^[a-z0-9-]+$, ADDITIONAL icon keys/labels, slugifyTitle, htmlToText — shared by APIs and client, no server imports |
| `src/lib/module-server.ts` | server | sanitizeModuleDescription (sanitize-html: allowedTags p,br,strong,em,b,i,ul,ol,li,h2,h3,h4,a,blockquote; attrs a[href,target,rel]; forced rel="noopener noreferrer"), descriptionTextOf, serializeModule/serializeFaq |
| `src/lib/faqs.ts` | isomorphic | faqCreateSchema (q 3-300 / a 3-3000 / scope enum / moduleSlug required when MODULE), faqUpdateSchema |
| `src/app/api/admin/modules/route.ts` | API | GET (all modules + faq counts via groupBy, parsed arrays) / POST (slug unique → 409 "slug-exists", order=max+1 per category, sanitize, audit CREATE, revalidate ["modules"]) |
| `src/app/api/admin/modules/[id]/route.ts` | API | GET (module + faqs) / PUT+PATCH (partial merge → full re-validation, slug-change uniqueness 409, category change → append to new category, optional `faqs[]` replaces MODULE rows transactionally incl. slug moves; audit before/after; revalidate ["modules"] or ["modules","faqs"]) / DELETE (module + its MODULE faqs transactional) |
| `src/app/api/admin/modules/[id]/duplicate/route.ts` | API | POST: slug `{slug}-copy-{rand4}` (retry loop), title "(Copy)", published=false, order=max+1; FAQs not copied |
| `src/app/api/admin/modules/reorder/route.ts` | API | PATCH {ids} → per-category order = array index; 404 on unknown ids; audit UPDATE |
| `src/app/api/admin/faqs/route.ts` | API | GET ?scope=&moduleSlug= / POST (module-scope requires existing moduleSlug) appended order=max+1 per group |
| `src/app/api/admin/faqs/[id]/route.ts` | API | PUT (question/answer/moduleSlug; GLOBAL rows cannot take moduleSlug) / DELETE |
| `src/app/api/admin/faqs/reorder/route.ts` | API | PATCH {ids} → per (scope,moduleSlug) group counters |

All mutations: assertSameOrigin FIRST → requirePermission("content:write") → parseBody (zod) → writeAudit (entity "Module"/"Faq") → revalidateContent.

## Fixes applied this session (files existed from interrupted prior session)
1. **Hydration mismatch fix (dnd-kit)**: dnd-kit's auto-increment `DndDescribedBy-N` id mismatched between SSR/client. Fixed by passing explicit `id` props to every DndContext I own: `modules-list-${category}`, `module-features`, `module-faq-builder`, `global-faqs`. Console now error-free on all three pages (verified after clean reload).
2. **`savedAt` locale hydration**: initial value was formatted with `toLocaleTimeString` during SSR → moved to a post-mount useEffect in module-editor.

## Notes for other agents
- The platform dev server died mid-session (port 3000 stopped listening, no error in dev.log). Restarted with `nohup bash .zscripts/dev.sh` (same as agent C did) — healthy again, all routes 200.
- Module editor writes faqs as replace-all on module save — do not build separate UI for MODULE-scope FAQs on the /admin/content/faqs page.
- `serializeModule/serializeFaq` live in `@/lib/module-server` (server-only, imports sanitize-html); isomorphic schemas/types in `@/lib/modules` + `@/lib/faqs` — reuse instead of re-defining.
- Radix toasts (bottom-right, ~5s) can transiently cover the sticky save bar / bottom rows — retry clicks after dismissal; cosmetic only.
- The `revalidateTag` deprecation warning in dev.log comes from shared `src/lib/content.ts` (not mine, pre-existing).
- Pre-existing tsc errors in OTHER agents' files: media/[id] route (`usages` in AuditInput), admin-shell.tsx (`label` prop), content.ts (revalidatePath args). My files: 0 tsc errors, 0 eslint issues.

## Verification results (all pass)
### Authenticated curl (admin@danphehealth.com)
- GET /api/admin/modules → 15 modules (9 CORE + 6 ADDITIONAL), ordered CORE-first, parsed features/keyFeatures, faqCount, per-row seo/published.
- GET /api/admin/modules/:id → module + faqs (description HTML + descriptionText mirror verified).
- PUT tagline change → 200 + restored → 200. PUT with `faqs:[...]` → replace-all (faqCount 2, order 0/1); DELETE module → faqCount 2 removed with it.
- POST create → 201 (order appended, sanitize strips `<script>`, descriptionText derived); duplicate slug POST → **409 slug-exists**.
- POST /duplicate → slug `curl-test-module-copy-1826`, title "(Copy)", published=false, order=max+1 → deleted after.
- PATCH /modules/reorder (swap first two CORE) → persisted and restored.
- FAQs: GET ?scope=GLOBAL (seed), POST → order appended, PUT → 200, PATCH /faqs/reorder (move last→first) → persisted, DELETE → 200. GET ?scope=MODULE&moduleSlug=… works.
- Guards: unauthenticated GET/POST → 401; cross-origin PUT (Origin: evil) → 403 CSRF; bad slug pattern → 422 w/ issues; keyFeatures ⊄ features → 422; EDITOR account: GET modules/faqs 200, PUT module 200 (content:write).

### Headless browser (agent-browser, authenticated as admin)
- /admin/content/modules: renders search + tabs + 15 rows; search "pharmacy" → 1 row; "zzzz" → "No matches" EmptyState; Additional tab → 6 rows + "6 of 15" status; publish toggle off/on → optimistic + count 5→6 + restore; "New module" dialog → slug auto-generated → create → redirected to editor; Delete from editor → redirect to list, count back to 15; **drag row 2 above row 1 → persisted** (opd order 0), restored.
- Editor: tagline edit → "Unsaved changes" → Save → "Saved 04:15 PM" + toast; typed into Tiptap → HTML + descriptionText round-tripped via save; key-star on 5th feature → "Key features limit reached" toast; draft: edit → localStorage `module-draft-{id}` written after 3s → reload → restore banner w/ time → Restore → values + dirty state restored; stale draft equal to saved values → auto-removed, no banner; "Back to modules" while dirty → "Leave the editor?" confirm (Cancel keeps edits).
- /admin/content/faqs: Add dialog → FAQ persisted; Edit dialog → updated; **drag reorder persisted**; Delete (ConfirmDialog) → removed.
- Mobile 390px: editor + list no horizontal page overflow (table scrolls in wrapper, 924px content).
- Console: 0 errors / 0 hydration warnings on all three pages after the fixes (before: dnd-kit aria-describedby mismatch on list + editor).
- Public site regression: /solution/patient-administration, /faqs, /solutions all 200 with seeded content.

### Cleanup — DB left pristine
- 15 modules in seed order (patient-administration first), radiology published=true, patient-administration tagline/description restored to seed.
- GLOBAL FAQs: exactly the 6 seed FAQs in seed order (0-5); 0 MODULE-scope leftovers. (Removed a stale "Is this an edited browser test FAQ?" left by the interrupted prior session and my own test rows.)
- Audit trail contains the CREATE/UPDATE/DELETE rows from verification (expected, append-only).
