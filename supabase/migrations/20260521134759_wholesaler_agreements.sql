/*
  # Wholesaler Agreements — Fee Agreement & Buyer Contact Gating

  ## Purpose
  Before a wholesaler can view any matched buyer's contact information for a specific deal,
  they must electronically sign a fee agreement stating they owe Anchor Property Group 15%
  of the assignment fee upon closing. This migration sets up the table to store those signatures.

  ## New Tables
  - `wholesaler_agreements`
    - `id` (uuid, primary key)
    - `wholesaler_id` (uuid → profiles.id) — the signer
    - `deal_id` (uuid → deals.id) — the deal this agreement covers
    - `agreement_text` (text) — full text of the agreement at time of signing (snapshot)
    - `signed_at` (timestamptz) — when the signature was captured
    - `ip_address` (text, nullable) — client IP for audit trail
    - `full_name_signed` (text) — name typed as electronic signature
    - UNIQUE on (wholesaler_id, deal_id) — one agreement per wholesaler per deal

  ## Security
  - RLS enabled — wholesalers can only insert/read their own agreements
  - Admins can read all agreements

  ## Notes
  - The agreement text snapshot is stored at signing time so future edits to the template
    do not affect already-signed agreements
  - This table drives whether the wholesaler sees buyer contact info in the UI
*/

CREATE TABLE IF NOT EXISTS wholesaler_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wholesaler_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  agreement_text text NOT NULL DEFAULT '',
  full_name_signed text NOT NULL DEFAULT '',
  ip_address text,
  signed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  CONSTRAINT wholesaler_agreements_unique_per_deal UNIQUE (wholesaler_id, deal_id)
);

ALTER TABLE wholesaler_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Wholesalers can insert own agreements"
  ON wholesaler_agreements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = wholesaler_id);

CREATE POLICY "Wholesalers can view own agreements"
  ON wholesaler_agreements FOR SELECT
  TO authenticated
  USING (auth.uid() = wholesaler_id);

CREATE POLICY "Admins can view all agreements"
  ON wholesaler_agreements FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Also add buyer contact info to deal_matches so wholesaler can see it after signing
-- (buyer profile data is already fetchable via profiles table, no schema change needed)

-- Index for fast lookup: has this wholesaler signed for this deal?
CREATE INDEX IF NOT EXISTS idx_wholesaler_agreements_lookup
  ON wholesaler_agreements (wholesaler_id, deal_id);
