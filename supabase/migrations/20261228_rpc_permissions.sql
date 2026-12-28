-- Migration: stop the public key from calling the balance functions.
-- Safe to run more than once.
--
-- Why: apply_stamp, redeem_reward and card_state are SECURITY DEFINER, and
-- Postgres grants EXECUTE on a new function to PUBLIC by default. Nothing in the
-- repo ever revoked that, so PostgREST exposed them at
--   POST /rest/v1/rpc/apply_stamp
-- with the same anon key that ships in every browser bundle. Anyone holding a
-- member id could add or burn stamps without a staff session.
--
-- The app calls all three through the service-role client
-- (app/api/staff/stamp, app/api/staff/redeem, app/api/card/[token]), so revoking
-- anon and authenticated changes nothing for the app. The loop covers every
-- overload that exists in this database instead of guessing at signatures.

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('apply_stamp', 'redeem_reward', 'card_state')
  loop
    execute format(
      'revoke execute on function %s from public, anon, authenticated',
      fn.signature
    );
    execute format('grant execute on function %s to service_role', fn.signature);
  end loop;
end
$$;

-- Check after running: anon_can_execute must be false for every row.
--   select p.proname,
--          p.oid::regprocedure as signature,
--          has_function_privilege('anon', p.oid, 'execute') as anon_can_execute,
--          has_function_privilege('service_role', p.oid, 'execute') as service_can_execute
--   from pg_proc p
--   join pg_namespace n on n.oid = p.pronamespace
--   where n.nspname = 'public'
--     and p.proname in ('apply_stamp', 'redeem_reward', 'card_state');
