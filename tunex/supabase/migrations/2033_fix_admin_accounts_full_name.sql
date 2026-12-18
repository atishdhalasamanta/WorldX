-- ============================================================================
-- WorldX — Fix admin_accounts column name mismatch
-- ============================================================================
-- The admin_accounts table was created with a `name` column, but the entire
-- codebase (types, RPCs, API routes, UI) expects `full_name`. This caused
-- the approve_admin_request RPC to fail with "column full_name does not exist",
-- which left requests permanently pending and blocked re-registration.
--
-- This migration renames `name` to `full_name` to match the schema expected
-- by admin_requests and all server/client code.
-- ============================================================================

do $$
begin
  -- Check if the 'name' column exists before renaming
  if exists (
    select 1 
    from information_schema.columns 
    where table_name = 'admin_accounts' 
    and column_name = 'name'
  ) then
    alter table public.admin_accounts rename column name to full_name;
  end if;
end $$;
