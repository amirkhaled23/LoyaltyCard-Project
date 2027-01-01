-- Messaging system fixes: support 'sending' state and unreachable counts on scheduled_messages.
-- Idempotent and safe to run multiple times in Supabase SQL Editor.

ALTER TABLE public.scheduled_messages
  DROP CONSTRAINT IF EXISTS scheduled_messages_status_check;

ALTER TABLE public.scheduled_messages
  ADD CONSTRAINT scheduled_messages_status_check
  CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled'));

ALTER TABLE public.scheduled_messages
  ADD COLUMN IF NOT EXISTS unreachable_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unreachable_reasons jsonb;

DROP INDEX IF EXISTS scheduled_messages_due_idx;
CREATE INDEX IF NOT EXISTS scheduled_messages_due_idx
  ON public.scheduled_messages (status, scheduled_for)
  WHERE status IN ('pending', 'sending');
