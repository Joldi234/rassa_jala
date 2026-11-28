# Port Rassa domain into Next.js/Supabase

Branch: `feat/port-rassa-domain`. Delivery: `auto-chain`, chain strategy `feature-branch-chain`. Runner: `npm run lint` then `npm run build` (both blocked until dependencies are authorized; `node_modules` is absent and repo AGENTS.md forbids installing without explicit permission).

## Specs

S1. User request (verbatim): "mira rassa-front y back son proyectos que se acababo y estan listo, en este momento se esta trabajando con rassa_jala C:\Users\jordi\OneDrive\Documents\GitHub\rassa_jala obcvio se esta usando otra estructura que esta en el readme, quiero que termines el proyecto guiando con la estructa de rassa back y front, puedes hacerlo?"
Authorized scope: finish `rassa_jala` by porting the domain behavior of `rassa_back-main` (Django REST) and `rassa_front-main` (Expo + `web/` Vite React) into the Next.js App Router + Supabase structure already described in `README.md`. Do not replace the stack with Django/Expo. Do not copy their known defects; fix the IDOR in order history, the week-without-year collision, the hardcoded web API URL, and the logout-on-network-error behavior while porting.

S2. Chosen source of truth (verbatim): "Portar dominio a Next.js (Recommended)"
Acceptance: one Next.js/Supabase app with role-gated screens and real database operations for the modules present in the finished projects: auth and roles, catalog and current weekly publication, publication wizard, orders, payments/receipts, settlements/cash closing, collections/merma, families/chat, and offline/PWA behavior. Keep the Spanish es-MX UI and the existing SQL schema; adapt only through documented, ordered migrations in `supabase/migrations/`.

A1. Assumption (marked, not requested verbatim): "finished" means the app compiles, the role flows work end to end, and risky rules (money, credit, stock, ownership) are covered by at least one focused test each.

A2. Assumption (marked, not requested verbatim): the finished domain structure means the model names, business rules and API contracts mapped from `rassa_back-main/rassa/models.py`, `rassa_back-main/rassa/blueprints/`, `rassa_front-main/web/src/`, and `rassa_front-main/packages/common/src/`; not a byte-for-byte copy of Django or React Native code.

## Tasks

- [x] T1 — S1-S2 — Repair the scaffold: Tailwind theme variable mapping, broken imports/JSX in placeholder pages, `Table` primitive, duplicate dashboard shell. Route: inline. Evidence: `git diff --check` clean; broken-import grep clean; `npm run lint`/`npm run build` blocked (no `node_modules`, `next` and `eslint` not installed). Commit: 612d396. Native assess: medium / under_budget (no review). Risk: none.
- [x] T2 — S1-S2 — Derive TypeScript types from the real Supabase schema, type the Supabase client, add server-side data access helpers, add deny-by-default RLS migration. Route: inline. Evidence: 33 SQL tables = 33 typed tables = 33 tables with RLS = 33 tables with policies; 9 SQL helpers = 9 typed helpers; 60 policies; `git diff --check` exit 0. Lint/build/typecheck still blocked (no `node_modules`). Commit: pending.
- [ ] T3 — S1-S2 — Port auth and roles: Supabase Auth session, `usuario`/`usuario_roles` profile, role gate for buyer/farmer/seller/admin, login/register/profile/password flows. Route: inline. Risk: item 2 (security). Commit: pending.
- [ ] T4 — S1-S2 — Catalog and current weekly publication: products, categories, units, current publication with items, buyer browse and product detail. Route: inline. Commit: pending.
- [ ] T5 — S1-S2 — Weekly publication wizard: draft creation, item add/edit/delete, publish/close, owner-only checks, ISO week plus year to avoid the New Year collision. Route: inline. Commit: pending.
- [ ] T6 — S1-S2 — Orders: create with IVA 21%, client credit limit, stock locking, list/detail/timeline with ownership checks, status transitions and expiry. Route: inline. Risk: item 1 and item 2 (stock writes and IDOR). Commit: pending.
- [ ] T7 — S1-S2 — Payments and receipts: payment creation with idempotency, amount validation, folio sequence, delivered transition, receipt list/detail with ownership. Route: inline. Risk: item 1 (money writes). Commit: pending.
- [ ] T8 — S1-S2 — Settlements and cash closing: period calculation, commission, snapshot immutability, mark-paid idempotency, theoretical and realclosing. Route: inline. Risk: item 1 (money writes). Commit: pending.
- [ ] T9 — S1-S2 — Collections and merma: collection slot uniqueness and transitions, history, merma validation and summary. Route: inline. Commit: pending.
- [ ] T10 — S1-S2 — Families, credit limits and chat: family CRUD, membership, credit limit display, conversations/messages, plus PWA/offline behavior. Route: inline. Commit: pending.
- [ ] T11 — S1-S2 — Documentation and verification: update README to the real state, add focused tests for money/ownership/credit/stock rules, run lint and build once dependencies are authorized. Route: inline. Commit: pending.

Forecast: roughly 4,400 authored changed lines across 11 tasks; `auto-chain` slices at ~400 lines per work unit and records boundaries here before each commit.

## Log

L1. User request (verbatim): "mira rassa-front y back son proyectos que se acababo y estan listo, en este momento se esta trabajando con rassa_jala C:\Users\jordi\OneDrive\Documents\GitHub\rassa_jala obcvio se esta usando otra estructura que esta en el readme, quiero que termines el proyecto guiando con la estructa de rassa back y front, puedes hacerlo?"

L2. Decision selected by the user (verbatim): "Portar dominio a Next.js (Recommended)". The user did not authorize replacing the stack or a smaller scope; implementation proceeds under the accepted option.

L3. 2026-11-28. Evidence used before writing: rassa_jala `README.md:63-93,95-135` defines Next.js App Router, Supabase, RLS, IndexedDB and PWA; `supabase/migrations/000_import_esquema_original.sql` creates 31 tables including `persona`, `usuario`, `limite_cliente`, `producto`, `publicacion_semanal`, `producto_semanal`, `pedido_cabecera`, `detalle_pedido`; `001_auth_link.sql` adds `auth_user_id` and `usuario_roles`; parent review of `7f6a0e4` found broken JSX/imports and `--color-*` missing in `globals.css`. Backend map: eight-endpoint first slice and money/credit/stock rules in `rassa/blueprints/pedido/views.py`; publication week bug in `rassa/models.py:346-362`; order IDOR in `rassa/blueprints/pedido/views.py:309-333`. Frontend map: port from `rassa_front-main/web/src/` and `packages/common/src/`, not from RN screens; Vite web client has no JWT interceptor (`packages/api/src/client.web.ts:42-47`); role gates in `src/navigation/AppNavigator.tsx:224-231,680-692`; cart/money helpers in `web/src/utils/money.ts` and `web/src/store/cartStore.ts`.

L4. Route declaration: every task is inline. No writer trigger holds: tasks are one sequential feature with shared files, not independent units launched in parallel, and the parent context has the maps needed to write directly. Long suites and builds may use fresh workers when dependencies exist, without changing this route.

L5. Environment limitation: no `.git` metadata in the two source projects, no `node_modules` in `rassa_jala`, no virtualenv in the backend. Verification commands are unavailable until the user authorizes installing dependencies; structural readback and static checks are used meanwhile and every blocked check is recorded honestly.

L6. Work starts at T1 on branch `feat/port-rassa-domain`; no source file was written before this document existed.

L8. Commit `612d396` holds T1 (`fix: reparar andamiaje Next.js y tema Tailwind`). Native assess over `main..612d396`: risk `medium`, `review_due: false`, reason `under_budget`; no review started, reviewed boundary stays pending. Risk: none (the diff repairs non-working scaffold; no existing working behavior or persisted contract changed).

L9. T2 complete. Correction to L3: the versioned schema has 33 tables (32 from `000` plus `usuario_roles` from `001`), not 31. `src/lib/database.types.ts` derives every `Row`/`Insert`/`Update` from `000..002`; `src/types/index.ts` is now aliases of those rows. `src/lib/supabase.ts` exposes a lazy typed browser client; `src/lib/supabase-server.ts` exposes a cookie-backed server client and a service-role client guarded against browser use. `src/lib/data.ts` holds the shared server reads (`getCurrentProfile`, `getCurrentRoles`, `getCurrentPublication`). `supabase/migrations/003_enable_rls.sql` enables RLS on all 33 tables with 60 explicit policies and 9 `SECURITY DEFINER` helpers; `authenticated` cannot update `auth_user_id`, `fk_rol` or `estado` on `usuario`, and cannot create orders or order details directly. ADR-002 documents the decision, alternatives and consequences. `.env.example` gained `SUPABASE_SERVICE_ROLE_KEY`. Checks: table/helper parity scripts passed; `git diff --check` exit 0. Typecheck, lint and build remain blocked because `node_modules` is absent and installing it is not authorized. Risk: item 2 (security): no policy was verified against a live Supabase instance.

L7. T1 complete. `globals.css` now maps Tailwind 4 `@theme` colors as `--color-*`, including muted, accent, input, ring, destructive and secondary tokens used by existing primitives, with dark-mode overrides. `table.tsx` renders a real `<table>` with correct element typings. Placeholder pages were reduced to a shared `PlaceholderPage` so no page has imports after code, undefined identifiers, broken JSX tags or a missing `Select` primitive. The duplicate shell in `(dashboard)/page.tsx` was removed; layouts now type `children` as `ReactNode`. `mobile-nav.tsx` imports `ClipboardList`; the fake dashboard components no longer render invented statistics. Structural checks: `git diff --check` exit 0; grep found no `lucide.react`, `PWA_BOTTOM_NAV`, `globals` import, `Select`, or stale placeholder identifiers. `npm run lint` and `npm run build` were attempted with `cmd /c` because PowerShell execution policy blocks `npm.ps1`; both failed because `eslint`/`next` are not installed. No dependencies were installed.
