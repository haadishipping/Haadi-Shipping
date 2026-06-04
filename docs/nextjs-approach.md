# Haadi Shipping — Next.js Approach Document

This document captures the approach, conventions, and critical gotchas for developing in **this** Next.js project (Next 16.2.7 with the Stock React 19 + App Router setup provided by the environment).

**MANDATORY RULE (from AGENTS.md):**
Before writing, editing, or adding any code that touches routing, layouts, data fetching, mutations, config, auth patterns, etc., **read the up-to-date bundled docs first** at:
`node_modules/next/dist/docs/01-app/...`

These docs are installed with the versioned `next` package so you never rely on stale training data.

## 1. High-Level Stack

- **Router**: App Router exclusively (`app/` directory). No `pages/` dir usage.
- **React**: 19 (latest patterns).
- **Framework version-specific**: This is a non-standard "Next.js you don't know" per the repo AGENTS.md note. Pay attention to adapters, edge notes, PPR etc. where relevant. Always reference the local docs.
- **Auth**: Supabase (SSR package `@supabase/ssr`) + password logins (no magic links in UI).
- **Styling**: Tailwind CSS v4 (via `@tailwindcss/postcss`).
- **Language**: TypeScript strict.
- **Data / DB**: Supabase Postgres. Manual typed `Database` interface at `types/supabase.ts` (regenerate later via Supabase CLI when possible).
- **API surface**: Prefer Server Components + Server Actions (`'use server'`) for mutations/forms. Use Route Handlers (`route.ts`) sparingly for external webhooks.

## 2. File & Folder Conventions (App Router)

Follow the patterns from `node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`:

- `app/layout.tsx`: Root layout (already contains shared marketing nav + metadata).
- `app/[segment]/page.tsx`: A route page.
- `app/[group]/layout.tsx`: Section layouts (we use `/admin/layout.tsx` + `/customer/layout.tsx`).
- Route Groups: Use `(marketing)` style when needed to group without URL change.
- Private folders (`_components`, `_lib`) can be used inside `app` or outside for colocation.
- Colocate non-route files inside segments safely (they don't become routable until a page/route exists).
- `lib/` and `types/` live outside app — standard project-root organization (matching "Store project files outside of app").

Public marketing pages live at top level:
- `/`, `/services`, `/track`, `/faq`, `/contact`, and auth pages.

Protected:
- `/customer/*`
- `/admin/*` (role guarded)

## 3. Authentication & Sessions (App Router + Supabase SSR)

Follow the guidance in `node_modules/next/dist/docs/01-app/02-guides/authentication.md`:

- Forms submit directly via `<form action={serverAction}>`.
- Use client components for pending/UI states + `useTransition` (already in current login/signup).
- The recommended pattern here is Server Action (`'use server'`) + `createServerClient`:
  - `lib/supabase/server.ts` (server/client creation)
  - `lib/supabase/client.ts` (browser client)
- Middleware (`middleware.ts`) refreshes sessions **for every request** using `createServerClient` and sets cookie response. This is the correct SSR pattern.
- **Never** expose `SUPABASE_SERVICE_ROLE_KEY` to browser.
- After sign-up/login/password flows: role-based redirects (staff/admin → /admin , customer → /customer).
- Staff role lives in separate `staff` table; customers in `customers` table. Middleware and actions enforce via Supabase queries.

Existing helpers (see `lib/auth/actions.ts`):
- `signUpCustomer`, `signIn`, `signOut`, `getCurrentUser`, `getCurrentUserRole`
- `requireCustomer`, `requireStaffOrAdmin`
- Password reset helpers (use `resetPasswordForEmail` + `/reset-password` page flow)

## 4. Data Fetching, Mutations & Caching

(Relevant docs to always cross-check before changes)
- Mutating data: Server Actions (preferred for forms).
- Data fetching: async Server Components can `await` Supabase directly.
- Revalidate paths when admin uploads shipments or when system processes updates.
- Route segment config (revalidate, dynamic, etc.) can be set per route or layout as needed.

## 5. Environment Variables

- `.env.local.example` is the source of truth for what keys are required.
- Document every secret inline (Supabase, OpenAI, Postmark, Twilio, Stripe, ONE carrier: Shippo/EasyPost).
- **Never hard-code keys**. Client-exposed use `NEXT_PUBLIC_*`.
- For local real secrets use `.env.local` (tracked here only for this dev workflow).

## 6. AI Agent Development in Next.js (Meta)

See `node_modules/next/dist/docs/01-app/02-guides/ai-agents.md`:
- The presence of `AGENTS.md` + `CLAUDE.md` (which references it) is the mechanism that forces models like us to read `node_modules/next/dist/docs/` instead of old knowledge.
- Keep `AGENTS.md` untouched in its BEGIN/END block.
- Any local instructions for future agents go outside the Next-managed block in CLAUDE.md/AGENTS.md.

## 7. Project-Specific Patterns & Extensions

For **this** Haadi Shipping AI agent build:

- Extend types/supabase.ts manually for new tables (shipments, shipment_subscriptions, shipment_updates, comms_log, payments, etc.) until `supabase gen types` can run.
- Protect any new pages by adding checks to middleware or using the existing `require*` helpers.
- Prefer neutral clean design matching existing marketing (bg-white, neutral palette, rounded-xl, font-semibold tracking-tight).
- Bulk upload flows (admin): a simple CSV textarea + parse on server or small client JS, post via Server Action.
- AI generation: server-only. Use OpenAI for crafting human-sounding shipment status messages. Never leak the key.
- Carrier sync: Use the real API SDK only from one of (Shippo or EasyPost) — behind schedule/cron (or on-demand admin button in practice; can use API route).
- Mail / SMS: Postmark (transactional + optional broadcast) and Twilio SMS. Idempotent attempts logged in DB tables so you can re-send safely.
- Payment: Stripe Checkout for subscriptions ($0.50/shipment-per-day, weekly cap) + webhooks to record paid periods, set `subscription_active_until`.
- Error UX: Consistent red/green banners like on signup/login. Graceful handling.
- Production notes (keep in .env comments): domain allow-list for Postmark, Twilio verify, Stripe webhook secrets, rate limits recommended.

## 8. Running the App

See package.json:
- dev: `npm run dev` or `next dev`
- build: `npm run build`
- start (production preview): `npm run start`

After any installs or big changes, **reproduce the exact command** and run build to verify per task instructions.

## 9. How to extend later

1. Always: `cat node_modules/next/dist/docs/01-app/... | head -N` for the section.
2. Add tables via SQL scripts placed in `sql/` or `supabase/migrations/`.
3. Update `types/supabase.ts`.
4. Add protected routes behind middleware or the action guards.
5. Add new public facing marketing subscription form(s) without login — tie into subscription flow + Stripe.
6. For cron-like AI batch updater: a protected admin POST route or an external trigger (Vercel cron, Supabase edge function caller).

Keep commits focused. Track everything in flat SQL + clear README updates.

---

**Next action after this doc**: Implement full DB schema + all subscription + update agent flows using the existing auth foundation.

(End of approach document)