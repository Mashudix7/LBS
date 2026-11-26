-- Lapak Besi Sania - Initial PostgreSQL Schema for Supabase
-- Run this in the Supabase SQL Editor or via Supabase CLI migrations

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'family' CHECK (role IN ('owner', 'family')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Materials catalog (optional default_price for auto-fill; always editable per transaction)
CREATE TABLE IF NOT EXISTS public.materials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  default_price BIGINT DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT materials_name_unique UNIQUE (name)
);

CREATE INDEX IF NOT EXISTS idx_materials_active ON public.materials(is_active);

-- 3. Daily sequence table for atomic, race-free transaction numbers (PB-DDMMYY-XXX)
CREATE TABLE IF NOT EXISTS public.daily_tx_sequences (
  tx_date DATE PRIMARY KEY,
  last_seq INTEGER NOT NULL DEFAULT 0
);

-- 4. Transactions header table
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_number TEXT NOT NULL UNIQUE,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_weight NUMERIC(12, 3) NOT NULL CHECK (total_weight > 0),
  total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
  total_items INTEGER NOT NULL CHECK (total_items > 0),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided')),
  void_reason TEXT,
  voided_at TIMESTAMPTZ,
  voided_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_number ON public.transactions(transaction_number);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(status);

-- 5. Transaction items table
CREATE TABLE IF NOT EXISTS public.transaction_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  material_id UUID REFERENCES public.materials(id) ON DELETE SET NULL,
  material_name_snapshot TEXT NOT NULL,
  weight NUMERIC(12, 3) NOT NULL CHECK (weight > 0),
  price_per_kg BIGINT NOT NULL CHECK (price_per_kg > 0),
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transaction_items_tx_id ON public.transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_material_name ON public.transaction_items(material_name_snapshot);

-- 6. App Settings table (single-row configuration)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'LAPAK BESI SANIA',
  receipt_footer_1 TEXT NOT NULL DEFAULT 'Terima kasih telah bertransaksi di Lapak Besi Sania.',
  receipt_footer_2 TEXT NOT NULL DEFAULT 'Semoga puas dengan pelayanan kami.',
  receipt_footer_3 TEXT NOT NULL DEFAULT 'Kami tunggu kedatangan Anda kembali.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 7. Seed default materials
INSERT INTO public.materials (name, default_price, is_active) VALUES
  ('Besi', 0, TRUE),
  ('Besi Campur', 0, TRUE),
  ('Besi Cor', 0, TRUE),
  ('Tembaga', 0, TRUE),
  ('Aluminium', 0, TRUE),
  ('Kuningan', 0, TRUE),
  ('Kabel', 0, TRUE),
  ('Aki', 0, TRUE)
ON CONFLICT (name) DO NOTHING;

-- 8. Atomic RPC to save a transaction, calculate totals server-side, and generate unique transaction_number
CREATE OR REPLACE FUNCTION public.save_purchase_transaction(
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_local_date DATE := (v_now AT TIME ZONE 'Asia/Jakarta')::DATE;
  v_seq INTEGER;
  v_tx_number TEXT;
  v_tx_id UUID;
  v_total_weight NUMERIC(12, 3) := 0;
  v_total_amount BIGINT := 0;
  v_total_items INTEGER := 0;
  v_item JSONB;
  v_weight NUMERIC(12, 3);
  v_price BIGINT;
  v_subtotal BIGINT;
  v_material_id UUID;
  v_material_name TEXT;
  v_items_out JSONB := '[]'::JSONB;
  v_inserted_item JSONB;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Transaksi harus memiliki minimal 1 barang';
  END IF;

  -- Atomic daily sequence increment
  INSERT INTO public.daily_tx_sequences (tx_date, last_seq)
  VALUES (v_local_date, 1)
  ON CONFLICT (tx_date) DO UPDATE
    SET last_seq = daily_tx_sequences.last_seq + 1
  RETURNING last_seq INTO v_seq;

  v_tx_number := 'PB-' || TO_CHAR(v_local_date, 'DDMMYY') || '-' || LPAD(v_seq::TEXT, 3, '0');

  -- Validate and compute server-side totals
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_weight := (v_item->>'weight')::NUMERIC(12, 3);
    v_price := (v_item->>'price_per_kg')::BIGINT;
    v_material_name := TRIM(v_item->>'material_name');
    v_material_id := NULLIF(v_item->>'material_id', '')::UUID;

    IF v_material_name IS NULL OR v_material_name = '' THEN
      RAISE EXCEPTION 'Nama barang tidak boleh kosong';
    END IF;
    IF v_weight IS NULL OR v_weight <= 0 THEN
      RAISE EXCEPTION 'Berat barang harus lebih dari 0';
    END IF;
    IF v_price IS NULL OR v_price <= 0 THEN
      RAISE EXCEPTION 'Harga per kg harus lebih dari 0';
    END IF;

    v_subtotal := ROUND(v_weight * v_price)::BIGINT;
    v_total_weight := v_total_weight + v_weight;
    v_total_amount := v_total_amount + v_subtotal;
    v_total_items := v_total_items + 1;
  END LOOP;

  -- Insert transaction header
  INSERT INTO public.transactions (
    transaction_number,
    transaction_date,
    total_weight,
    total_amount,
    total_items,
    status,
    created_by
  )
  VALUES (
    v_tx_number,
    v_now,
    v_total_weight,
    v_total_amount,
    v_total_items,
    'completed',
    auth.uid()
  )
  RETURNING id INTO v_tx_id;

  -- Insert transaction items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_weight := (v_item->>'weight')::NUMERIC(12, 3);
    v_price := (v_item->>'price_per_kg')::BIGINT;
    v_material_name := TRIM(v_item->>'material_name');
    v_material_id := NULLIF(v_item->>'material_id', '')::UUID;
    v_subtotal := ROUND(v_weight * v_price)::BIGINT;

    INSERT INTO public.transaction_items (
      transaction_id,
      material_id,
      material_name_snapshot,
      weight,
      price_per_kg,
      subtotal
    )
    VALUES (
      v_tx_id,
      v_material_id,
      v_material_name,
      v_weight,
      v_price,
      v_subtotal
    )
    RETURNING jsonb_build_object(
      'id', id,
      'transaction_id', transaction_id,
      'material_id', material_id,
      'material_name_snapshot', material_name_snapshot,
      'weight', weight,
      'price_per_kg', price_per_kg,
      'subtotal', subtotal,
      'created_at', created_at
    ) INTO v_inserted_item;

    v_items_out := v_items_out || v_inserted_item;
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_tx_id,
    'transaction_number', v_tx_number,
    'transaction_date', v_now,
    'total_weight', v_total_weight,
    'total_amount', v_total_amount,
    'total_items', v_total_items,
    'status', 'completed',
    'created_by', auth.uid(),
    'created_at', v_now,
    'items', v_items_out
  );
END;
$$;

-- 9. Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'family')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 10. Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_tx_sequences ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is owner
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'owner'
  );
$$;

-- Profiles policies
CREATE POLICY "Allow read profiles"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow update profiles"
  ON public.profiles FOR UPDATE
  TO anon, authenticated
  USING (TRUE);

-- Materials policies
CREATE POLICY "Allow read materials"
  ON public.materials FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow insert materials"
  ON public.materials FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Allow update materials"
  ON public.materials FOR UPDATE
  TO anon, authenticated
  USING (TRUE);

-- Transactions policies (no silent DELETE allowed!)
CREATE POLICY "Allow read transactions"
  ON public.transactions FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow insert transactions"
  ON public.transactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Allow void transactions"
  ON public.transactions FOR UPDATE
  TO anon, authenticated
  USING (TRUE);

-- Transaction items policies
CREATE POLICY "Allow read transaction items"
  ON public.transaction_items FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow insert transaction items"
  ON public.transaction_items FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

-- App settings policies
CREATE POLICY "Allow read settings"
  ON public.app_settings FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow update settings"
  ON public.app_settings FOR UPDATE
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Allow insert settings"
  ON public.app_settings FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);
