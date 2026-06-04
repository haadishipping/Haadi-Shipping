-- Haadi Shipping — Core Database Schema
-- Run this in Supabase SQL editor (or psql) on your provisioned project.
-- Idempotent-ish: safe to re-apply carefully; uses IF NOT EXISTS where possible.
-- After applying, run: npx supabase gen types typescript --linked > types/supabase.ts (adjust for your workflow)

-- =================
-- ENUMS (critical for correctness)
-- =================

CREATE TYPE IF NOT EXISTS shipment_status AS ENUM (
  'draft',
  'dropped_off',
  'docs_pending',
  'title_verified',
  'ready_to_ship',
  'loaded',
  'shipped',
  'delivered'
);

CREATE TYPE IF NOT EXISTS container_status AS ENUM (
  'planning',
  'loading',
  'sealed',
  'shipped',
  'delivered'
);

CREATE TYPE IF NOT EXISTS doc_verification_status AS ENUM (
  'pending',
  'verified',
  'rejected'
);

CREATE TYPE IF NOT EXISTS photo_angle AS ENUM (
  'front',
  'back',
  'left',
  'right',
  'odometer',
  'vin_plate',
  'interior',
  'damage'
);

CREATE TYPE IF NOT EXISTS document_type AS ENUM (
  'title',
  'bill_of_sale',
  'id'
);

CREATE TYPE IF NOT EXISTS service_type AS ENUM (
  'roro',
  'container_share',
  'full_container'
);

CREATE TYPE IF NOT EXISTS staff_role AS ENUM (
  'staff',
  'admin'
);

CREATE TYPE IF NOT EXISTS health_status AS ENUM (
  'blocked',
  'incomplete',
  'ready'
);

-- =================
-- BASE TABLES
-- =================

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE REFERENCES auth.users (id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  country TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE REFERENCES auth.users (id) ON DELETE SET NULL,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role staff_role NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Reusable consignees that a customer can save for future shipments
CREATE TABLE IF NOT EXISTS saved_consignees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT NOT NULL,
  id_number TEXT,
  country TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_number TEXT UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE RESTRICT,
  destination TEXT NOT NULL,
  service_type service_type NOT NULL,
  status shipment_status NOT NULL DEFAULT 'draft',
  health health_status NOT NULL DEFAULT 'incomplete',
  current_container_id UUID, -- circular handled via FK later
  estimated_price NUMERIC(12,2),
  final_price NUMERIC(12,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shipper_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL UNIQUE REFERENCES shipments (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS consignee_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL UNIQUE REFERENCES shipments (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT NOT NULL,
  id_number TEXT
);

CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  year INT,
  make TEXT,
  model TEXT,
  vin TEXT,
  color TEXT,
  value NUMERIC(12,2)
);

CREATE TABLE IF NOT EXISTS goods_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  value NUMERIC(12,2)
);

CREATE TABLE IF NOT EXISTS unidentified_dropoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  temp_code TEXT NOT NULL UNIQUE,
  description TEXT,
  destination TEXT,
  dropped_at TIMESTAMPTZ DEFAULT now(),
  linked_shipment_id UUID REFERENCES shipments (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  type document_type NOT NULL,
  storage_path TEXT NOT NULL,
  status doc_verification_status NOT NULL DEFAULT 'pending',
  verified_by UUID REFERENCES staff (id),
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  angle photo_angle NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_by UUID REFERENCES staff (id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shipment_id, angle)
);

CREATE TABLE IF NOT EXISTS acknowledgments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  signed BOOLEAN NOT NULL DEFAULT false,
  signed_at TIMESTAMPTZ,
  signed_by_customer_id UUID REFERENCES customers (id)
);

CREATE TABLE IF NOT EXISTS status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity TEXT NOT NULL CHECK (entity IN ('shipment','container')),
  entity_id UUID NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID, -- can resolve to staff or customer via different tables or use text tag
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pricing_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination TEXT NOT NULL,
  service_type service_type NOT NULL,
  base_price NUMERIC(12,2) NOT NULL,
  per_vehicle_price NUMERIC(12,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (destination, service_type)
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID UNIQUE REFERENCES shipments (id) ON DELETE CASCADE,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID REFERENCES shipments (id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices (id) ON DELETE SET NULL,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL, -- 'cash' | 'wire' | 'check' | 'other'
  reference TEXT,
  recorded_by UUID REFERENCES staff (id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS containers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  container_number TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('20ft','40ft','40ft HC')),
  destination TEXT NOT NULL,
  status container_status NOT NULL DEFAULT 'planning',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Link table manifest
ALTER TABLE shipments
  ADD CONSTRAINT shipments_current_container_fk
  FOREIGN KEY (current_container_id) REFERENCES containers (id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS container_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  container_id UUID NOT NULL REFERENCES containers (id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  shipment_id UUID REFERENCES shipments (id) ON DELETE SET NULL,
  performed_by UUID REFERENCES staff (id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =================
-- INDEXES (performance on operational lists/filters)
-- =================

CREATE INDEX IF NOT EXISTS idx_shipments_customer ON shipments (customer_id);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments (status);
CREATE INDEX IF NOT EXISTS idx_shipments_destination ON shipments (destination);
CREATE INDEX IF NOT EXISTS idx_shipments_container ON shipments (current_container_id);
CREATE INDEX IF NOT EXISTS idx_documents_shipment ON documents (shipment_id);
CREATE INDEX IF NOT EXISTS idx_photos_shipment ON photos (shipment_id);
CREATE INDEX IF NOT EXISTS idx_payments_shipment ON payments (shipment_id);
CREATE INDEX IF NOT EXISTS idx_status_history_entity ON status_history (entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_yard_ready_filter ON shipments (status, health, destination);

-- =================
-- SECURITY DEFINER HELPERS (RLS foundation)
-- =================

CREATE OR REPLACE FUNCTION get_my_customer_id()
RETURNS UUID
LANGUAGE sql STABLE
AS $$
  SELECT id FROM customers WHERE auth_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM staff WHERE auth_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM staff WHERE auth_id = auth.uid() AND role = 'admin'
  );
$$;

-- =================
-- ROW LEVEL SECURITY (start conservative)
-- =================

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipper_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE consignee_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE unidentified_dropoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE acknowledgments ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE container_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_consignees ENABLE ROW LEVEL SECURITY;

-- Customers: only their own rows + their shipments / related objects
CREATE POLICY "customers_own" ON customers
  FOR SELECT USING (auth_id = auth.uid());

CREATE POLICY "customers_update_own" ON customers
  FOR UPDATE USING (auth_id = auth.uid());

-- Staff (including admin): read all core operational tables (individual table policies)
CREATE POLICY "staff_read_all_shipments" ON shipments FOR SELECT USING (is_staff());
CREATE POLICY "staff_write_shipments" ON shipments FOR ALL USING (is_staff());

-- Example: customer can only see their own shipment
CREATE POLICY "customer_own_shipments" ON shipments
  FOR SELECT USING (customer_id = get_my_customer_id());

-- Admin only policies examples
CREATE POLICY "admin_modify_pricing" ON pricing_rules
  FOR ALL USING (is_admin());

-- Documents: customers read only their shipment's, staff can read/write all
CREATE POLICY "docs_customer_read" ON documents
  FOR SELECT USING (
    shipment_id IN (SELECT id FROM shipments WHERE customer_id = get_my_customer_id())
  );

CREATE POLICY "docs_staff_crud" ON documents
  FOR ALL USING (is_staff());

-- Similar for photos, vehicles, goods, etc. (pattern established)
CREATE POLICY "customer_read_own_related" ON vehicles FOR SELECT USING (
  shipment_id IN (SELECT id FROM shipments WHERE customer_id = get_my_customer_id())
);
CREATE POLICY "staff_all_vehicles" ON vehicles FOR ALL USING (is_staff());

-- Storage policies are set in the Supabase dashboard Storage UI or via SQL on storage.objects (advanced).
-- Recommended manual setup:
--   Bucket "vehicle_photos": private. Allow upload for authenticated.
--   Policy examples (approximate): customers can insert/read paths containing their shipment_id or customer folders; staff reads everything.
--   Bucket "documents": private. Customer read/write own. Staff full.

COMMENT ON SCHEMA public IS 'Haadi Shipping core schema v1 — apply once, then generate TypeScript types.';

-- =================
-- SEED HELPERS (optional — run manually in dev)
-- =================
-- After creating your first staff user via Supabase Auth UI or insert below (use after creating the auth user):
-- INSERT INTO staff (auth_id, email, name, role) VALUES ('<auth.users.id>', 'ops@haadi.example', 'Ops Manager', 'admin');

-- For pricing example
-- INSERT INTO pricing_rules (destination, service_type, base_price, per_vehicle_price)
-- VALUES ('Lagos', 'roro', 1850, 1200)
-- ON CONFLICT (destination, service_type) DO NOTHING;
