-- Haadi Shipping: Core tables for shipment tracking + AI-powered email/SMS marketing agent
-- Idempotent friendly (IF NOT EXISTS + careful upserts)
-- Run this SQL against your Supabase project's SQL Editor (or via local supabase db push after linking).

-- 1) Shippers (individuals/consignees who are subscribed to receive updates)
-- Public marketing registration creates these -- no password required for basic subscription
create table if not exists public.shippers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  phone text,
  full_name text not null,
  preferred_language text default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.shippers is 'Recipients/consignees registered to receive AI-generated shipment status updates via email + SMS.';

-- 2) Shipments (created by admin bulk upload or booking flows)
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  reference_number text unique not null,              -- e.g. HA-2026-0042 - authoritative for lookup
  customer_id uuid references public.customers(id) on delete set null,  -- optional: the booking account holder (for full customers)
  shipper_id uuid references public.shippers(id) on delete set null,     -- direct link to subscribed shipper if known at import time
  status text not null default 'booked',               -- booked, received_yard, in_transit, arrived_port, out_for_delivery, delivered, exception, cancelled
  carrier text,                                        -- e.g. "Hapag-Lloyd", "Maersk", "Shippo-test"
  carrier_tracking_number text,
  origin_city text,
  destination_city text not null,
  vessel text,
  container_number text,
  latest_eta timestamptz,
  current_location text,
  last_checked_at timestamptz,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shipments_reference_number_idx on public.shipments(reference_number);
create index if not exists shipments_shipper_id_idx on public.shipments(shipper_id);
create index if not exists shipments_customer_id_idx on public.shipments(customer_id);

comment on table public.shipments is 'All booked or tracked ocean shipments. Reference number is the master searchable identifier for public+marketing flows.';

-- 3) Shipment subscriptions — The marketing "AI agent" enrollment for SMS + Email updates
-- A shipper subscribes by ref_number (public form) or admin on behalf
create table if not exists public.shipment_subscriptions (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  shipper_id uuid not null references public.shippers(id) on delete cascade,
  subscribed_at timestamptz not null default now(),
  subscription_type text not null default 'per_day',   -- per_day | weekly_cap
  is_active boolean not null default true,
  paid_until timestamptz,                              -- when the pre-paid update service expires (calculated from Stripe charge)
  stripe_payment_intent_id text,
  stripe_checkout_session_id text,
  notes text,                                          -- e.g. "registered via public form" or "admin bulk"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shipment_id, shipper_id)
);

create index if not exists shipment_subscriptions_shipment_id_idx on public.shipment_subscriptions(shipment_id);
create index if not exists shipment_subscriptions_shipper_id_idx on public.shipment_subscriptions(shipper_id);
create index if not exists shipment_subscriptions_active_idx on public.shipment_subscriptions(is_active) where is_active = true;

comment on table public.shipment_subscriptions is 'Marketing subscription enrollment: a shipper gets conversational AI updates for this shipment for the paid period.';

-- 4) shipment_updates — append-only snapshots of carrier data + status we generated from the API sync
create table if not exists public.shipment_updates (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  status text,
  status_detail text,
  location text,
  eta timestamptz,
  raw jsonb,
  fetched_at timestamptz not null default now()
);

create index if not exists shipment_updates_shipment_id_idx on public.shipment_updates(shipment_id);
create index if not exists shipment_updates_fetched_at_idx on public.shipment_updates(fetched_at desc);

comment on table public.shipment_updates is 'Polled snapshots from carrier API (Shippo/EasyPost). Used as source of truth for AI message content.';

-- 5) communications — audit log of all actual messages sent to the shipper (email + sms)
create table if not exists public.communications (
  id uuid primary key default gen_random_uuid(),
  shipment_subscription_id uuid not null references public.shipment_subscriptions(id) on delete cascade,
  channel text not null check (channel in ('email','sms')),
  subject text,                                        -- email only
  body text not null,                                  -- the final rendered AI text (or fallback)
  status text not null default 'pending',              -- pending | sent | failed
  provider_message_id text,                            -- Postmark MessageID or Twilio SID
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists communications_subscription_idx on public.communications(shipment_subscription_id);
create index if not exists communications_channel_idx on public.communications(channel);
create index if not exists communications_status_idx on public.communications(status);

comment on table public.communications is 'Log of emails and SMSes actually delivered by the AI agent for update marketing.';

-- 6) payments — record money taken for the update service via Stripe
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  shipment_subscription_id uuid references public.shipment_subscriptions(id) on delete set null,
  shipper_id uuid references public.shippers(id) on delete set null,
  stripe_payment_intent text,
  amount_cents integer not null,
  currency text default 'usd',
  status text default 'succeeded',
  description text,
  period_start timestamptz,
  period_end timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists payments_subscription_idx on public.payments(shipment_subscription_id);
create index if not exists payments_shipper_idx on public.payments(shipper_id);

comment on table public.payments is 'Stripe payment records for the update-subscriptions. 50c per shipment per day (or weekly caps).';

-- Enable RLS minimally — tighten as needed in production
-- (We keep permissive for dev start; production would enable and add policies)
alter table public.shippers enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_subscriptions enable row level security;
alter table public.shipment_updates enable row level security;
alter table public.communications enable row level security;
alter table public.payments enable row level security;

-- Basic RLS policy notes (adapt as requirements grow):
-- - Public can insert into shippers + subscriptions via server action (with care)
-- - Customers can only see own bookings/shipments/subscriptions where linked via auth
-- - Staff & admin can CRUD everything (enforced in middleware + server action role checks)
-- Recommend doing a more complete set of policies with USING ( auth.uid() in ... ) etc.

-- Helpful view / functions may be added later (e.g. active_subscriptions_for_updates)

-- Optional helper to keep updated_at fresh (can invoke via trigger in prod)
-- For now keep simple so admin scripts or our server actions explicitly SET updated_at = now().

-- Done.