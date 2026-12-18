-- ============================================================================
-- Fix Admin Activity Logging — ensure log_admin_event writes to admin_activity_log
-- ============================================================================
-- Root cause: database had the old 5-param log_admin_event which only
-- inserted into admin_audit_log + activity_logs. The login/logout APIs
-- call the 7-param version, but Supabase JS rpc() resolves with error
-- instead of rejecting, so the fallback direct-insert never ran.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Ensure admin_activity_log table exists with proper schema and indexes
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts(id) on delete cascade,
  activity_type text not null,
  activity_description text,
  metadata jsonb default '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists admin_activity_log_admin_id_idx
  on public.admin_activity_log(admin_id);
create index if not exists admin_activity_log_activity_type_idx
  on public.admin_activity_log(activity_type);
create index if not exists admin_activity_log_created_at_idx
  on public.admin_activity_log(created_at desc);
create index if not exists admin_activity_log_admin_created_idx
  on public.admin_activity_log(admin_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. RLS
-- ----------------------------------------------------------------------------
alter table public.admin_activity_log enable row level security;

drop policy if exists "admin_activity_log_select_own" on public.admin_activity_log;
create policy "admin_activity_log_select_own"
  on public.admin_activity_log for select
  using (admin_id = (
    select id from public.admin_accounts
    where email = (
      select email from auth.users where id = auth.uid()
    )
  ));

drop policy if exists "admin_activity_log_service_role_all" on public.admin_activity_log;
create policy "admin_activity_log_service_role_all"
  on public.admin_activity_log for all
  to service_role
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 3. Realtime
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.admin_activity_log;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. Update log_admin_event RPC — 7 params, inserts into admin_activity_log
-- ----------------------------------------------------------------------------
create or replace function public.log_admin_event(
  p_action text,
  p_target_user_id uuid,
  p_email text,
  p_detail jsonb default '{}'::jsonb,
  p_ip_address text default null,
  p_user_agent text default null,
  p_admin_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
  v_description text;
begin
  insert into public.admin_audit_log (target_user_id, action, email, detail, ip_address)
  values (p_target_user_id, p_action, lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  insert into public.activity_logs (action, entity, admin_email, details, ip_address)
  values (p_action, 'admin_auth', lower(p_email), coalesce(p_detail, '{}'::jsonb), p_ip_address);

  v_admin_id := p_admin_id;
  if v_admin_id is null then
    select id into v_admin_id
    from public.admin_accounts
    where lower(email) = lower(p_email)
    limit 1;
  end if;

  if v_admin_id is not null then
    v_description := coalesce(
      p_detail->>'description',
      p_detail->>'phase',
      p_detail->>'message',
      p_detail->>'reason',
      p_action
    );

    insert into public.admin_activity_log (
      admin_id,
      activity_type,
      activity_description,
      metadata,
      ip_address,
      user_agent,
      created_at
    ) values (
      v_admin_id,
      p_action,
      v_description,
      coalesce(p_detail, '{}'::jsonb),
      p_ip_address,
      p_user_agent,
      now()
    );
  end if;
end;
$$;

revoke all on function public.log_admin_event(text, uuid, text, jsonb, text, text, uuid) from public, anon, authenticated;
grant execute on function public.log_admin_event(text, uuid, text, jsonb, text, text, uuid) to service_role;
