# Haadi Shipping — Project Analysis & Continuation Roadmap

Generated on: 2026-06-04
Base: Actual inspected codebase (clean Next.js 16 App Router scaffold + minimal brand shell + Supabase clients only) + attached PRODUCT_SPEC.md (the definitive requirements).

**Inspection methods used:**
- `git ls-files`, `git status`, `git log`
- `find` + `Glob` across all source (excluding node_modules/.next)
- Multiple `Read` of every key file: package.json, layout.tsx, page.tsx, lib/supabase/*, tsconfig, globals.css, .gitignore, docs/, and the original user_prompt attachment files in .orchids/
- Grep for supabase/auth/shipment/customer/admin patterns
- Directory structure enumeration

---

## 1. Current Project Diagnosis

**What the app currently is:**
- A brand-new Next.js 16 (App Router) + TypeScript + Tailwind (v4 PostCSS) project using the official create-next-app template (app-tw).
- One commit on record: "Pre-run app snapshot".
- Package name still the default `"app"`.
- Root `app/page.tsx` is a marketing shell: top nav with links (many 404), a strong hero matching the spec's U.S.–Africa vehicle/goods shipping language, a 3-step "How it works", and a services teaser. The footer and links intentionally point to future routes `/login`, `/signup`, `/services`, `/track`, `/faq`, `/contact`.
- `app/layout.tsx`: Clean root layout with Geist fonts, title renamed to "Haadi Shipping", good description, `antialiased`.
- `globals.css`: Default Tailwind + inline theme + dark mode stub + a body font-family override to `Arial` (not great long-term).
- Supabase is half-set-up: `@supabase/ssr` + `@supabase/supabase-js` installed.
  - `lib/supabase/server.ts` – correct SSR client using async cookies.
  - `lib/supabase/client.ts` – correct browser client.
  - `.env.local.example` exists with the two public vars. No real `.env.local` present (correctly gitignored).
- `tsconfig.json`: Standard strict Next config + path alias `@/*`.
- No middleware.ts.
- No route groups, no `(marketing)`, `(customer)`, `(admin)`.
- No auth pages or protected layouts.
- No database schema, no migrations, no Supabase local dev folder.
- `docs/PRODUCT_SPEC.md` now exists in repo (copied from attachment). No other docs.
- No data models, no types for shipments/customers/containers.
- Zero business logic, zero UI primitives for the real app (no StatusBadge, no wizards, no admin tables).

**What works right now:**
- The dev server can run (`npm run dev`).
- Hero marketing copy is directionally correct and on-brand.
- Supabase client boilerplate is architecturally right for App Router.

**What is incomplete:**
- Literally the entire product defined in the 18-table spec.
- No authentication at all (customer or staff).
- No public track form (the `/track` link 404s).
- No customer portal, no admin dashboard.
- No shipment creation wizard (the core 5-step flow).
- No data model, no RLS, no storage buckets configured in code (the buckets are referenced in the spec only).
- No role differentiation (customer vs staff vs admin).
- No status machines, health computation, eligibility checklists, yard queue, containers, etc.

**Biggest risks (specific to this moment):**
1. **RLS & auth complexity** — The 18 tables with strict separation (customers see only their data, staff see operations, anon only public track) is the highest blast-radius item. If you don't get `get_my_customer_id()`, `is_staff()`, `is_admin()` + policies right early, you will have data leaks.
2. **Status + container synchronization** — The dual status machines (shipments + containers) + rollback that affects shipments is transactional and audit-heavy. Easy to get into inconsistent states.
3. **No schema yet** — If you start writing UI assuming wrong IDs/FKs, you'll pay later.
4. **"Default app" pollution** — Package name is still "app". Fonts/body are generic. If you ship this the branding will feel unfinished.
5. **Security missing pieces** — No middleware auth guards. No protected route groups. Direct access to any future `/admin/...` will be possible.
6. **Under-specified pricing & naming** — The spec mentions price estimates and pricing_rules but doesn't define the formula. Shipment numbering scheme not defined (e.g. HA-2026-000123).

**What is overbuilt:** Nothing. This is underbuilt by design — the right place to be.

**What is underbuilt / missing:**
- The entire domain (18 tables + enums + security definer functions).
- Route groups and protected layouts.
- All forms, especially the 5-step new shipment wizard.
- Photo/document upload + angle grid.
- Eligibility checklist component.
- Status machine + health logic (both client + DB views/functions).
- Admin problem queue and one-tap "Ready to Ship".
- Yard/Containers/Linking flows.
- Proper component library for logistics (badges, timeline, checklists, uploaders).

---

## 2. Product Vision

Haadi Shipping is the single source of truth for a small-to-medium professional ocean freight logistics company moving vehicles and household goods from the United States to Africa.

It has two distinct surfaces:
- A customer-facing portal (email/password) that makes the customer feel in control: see exactly where their car is, see photos the yard took, upload the title on time, sign simple acknowledgments, pay clear invoices.
- A staff/admin operations dashboard that feels operational and fast: yard staff can see at a glance which vehicles are ready for a specific destination, verify documents quickly, stuff containers without spreadsheets, record payments, override when needed (with reason), and roll something back safely.

The brand tone is trustworthy, no-nonsense logistics (clean FedEx but for ocean containers). Deep navy + warm orange accent + lots of white cards on light gray. Every screen should communicate "we have this under control."

Success metrics (future but worth naming early):
- % of shipments that move from Draft to Ready to Ship without staff chasing the customer.
- Time from drop-off to Loaded (yard efficiency).
- Number of admin price overrides (should trend down if rules are good).
- Customer repeat rate / ease of re-use of saved consignees.

MVP success: A customer can create a shipment, a staffer can process that vehicle through the real yard workflow described in the spec (verify docs, photos by angle, check into container, see it shipped), and everyone can see the same truthful status at all times.

---

## 3. Core User Roles

From code inspection (none really implemented) + spec:

1. **Anonymous / Public** — Only allowed to call the public Track lookup by shipment number. Zero write access. Must never see customer PII or financials.
2. **Customer** (Supabase Auth via email/password) — Owns their `customers` row via `auth_id`. Creates Draft shipments, uploads their own docs/photos for their own shipments, signs acknowledgments, views their billing + history. Can only ever see their own data via RLS + `get_my_customer_id()`.
3. **Staff** — Internal employees. Authenticated the same way (Supabase email/pass) but mapped to `staff` table with `role = 'staff'`. Can see almost everything operational, verify/reject, upload yard photos, record payments, advance status, add to containers. Cannot override price or rollback without admin.
4. **Admin** — Subset of staff with `role = 'admin'`. Extra powers: price override (with required reason + audit), container rollback (with reason), manage pricing_rules, manage staff users/roles, manage acknowledgment templates.

Future (out of scope web for now, per spec):
- Drivers / field staff will primarily use the separate SwiftUI iOS app. They may or may not have web login later. Do not design web UI for them in this phase.

We need two login experiences or a single login + role-based redirect after login (preferred). Admin portal vs customer portal are very different UIs, so role-based layouts make sense.

---

## 4. Core Workflows

### Create shipment/order
Customer goes through 5-step wizard. Results in:
- One `shipments` row (status = Draft)
- One `shipper_info`
- One `consignee_info`
- 0..N `vehicles` and/or `goods_items`
- Possibly an initial `invoices` row + line items (or created later)
- A status_history entry for creation

Staff can also create on behalf of a customer (should exist for the "Quick action: new shipment").

### Track shipment
Public form: just a shipment number input. Hits a safe anon function or view that returns limited data (status, container info, vessel if known, eta, last few status_history). No auth needed.

### Manage customers
Staff/admin only. List/search customers + their shipment count + balance. Detail page showing profile + shipments + payment history + internal notes. Create/edit customers (rare but needed).

### Manage packages/goods
Mostly happens at creation time, but staff should be able to add a vehicle or goods_item later if the customer missed something before loading. Also handle "Unidentified Drop-offs" recording a vehicle that showed up without a booking, then later link it.

### Update shipment status
Primarily driven by staff actions (verify docs → Title Verified, photos complete → etc.). The "Ready to Ship" should be a guarded one-tap. Container loading should sync the shipment status to "Loaded". Container sealing → "Shipped", etc. All changes must log in `status_history`.

### Payment/invoice flow
Spec is clear: manual record of payments by staff for now (no Stripe). Invoices have line items. Customer sees "amount due" and history in their billing tab. Balance owed shown on customer and shipment. "Pay now" button is placeholder for phase 2+.

### Dashboard/admin flow
Staff lands on a command-center home with KPIs + problem queue (derived from health + rejected docs + unpaid + stuck state). Quick links to Customers, Shipments (with strong filters), Yard Queue (destination filtered, multi-select for container add), Containers, Unidentified.

Admin has extra settings section.

### Notifications flow
Table exists in the model (implied). Sending is explicitly out of scope for this build. We can still create notification rows on key events so the table is populated for future wiring. No emails/SMS in code for now.

### Reports/analytics flow
Very light in MVP. Staff home KPIs are the first report. Later (phase 3) add monthly revenue, container utilization, common rejection reasons, average time in yard, etc. Simple SQL aggregates are fine initially.

---

## 5. Database/Data Model Recommendation

Spec is good: 18 core tables listed. We need to make it precise.

Critical entities / tables (with notes on additionals):
- `customers` — profile info + `auth_id` FK to auth.users
- `staff` — profile + `role` enum (staff|admin) + `auth_id`
- `shipments` — central. Needs: `shipment_number` (human friendly, unique, e.g. HA-202606-0042), `customer_id`, `destination`, `service_type`, `status` (enum), maybe `container_id` nullable, `estimated_price`, `final_price`, `health_status` (enum: BLOCKED|INCOMPLETE|READY — can be materialized or computed). Audit: `created_by`, `updated_by`?
- `shipper_info`, `consignee_info` — 1:1 with shipment (spec keeps them separate tables for reusability on account). Also have reusable consignees saved on customer.
- `vehicles` — one row per vehicle on a shipment. Has VIN, year/make/model, color, value.
- `goods_items`
- `unidentified_dropoffs` — has temp identifiers. Later `linked_shipment_id`.
- `documents` — `shipment_id`, `type` enum (title|bill_of_sale|id), `storage_path`, `status` (pending|verified|rejected), `verified_by_staff_id`, `rejection_reason`, uploaded timestamps.
- `photos` — `shipment_id` (or `vehicle_id`?), `angle` enum (front,back,left,right,odometer,vin_plate,interior,damage), `storage_path`.
- `acknowledgments` — `shipment_id`, reference to template or inline text, `signed` bool, `signed_at`, `signed_by_customer_id`
- `status_history` — polymorphic-ish: `entity` (shipment|container), `entity_id`, from/to status, `changed_by` (could be customer or staff via different tables or a user ref), note, timestamp.
- `pricing_rules` — `destination`, `service_type`, `base_price`, maybe `per_vehicle`, container share rules. Admin manages.
- `invoices` & `invoice_items` (or line items directly) — link to shipment or customer.
- `payments` — manual records.
- `containers` — `container_number`, `type` (20|40|40HC), `destination`, `status` (Planning|Loading|Sealed|Shipped|Delivered), capacity used.
- `container_events` — similar to status history, plus "added shipment X", "removed", "sealed by Y with reason".

Strongly recommended additions:
- Postgres ENUMs for all the status fields (prevents bad data).
- `created_at`, `updated_at` on most tables (triggers or default now()).
- Proper `CHECK` constraints (e.g. container capacity non-negative).
- `shipment_number` generation strategy (sequence per year-month or just a simple counter table).
- Security definer functions in the DB:
  - `get_my_customer_id()`
  - `is_staff()`
  - `is_admin()`
- Possibly a view `shipment_health` or RPC function `compute_shipment_health(shipment_id)`.
- Indexes on high-filter columns: shipments.status, shipments.destination, shipments.customer_id, status_history timestamps, etc.
- RLS on every table from day one.

Supabase Storage:
- `vehicle_photos` bucket (public or private? — probably private with signed URLs for customer access to their own).
- `documents` bucket (private, customer can only see their own).

Start by writing migrations or running the schema in the Supabase SQL editor, then immediately `supabase gen types typescript > types/supabase.ts`.

---

## 6. Feature Priority Roadmap

### Phase 1: MVP must-have (make one complete vertical slice work)
- Scaffolding (already started)
- Proper marketing pages (Home update, Services, Track public form that works against DB, FAQ, Contact)
- Auth for customers + staff (Supabase, signup/login, password reset)
- Protected route groups + middleware
- Basic customer: Dashboard + start of New Shipment wizard (even if 2–3 steps first)
- Basic shipper/consignee/goods capture + shipment row created (status Draft)
- Basic admin: Staff can see list of shipments + simple detail + manual status advance
- Core status_history logging
- Very minimal photo and document upload (one type, one angle) to unblock verification
- Health computation stub (even if TS function first)
- Record a payment (staff)
- Eligbility display (even if not perfect)

### Phase 2: Business operations (make the yard actually functional)
- Full 5-step wizard + review
- All document types + verification/reject with reason UI
- All required photo angles + gallery with placeholders
- VIN verify + mismatch flag
- Acknowledgments signing (simple checkbox + mark signed)
- Full eligibility checklist + tap-to-fix
- One-tap "Ready to Ship" (guard + advance)
- Yard Queue with destination filter + multi-select add to container
- Containers: create, add/remove (respecting ready items + capacity + type constraints)
- Container status flow + shipment sync
- Unidentified drop-off record + later linking
- Admin price override + reason
- Pricing rules CRUD + price estimation on wizard
- Customer saved consignees
- Better filters/search on shipments + customers lists
- Customer billing tab with invoice + history

### Phase 3: Automation and intelligence
- Notification rows on key events (even if sending is not wired)
- Problem queue derivation on home (recalc on changes)
- Better reports: destination performance, yard dwell time, rejection reasons
- Container utilization analytics
- Email templates + edge functions or external provider integration
- Role UI for managing staff users
- Bulk actions
- Searchable customer + shipment global search

### Phase 4: Scaling and polish
- Mobile friendliness perfection
- Virtualized or paginated large lists
- Performance (indexes, partial images, skeletons)
- Accessibility
- Error monitoring + better boundaries
- Admin export (CSV of shipments/payments)
- Audit log improvements / full history export
- Optional future payment gateway integration (keep current "record manually" UI)
- Optimistic UI, better loading states
- Multi-yard or multi-destination expansion prep

---

## 7. Technical Architecture Recommendation

**What should stay (current is good foundation):**
- Next.js 16 App Router + TS + Tailwind 4
- The Supabase SSR pattern in lib/supabase (server + client)
- Path alias `@/*`
- Strict TS
- Geist fonts (fine, or replace later)

**What should be added / created now:**
- Route groups ASAP:
  - `(marketing)/` — public + /track etc.
  - `(auth)/` — login, signup, forgot (shared between customer/staff or split)
  - `(customer)/` — protected by session + customer role
  - `(admin)/` — protected by session + staff/admin role (subdivide if wanted)
- Middleware that:
  - Refreshes session
  - Redirects unauthenticated from protected areas
  - Role-based redirects (staff landing in /admin, customer in /dashboard) or just let layout decide
- Server Actions for mutations (createShipment, verifyDocument, recordPayment, etc.)
- Shared UI primitives first (StatusBadge, EligibilityChecklist, AnglePhotoGrid, Timeline, DataTable wrapper if needed)
- Central constants for statuses, colors, angles, service types
- Supabase types generated + domain types on top
- Reusable form patterns: React Hook Form + Zod (add them)
- Layouts for each surface with proper sidebars/navs

**Patterns going forward:**
- Co-locate feature code (e.g. `app/(admin)/shipments/[id]/page.tsx` + `components/admin/shipment/VerifyDocButton.tsx`)
- Prefer server components for reads. Client only where interactivity (wizard, uploads, filters that feel instant).
- All domain mutations go through Server Actions that revalidate relevant paths.
- Business logic that is pure (health computation, eligibility) can live in `lib/shipping/health.ts` — also duplicate key safety rules as DB constraints/triggers where possible.
- Keep RLS as the source of truth for authorization. Never trust client.
- Storage: use upload with exact angle/type in path for easy listing. Signed URLs with limited expiry.
- Audit everything important via status_history + separate audit table later if needed.

**What to avoid:**
- Heavy client state stores early (Zustand/Redux) — URL + server state is enough for a long time.
- Custom auth on top of Supabase.
- Direct `fetch` to PostgREST bypassing the typed client.
- Premature component abstraction for things that will only exist in one place.

---

## 8. Front-End Plan

**Screen structure (post Phase 1/2):**
Marketing: Home, Services, Track (public form + result), FAQ, Contact.

Customer:
- Layout with minimal topbar (brand + account) + possibly a light sidebar or top nav: Dashboard, New Shipment, My Account.
- Dashboard: shipment list (card or table) with status chip, destination, last update. Quick actions prominent.
- New Shipment: multi-step form (use URL step or state, progress indicator). Each step its own server-action friendly component.
- Shipment Detail: rich layout with tabs or clean scannable sections: Overview, Documents (upload zone + verification badges), Photos (8-angle grid + upload per cell), Acknowledgments, Billing, History as a clean timeline.

Admin:
- Persistent left sidebar: Home, Customers, Shipments, Yard, Containers, Unidentified, Settings (visible only to admin).
- Home: KPI tiles + Problem Queue (clickable rows that filter the shipments list or deep link).
- Shipments list: powerful filters (status multi, destination, customer search, date range).
- Shipment detail rich: all customer sections + staff action panels (Verify/Reject, VIN check, price override if admin, record payment, manual status, eligibility checklist with "fix" anchors).
- Yard: list or grid of vehicles with the 7-check eligibility row. Destination filter on top. Multi-select + "Add to Container" action.
- Containers list + detail with manifest + "Add from yard" flow that shows why certain items are blocked.

**Navigation layout:**
- Marketing: simple horizontal nav.
- Customer: clean, higher trust, fewer items.
- Admin: dense left nav with icons. Desktop-first is acceptable; make responsive as phase 4.

**Design system primitives (build once, use everywhere):**
- StatusBadge (prop: status) — strict color map per spec.
- EligibilityChecklist (list of {label, passed, blocking}) with link action.
- AnglePhotoGrid (8 fixed, required vs missing).
- Timeline (status_history rows).
- DataTable (simple or tanstack later).
- FormField, FileUploadButton (with drag-drop later).
- Modal for confirmations + reason inputs.

**Mobile:**
Customer portal should be mobile competent early (booking on phone). Admin can be more desktop-oriented but side nav must collapse.

**Component org:**
- `components/ui/` — pure, status-independent
- `components/customer/`
- `components/admin/`
- `components/shared/` (for common logistics things)
- Feature folders co-located with pages when complex (e.g. `NewShipmentWizard/`)

---

## 9. Back-End/API Plan

Because it's Supabase + Next:
- "API" is mostly:
  - Direct PostgREST via typed Supabase client from server components/actions (preferred)
  - Server Actions (the write path)
  - A few Route Handlers only if needed for webhooks or public anon track that requires custom logic

Needed operations (examples):

Shipments:
- listForCustomer(user)
- listForStaff(filters)
- createDraft(data)
- getById(id) (RLS protects)
- advanceStatus(id, newStatus, note?)
- computeHealth(id)

Customers:
- staffList/search
- staffGetDetail + relations
- create/update

Track:
- publicTrackByNumber(number) — anon-safe, limited projection. Rate limit later.

Documents/Photos:
- upload (generate path + signed url if needed)
- verifyDocument(id, staffId, reason?)
- rejectDocument(...)

Payments:
- recordPayment(shipmentId or invoiceId, amount, type, ref, staffId)

Yard / Containers:
- listYardItems(destinationFilter)
- getContainerWithManifest(id)
- addShipmentsToContainer(containerId, shipmentIds) — transactional with health checks
- sealContainer(...)
- rollbackContainer(...) — admin-only, logs why, syncs children

Admin settings:
- list/update pricing_rules
- list/create staff users + role
- list/edit acknowledgment_templates

Reports:
- Simple aggregates: active count, yard count, loading containers, blocked problems count, month revenue (sum payments this month)

Security:
- Every write action must re-check role server-side (never rely on client).
- Use RLS for reads.
- Service role key only for rare admin bootstrap (creating staff users) or very carefully protected actions. Prefer using the anon key + user session + explicit security definer functions.

---

## 10. Immediate Next 10 Tasks (ordered by importance)

1. **Rename package, clean metadata + branding basics** — update package.json name to "haadi-shipping", fix globals.css body font, add logo placeholder or favicon intent. Commit.
2. **Set up .env.local locally + verify Supabase connection** — add real keys, create a tiny test connection page or just console a select on a placeholder table (or create the tables first — see 3).
3. **Create the core database schema in Supabase** (locally or the provisioned project) — enums + all 18 tables + security definer functions (`get_my_customer_id`, `is_staff`, `is_admin`) + RLS policies starter (customer can only read own, staff/admin broader). Generate types.
4. **Add core constants + types** — define the status enums, service types, photo angles, document types, health values as TS consts + Prisma-like if someone wants later, but for now simple.
5. **Create route group structure + middleware** — add `(marketing)`, `(auth)`, `(customer)`, `(admin)`. Implement middleware that requires auth for customer/admin areas and redirects. Add layout guards (e.g. admin layout checks staff role).
6. **Implement customer + staff authentication flows** — pages: /login (with role selector or after-login redirection), /signup (customer). Use Supabase. After login redirect customer to /(customer)/dashboard, staff to /(admin)/dashboard. Add password reset.
7. **Build shared StatusBadge + basic Timeline components** — used everywhere. Put in ui/.
8. **Marketing pages completion** — make /services, /faq real static/ simple content pages. Make /track a working public form (stub that calls the eventual publicTrack RPC or view; show nice loading/empty for now).
9. **First real domain slice: Simple end-to-end shipment creation by customer** — even a reduced 1- or 2-step form that writes a shipment (Draft), shipper, consignee, at least one vehicle. Confirm on dashboard list. Show status history. Staff can see it in shipments list.
10. **Staff basic shipment list + minimal detail + status advance action** — prove the loop. Bonus: simple eligibility stub in UI.

After these 10 you have a real vertical: customer signs up, books, staff sees, changes status, history is there. Foundation for everything else.

---

## 11. Build Plan — What to implement first, and how we'll do it step by step

**Right now the highest-leverage first step after the scaffold is Task #1–3 together (branding tidy + DB schema + auth skeleton).**

**Immediate recommended concrete first action (we will actually do it next):**
Implement a clean, project-named local DB schema in Supabase so we have real tables and RLS foundations. Then wire a tiny "create a test shipment" button behind customer auth.

That gives us:
- Real types
- Real RLS exercise
- Real confidence that the security model matches the spec
- Something we can build the wizard against

We'll proceed step by step:
1. Finish creating the full analysis (this document).
2. Create .orchids/orchids.json (required by environment rules) with proper startup command(s).
3. Start dev server in background.
4. Use ConfigurePreview so you see the current marketing page live.
5. Then immediately write the Supabase schema SQL and apply it (either via CLI or dashboard copy/paste). Commit the schema file.
6. Generate types.
7. Implement the first auth flow + a skeleton customer dashboard showing "no shipments yet" + a "New Shipment" button that writes minimal data.
8. Then task-by-task from the list above.

This is the correct order for shipping something real without painting yourself into a corner on auth/data.

---

**End of initial analysis pass. Ready to execute.**

Next command from user or auto: confirm and we start building Task 1+ (and/or the schema).
