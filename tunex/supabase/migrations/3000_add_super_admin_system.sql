-- ============================================================================
-- TuneX — Super Admin System
-- ============================================================================
-- Adds super_admin role support to the existing admin_accounts system.
-- Safe to re-run.
-- ============================================================================

-- ============================================================================
-- 1. Allow super_admin role in admin_accounts
-- ============================================================================
ALTER TABLE public.admin_accounts
  DROP CONSTRAINT IF EXISTS admin_accounts_role_check;

ALTER TABLE public.admin_accounts
  ADD CONSTRAINT admin_accounts_role_check
  CHECK (role IN ('admin', 'super_admin'));

-- ============================================================================
-- 2. Super admin activity log
-- ============================================================================
create table if not exists public.super_admin_activity_log (
  id              uuid primary key default gen_random_uuid(),
  actor_id        uuid references public.admin_accounts(id) on delete set null,
  action          text not null,
  target_type     text,
  target_id       uuid,
  metadata        jsonb,
  ip_address      text,
  user_agent      text,
  created_at      timestamptz not null default now()
);

create index if not exists super_admin_activity_log_actor_created_idx
  on public.super_admin_activity_log (actor_id, created_at desc);

create index if not exists super_admin_activity_log_action_idx
  on public.super_admin_activity_log (action);

-- ============================================================================
-- 3. Super admin permissions (granular)
-- ============================================================================
create table if not exists public.super_admin_permissions (
  id            uuid primary key default gen_random_uuid(),
  admin_id      uuid references public.admin_accounts(id) on delete cascade,
  permission    text not null,
  granted_by    uuid references public.admin_accounts(id) on delete set null,
  granted_at    timestamptz not null default now(),
  revoked_at    timestamptz,
  unique (admin_id, permission, revoked_at)
);

create index if not exists super_admin_permissions_admin_idx
  on public.super_admin_permissions (admin_id);

-- ============================================================================
-- 4. Platform settings (key/value store)
-- ============================================================================
create table if not exists public.platform_settings (
  key           text primary key,
  value         jsonb not null,
  updated_by    uuid references public.admin_accounts(id) on delete set null,
  updated_at    timestamptz not null default now()
);

-- ============================================================================
-- 5. Update admin_audit_log actions to include super_admin events
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin_audit_log'
    AND column_name = 'action'
  ) THEN
    ALTER TABLE public.admin_audit_log
      DROP CONSTRAINT IF EXISTS admin_audit_log_action_check;

    ALTER TABLE public.admin_audit_log
      ADD CONSTRAINT admin_audit_log_action_check
      CHECK (action IN (
        'register_request',
        'existing_user_warning',
        'approval_notification',
        'approved',
        'rejected',
        'admin_login',
        'login_notification',
        'super_admin_login',
        'super_admin_logout',
        'admin_approved_by_super_admin',
        'admin_rejected_by_super_admin',
        'admin_suspended_by_super_admin',
        'admin_reactivated_by_super_admin',
        'role_changed',
        'permission_granted',
        'permission_revoked',
        'super_admin_created',
        'super_admin_invited',
        'security_event',
        'system_setting_changed',
        'content_flagged'
      ));
  END IF;
END $$;

-- ============================================================================
-- 6. RLS
-- ============================================================================
alter table public.super_admin_activity_log enable row level security;
alter table public.super_admin_permissions enable row level security;
alter table public.platform_settings enable row level security;

-- Only service role / server can read/write these tables
drop policy if exists "super_admin_activity_log_service_only" on public.super_admin_activity_log;
create policy "super_admin_activity_log_service_only"
  on public.super_admin_activity_log
  for all
  using (auth.role() = 'service_role');

drop policy if exists "super_admin_permissions_service_only" on public.super_admin_permissions;
create policy "super_admin_permissions_service_only"
  on public.super_admin_permissions
  for all
  using (auth.role() = 'service_role');

drop policy if exists "platform_settings_service_only" on public.platform_settings;
create policy "platform_settings_service_only"
  on public.platform_settings
  for all
  using (auth.role() = 'service_role');

-- ============================================================================
-- 7. Seed default platform settings (if table is empty)
-- ============================================================================
insert into public.platform_settings (key, value)
values
  ('platform_name', '"TuneX"'),
  ('maintenance_mode', 'false'),
  ('registration_enabled', 'true'),
  ('admin_approval_required', 'true'),
  ('session_timeout_minutes', '1440'),
  ('max_login_attempts', '5'),
  ('lockout_duration_minutes', '30')
on conflict (key) do nothing;

-- ============================================================================
-- 8. Helper: check if current user is super_admin
-- ============================================================================
create or replace function public.is_super_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  return exists (
    select 1
    from public.admin_accounts
    where supabase_user_id = auth.uid()
      and role = 'super_admin'
      and status = 'approved'
      and account_status = 'active'
  );
end;
$$;

-- ============================================================================
-- 9. Helper: get admin permissions for current user
-- ============================================================================
create or replace function public.get_admin_permissions(p_admin_id uuid)
returns setof text
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select permission
  from public.super_admin_permissions
  where admin_id = p_admin_id
    and revoked_at is null;
end;
$$;
