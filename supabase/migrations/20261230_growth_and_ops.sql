-- Phase 3 operational & growth migration for Seal (idempotent).
-- Safe to run multiple times in Supabase SQL Editor.

-- 1. Grant service_role access to public.staff (fixes 403 42501 on individual staff PINs).
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff TO service_role;

-- 2. Dedicated table for scheduled wallet message campaigns.
-- Note: The app also supports storing pending items in shops.card_messages JSONB
-- as a zero-downtime fallback before this migration is executed.
CREATE TABLE IF NOT EXISTS public.scheduled_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  segment text NOT NULL CHECK (segment IN ('all', 'lapsed', 'near', 'one')),
  text text NOT NULL,
  query text,
  scheduled_for timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  sent_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

CREATE INDEX IF NOT EXISTS scheduled_messages_due_idx
  ON public.scheduled_messages (status, scheduled_for)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS scheduled_messages_shop_idx
  ON public.scheduled_messages (shop_id, scheduled_for DESC);

ALTER TABLE public.scheduled_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role full access scheduled_messages" ON public.scheduled_messages;
CREATE POLICY "service_role full access scheduled_messages"
  ON public.scheduled_messages
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheduled_messages TO service_role;
