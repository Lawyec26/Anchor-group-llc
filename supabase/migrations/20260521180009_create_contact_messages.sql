/*
  # Create contact_messages table

  1. New Tables
    - `contact_messages`
      - `id` (uuid, primary key)
      - `name` (text) - sender's full name
      - `email` (text) - sender's email address
      - `subject` (text) - message subject
      - `message` (text) - full message body
      - `user_id` (uuid, nullable) - linked to profiles if logged in
      - `is_read` (boolean) - whether admin has read it
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Anyone (including anonymous) can insert (submit contact form)
    - Only authenticated users can read their own submissions
    - Admins read via service role from edge function / admin dashboard
*/

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a contact message (public form)
CREATE POLICY "Anyone can submit contact messages"
  ON contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Authenticated users can view their own submissions
CREATE POLICY "Users can view own contact messages"
  ON contact_messages
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
