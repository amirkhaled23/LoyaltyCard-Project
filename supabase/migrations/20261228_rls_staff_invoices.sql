-- Migration: close the two tables that were never given Row Level Security.
-- Safe to run more than once.
--
-- Why: `staff` and `invoices` were created without `enable row level security`,
-- so the public anon key (the one that ships in the browser bundle) could read
-- them through PostgREST unless the dashboard had turned RLS on by hand. `staff`
-- holds bcrypt hashes of shop PINs and `invoices` holds every shop's billing.
--
-- Every server path that touches either table uses the service-role client
-- (lib/supabase/server.ts createAdminClient), which bypasses RLS:
--   staff    -> lib/staff-session.ts (active-staff check)
--   invoices -> lib/billing.ts, app/api/owner/invoices, app/api/admin/invoices,
--               app/api/paymob/return, app/app/billing/page.tsx, app/admin/page.tsx
-- so nothing in the app depends on these policies. They are the second layer.

alter table public.staff enable row level security;
alter table public.invoices enable row level security;

-- Staff: no policy at all, on purpose. The app never reads this table with a
-- user session, and a policy would expose pin_hash to anything holding a
-- browser key. Service role only.
drop policy if exists "staff_owner_all" on public.staff;

-- Invoices: an owner may read their own shop's invoices. Nothing may write
-- through this path: invoices are created and marked paid server-side only.
drop policy if exists "invoices_owner_read" on public.invoices;
create policy "invoices_owner_read"
  on public.invoices
  for select
  using (
    exists (
      select 1 from public.shops s
      where s.id = invoices.shop_id and s.owner_id = auth.uid()
    )
  );

-- Check after running: both should read `true` for rowsecurity.
--   select relname, relrowsecurity
--   from pg_class
--   where relname in ('staff', 'invoices');
