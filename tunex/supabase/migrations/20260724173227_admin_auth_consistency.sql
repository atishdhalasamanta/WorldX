-- Keep the admin workflow synchronized without exposing any admin data through
-- the Data API.  All mutations are made by server routes with the service key.
alter table public.admin_accounts
  add column if not exists password_hash text,
  add column if not exists password_encrypted text,
  add column if not exists supabase_user_id uuid unique references auth.users(id) on delete restrict;
alter table public.admin_accounts
  alter column password_hash drop not null;
alter table public.admin_requests
  alter column password_hash drop not null;
-- Password material is required only while a request is awaiting approval.
-- It is cleared by the approval transaction after Supabase Auth is created.
create index if not exists admin_accounts_supabase_user_id_idx
  on public.admin_accounts (supabase_user_id);
alter table public.admin_audit_log
  drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check check (action in (
    'register_request', 'existing_user_warning', 'approval_notification',
    'approved', 'rejected', 'admin_login', 'login_notification',
    'secret_code_verified', 'secret_code_resent', 'logout', 'password_changed',
    'profile_updated', 'role_changed', 'login_failed'
  ));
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
    supabase_user_id, admin_id, name, email, role, admin_code, status,
    approved, rejected, account_status, password_hash, password_encrypted
  ) values (
    p_supabase_user_id,
    'ADM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
    v_request.full_name, lower(v_request.email), v_request.role_requested,
    v_admin_code, 'approved', true, false, 'active', null, null
  ) returning id into v_account_id;

  update public.admin_requests
  set status = 'approved', supabase_user_id = p_supabase_user_id,
      approved_by = p_approved_by, approved_at = now(),
      approval_token = null, approval_token_expires_at = null,
      password_encrypted = null, password_hash = null, updated_at = now()
  where id = p_request_id;

  update public.admin
  set email = lower(v_request.email), full_name = v_request.full_name,
      role = case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      approval_status = 'approved', approved_at = now(), approved_by = p_approved_by,
      updated_at = now()
  where supabase_user_id = p_supabase_user_id;

  if not found then
    insert into public.admin (supabase_user_id, email, full_name, role, approval_status, approved_at)
    values (p_supabase_user_id, lower(v_request.email), v_request.full_name,
      case when v_request.role_requested = 'super_admin' then 'super_admin' else 'admin' end,
      'approved', now());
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
create or replace function public.log_admin_event(
  p_action text,
  p_target_user_id uuid,
  p_email text,
  p_detail jsonb default '{}'::jsonb,
  p_ip_address text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_audit_log (target_user_id, action, email, detail, ip_address)
  values (p_target_user_id, p_action, lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);
  insert into public.activity_logs (action, entity, admin_email, details, ip_address)
  values (p_action, 'admin_auth', lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);
end;
$$;
revoke all on function public.log_admin_event(text, uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.log_admin_event(text, uuid, text, jsonb, text) to service_role;
