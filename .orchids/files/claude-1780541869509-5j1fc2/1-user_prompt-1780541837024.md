# Haadi Shipping — Web Platform Spec

Shipping operations platform for moving vehicles and goods between the U.S. and Africa. Two web surfaces: a **customer portal** and an **admin/staff dashboard**. Backend is Supabase (Postgres + Auth + Storage).

---

## Brand & Tone
- Logistics company, real cargo (cars, motorcycles, household goods) shipped in ocean containers.
- Trustworthy, operational, no fluff. Think a cleaner FedEx — clear status, photos, paperwork.
- Suggested palette: deep navy + warm orange accent + neutral grays. White cards on light gray background.

---

## Public Marketing Pages (unauthenticated)
- **Home** — hero ("Ship your vehicle from the U.S. to Africa"), how-it-works (3 steps: book → drop off → track), pricing teaser, CTA to sign up.
- **Services** — vehicles, motorcycles, household goods, container sharing.
- **Track** — public tracking form: enter shipment number → show status timeline + container/vessel info (no auth).
- **FAQ** — shipping times, required docs (title, ID), payment, customs.
- **Contact** — form + office address + phone.

---

## Customer Portal (authenticated — email/password via Supabase Auth)

### Dashboard
- List of customer's shipments with status chip, destination, last update.
- Quick actions: "New Shipment", "Upload Docs", "Make Payment".

### New Shipment Wizard (5 steps)
1. **Shipper info** — name, phone, address (defaults to customer profile).
2. **Consignee info** — recipient in destination country (name, phone, address, ID).
3. **Goods** — add vehicles (year/make/model/VIN/color) and/or household items (description, quantity, value).
4. **Destination & service** — port of discharge, service type (RoRo / container share / full container).
5. **Review & submit** — price estimate, terms acknowledgment, submit → status = Draft.

### Shipment Detail
- Header: shipment #, status, destination, ETA.
- Tabs/sections:
  - **Overview** — shipper, consignee, goods list.
  - **Documents** — upload title, bill of sale, ID; see verification status (pending/verified/rejected with reason).
  - **Photos** — gallery of vehicle photos by angle (front, back, left, right, odometer, VIN plate, interior, damage).
  - **Acknowledgments** — terms to sign (e.g., "I confirm this vehicle is not stolen").
  - **Billing** — invoice line items, amount due, payment history, "Pay now" button.
  - **History** — chronological status changes with timestamps and notes.

### Account
- Profile (name, phone, address, country).
- Saved consignees (reusable across shipments).
- Password reset, sign out.

---

## Admin Dashboard (authenticated — staff/admin roles)

### Home
- KPI tiles: active shipments, items in yard, containers loading, problems flagged, revenue this month.
- Problem queue (tappable → filtered list): rejected docs, VIN mismatches, unpaid balances, stuck shipments.
- Quick actions: new customer, new shipment, new container.

### Customers
- List, search, filter. Row: name, # shipments, balance owed.
- Detail: profile, shipment history, payment history, notes.
- Create / edit.

### Shipments
- List with filters (status, destination, customer, date range).
- Detail: same data as customer view PLUS staff actions:
  - Verify / reject documents (with reason).
  - Verify VIN against title (flag mismatch).
  - Upload photos by angle.
  - Record payment (amount, type, reference).
  - Override price (admin only, requires reason).
  - Advance status manually OR one-tap "Ready to Ship" when all checks pass.
- **Status flow**: Draft → Dropped Off → Docs Pending → Title Verified → Ready to Ship → Loaded → Shipped → Delivered.
- **Health computation**:
  - BLOCKED: any rejected doc or VIN mismatch.
  - INCOMPLETE: missing/unverified docs, VIN not verified, photos missing, unpaid balance.
  - READY: all checks pass.

### Yard Queue
- All physically dropped-off items not yet loaded.
- Eligibility checklist per row: docs ✓, VIN ✓, photos ✓, title ✓, payment ✓, status ✓.
- Filter by destination. Multi-select to add to a container.

### Containers
- List with status chip.
- Detail: container #, type (20ft / 40ft / 40ft HC), destination, capacity used, list of shipments inside.
- Add shipments — shows all yard items matching destination; ready items selectable; not-ready items shown with blocking reason + tap to fix.
- Capacity limits enforced, type restrictions (e.g., no oversized in 20ft).
- **Container status flow**: Planning → Loading → Sealed → Shipped → Delivered.
- Admin-only rollback (requires reason) — syncs underlying shipment statuses.

### Unidentified Drop-offs
- Sometimes a vehicle arrives without a booked shipment. Staff records it with a temp code.
- Later: link to an existing shipment (copies drop-off data, auto-advances status to Dropped Off).

### Settings
- Pricing rules (per destination, per service type).
- Staff users & roles (staff / admin).
- Acknowledgment templates.

---

## Data Model (Supabase / Postgres)

**18 tables** — names indicate purpose:
`customers`, `staff`, `shipments`, `shipper_info`, `consignee_info`, `vehicles`, `goods_items`, `unidentified_dropoffs`, `documents`, `photos`, `acknowledgments`, `status_history`, `pricing_rules`, `invoices`, `payments`, `containers`, `container_events`.

### Auth & RLS
- **Customers**: Supabase Auth (email/password). `customers.auth_id` → `auth.users`. RLS: customers see only their own data via `get_my_customer_id()`.
- **Staff**: Supabase Auth (email/password). `staff.auth_id` + `staff.email` → `auth.users`. RLS via `is_staff()` / `is_admin()` helpers.
- **Anonymous**: zero access except public tracking lookup by shipment number.
- All 18 tables have RLS enabled.

### Storage
- Bucket: `vehicle_photos` (uploaded by angle type).
- Bucket: `documents` (titles, IDs, bills of sale — customer-private).

---

## Key UX Patterns
- **Status chips** with consistent colors: gray (draft), blue (in progress), amber (action needed), green (ready/delivered), red (blocked).
- **Eligibility checklists** with check/x icons — quick visual scan.
- **Tap-to-fix**: any blocking item links directly to the section that resolves it.
- **One-tap advance** when all preconditions pass (don't make staff click through five screens).
- **Photo galleries** with angle labels — required angles shown as placeholders if missing.
- **Audit trail** visible on every shipment (who changed what, when).

---

## Out of Scope for This Build
- The iOS staff field app (already built separately in SwiftUI).
- Live email/SMS notifications (table exists, no sending wired yet).
- Online payment gateway (record payments manually for now).
- Real signature capture (acknowledgments just mark as signed).
- VIN OCR scanning.

---

## Tech Preferences
- **Framework**: Next.js (App Router) + TypeScript.
- **Styling**: Tailwind CSS.
- **Backend**: Supabase (already provisioned).
- **Auth**: Supabase Auth.
- **Hosting**: Vercel.
- **State**: Server components where possible; client components for interactive forms.
