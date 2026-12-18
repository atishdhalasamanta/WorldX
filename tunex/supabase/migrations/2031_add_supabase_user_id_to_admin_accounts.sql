-- ============================================================================
-- WorldX — Add supabase_user_id to admin_accounts
-- ============================================================================
-- This migration adds the supabase_user_id column to admin_accounts
-- as it's needed for the approve_admin_request RPC function.
-- ============================================================================

alter table public.admin_accounts
  add column if not exists supabase_user_id uuid;
create index if not exists admin_accounts_supabase_user_id_idx
  on public.admin_accounts (supabase_user_id);
comment on column public.admin_accounts.supabase_user_id is 
  'Reference to auth.users id for the admin account';
