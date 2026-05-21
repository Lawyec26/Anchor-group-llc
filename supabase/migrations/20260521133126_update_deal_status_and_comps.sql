/*
  # Update Deal Status Values and Comps Schema

  ## Changes
  1. Drop old status CHECK constraint on deals table and add new one
     - Old values: draft, active, under_contract, closed, expired
     - New values: submitted, matched, under_contract, closed
  2. Migrate existing data: draft/active → submitted, expired → closed
  3. Add deal_comps table for individual comp entries (replaces text field)
  4. Create Supabase Storage bucket for deal photos
  5. Update deal_photos to support actual file uploads (storage path field)

  ## Security
  - RLS enabled on deal_comps
  - Wholesalers can manage their own comps
  - Buyers/admin can view comps on active deals
*/

-- Step 1: Update existing status values before changing constraint
UPDATE deals SET status = 'submitted' WHERE status IN ('draft', 'active');
UPDATE deals SET status = 'closed' WHERE status = 'expired';

-- Step 2: Drop old constraint and add new one
ALTER TABLE deals DROP CONSTRAINT IF EXISTS deals_status_check;
ALTER TABLE deals ADD CONSTRAINT deals_status_check 
  CHECK (status IN ('submitted', 'matched', 'under_contract', 'closed'));

-- Step 3: Create deal_comps table for structured comp entries
CREATE TABLE IF NOT EXISTS deal_comps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  address text NOT NULL DEFAULT '',
  sale_price numeric(12,2) NOT NULL DEFAULT 0,
  sqft integer,
  sold_date date,
  notes text DEFAULT '',
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deal_comps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Wholesalers can manage own deal comps"
  ON deal_comps FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.wholesaler_id = auth.uid()
    )
  );

CREATE POLICY "Wholesalers can view own deal comps"
  ON deal_comps FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.wholesaler_id = auth.uid()
    )
  );

CREATE POLICY "Buyers can view comps on active deals"
  ON deal_comps FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.status IN ('submitted', 'matched')
    )
  );

CREATE POLICY "Wholesalers can update own deal comps"
  ON deal_comps FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.wholesaler_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.wholesaler_id = auth.uid()
    )
  );

CREATE POLICY "Wholesalers can delete own deal comps"
  ON deal_comps FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM deals
      WHERE deals.id = deal_comps.deal_id
      AND deals.wholesaler_id = auth.uid()
    )
  );

-- Step 4: Add storage_path to deal_photos for actual file uploads
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'deal_photos' AND column_name = 'storage_path'
  ) THEN
    ALTER TABLE deal_photos ADD COLUMN storage_path text;
  END IF;
END $$;

-- Step 5: Update deal_matches to set deal status to 'matched' when first match found
-- (this is handled in application logic via edge function)

-- Step 6: Create storage bucket for deal photos (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('deal-photos', 'deal-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Step 7: Storage RLS policies
CREATE POLICY "Wholesalers can upload deal photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'deal-photos'
  );

CREATE POLICY "Anyone can view deal photos"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'deal-photos');

CREATE POLICY "Wholesalers can delete own deal photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'deal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
