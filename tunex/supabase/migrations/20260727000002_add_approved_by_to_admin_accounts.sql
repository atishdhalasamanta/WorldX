-- ============================================================================
-- WorldX — Add approved_by / approved_at to admin_accounts
-- ============================================================================
-- Run AFTER all previous migrations. Safe to re-run (ADD COLUMN IF NOT EXISTS,
-- CREATE OR REPLACE for RPC).
--
-- This migration:
--   1. Adds approved_by (uuid → admin_accounts.id) and approved_at (timestamptz)
--      to admin_accounts.
--   2. Adds approved_by (uuid → admin_accounts.id) and approved_at (timestamptz)
--      to admin_requests if they are missing (defensive; they already exist).
--   3. Replaces approve_admin_request RPC so that admin_accounts rows store
--      approved_by and approved_at at creation time.
--   4. Adds a trigger that prevents approved_by from being overwritten with NULL
--      once it has been set.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add columns to admin_accounts
-- ----------------------------------------------------------------------------
alter table public.admin_accounts
  add column if not exists approved_by uuid references public.admin_accounts(id) on delete set null,
  add column if not exists approved_at timestamptz;
create index if not exists admin_accounts_approved_by_idx
  on public.admin_accounts (approved_by);
-- ----------------------------------------------------------------------------
-- 2. Defensive: add columns to admin_requests if missing
-- ----------------------------------------------------------------------------
alter table public.admin_requests
  add column if not exists approved_by uuid references public.admin_accounts(id) on delete set null,
  add column if not exists approved_at timestamptz;
-- ----------------------------------------------------------------------------
-- 3. Prevent approved_by from being set to NULL once it has a value
-- ----------------------------------------------------------------------------
create or replace function public.prevent_null_approved_by()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.approved_by is null and old.approved_by is not null then
    raise exception 'approved_by cannot be set to NULL once it has been populated';
  end if;
  return new;
end;
$$;
drop trigger if exists admin_accounts_protect_approved_by on public.admin_accounts;
create trigger admin_accounts_protect_approved_by
  before update on public.admin_accounts
  for each row execute function public.prevent_null_approved_by();
drop trigger if exists admin_requests_protect_approved_by on public.admin_requests;
create trigger admin_requests_protect_approved_by
  before update on public.admin_requests
  for each row execute function public.prevent_null_approved_by();
-- ----------------------------------------------------------------------------
-- 4. Replace approve_admin_request RPC with version that stores approved_by
--    and approved_at on admin_accounts.
-- ----------------------------------------------------------------------------
create or replace function public.approve_admin_request(
  p_request_id uuid,
  p_supabase_user_id uuid,
  p_approved_by uuid
)
returns table (admin_account_id uuid, admin_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.admin_requests%rowtype;
  v_admin_code text;
  v_account_id uuid;
  v_now timestamptz := now();
begin
  select * into v_request from public.admin_requests
  where id = p_request_id and status = 'pending'
  for update;

  if not found then
    raise exception 'Admin request is no longer pending';
  end if;

  if exists (select 1 from public.admin_accounts where supabase_user_id = p_supabase_user_id)
     or exists (select 1 from public.admin_accounts where lower(email) = lower(v_request.email)) then
    raise exception 'An admin account already exists for this request';
  end if;

  v_admin_code := public.next_admin_code();

  insert into public.admin_accounts (
    supabase_user_id, admin_id, full_name, email, role, admin_code, status,
    approved, rejected, account_status, password_hash, password_encrypted,
    phone, secret_code_hash, secret_code_expiry, secret_code_expires_at,
    secret_verified, secret_code_attempts, last_secret_code_sent_at,
    approved_at, approved_by
  ) values (
    p_supabase_user_id,
    'ADM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    v_request.full_name, lower(v_request.email), v_request.role_requested,
    v_admin_code, 'approved', true, false, 'active',
    v_request.password_hash, v_request.password_encrypted,
    v_request.phone, null, null, null, false, 0, null,
    v_now, p_approved_by
  ) returning id into v_account_id;

  update public.admin_requests
  set status = 'approved', supabase_user_id = p_supabase_user_id,
      approved_by = p_approved_by, approved_at = v_now,
      approval_token = null, approval_token_expires_at = null,
      password_encrypted = null, password_hash = null, updated_at = v_now
  where id = p_request_id;

  update public.admin
  set email = lower(v_request.email), full_name = v_request.full_name,
      role = case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      approval_status = 'approved', approved_at = v_now, approved_by = p_approved_by,
      updated_at = v_now
  where supabase_user_id = p_supabase_user_id;

  if not found then
    insert into public.admin (supabase_user_id, email, full_name, role, approval_status, approved_at, approved_by)
    values (p_supabase_user_id, lower(v_request.email), v_request.full_name,
      case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      'approved', v_now, p_approved_by);
  end if;

  insert into public.admin_audit_log (actor_user_id, target_user_id, action, email, detail)
  values (p_approved_by, p_supabase_user_id, 'approved', lower(v_request.email),
    jsonb_build_object('request_id', p_request_id, 'admin_account_id', v_account_id));
  insert into public.activity_logs (action, entity, entity_id, admin_email, details)
  values ('admin_approved', 'admin_accounts', v_account_id, lower(v_request.email),
    jsonb_build_object('request_id', p_request_id, 'supabase_user_id', p_supabase_user_id));

  return query select v_account_id, v_admin_code;
end;
$$;
revoke all on function public.approve_admin_request(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.approve_admin_request(uuid, uuid, uuid) to service_role;
