-- ============================================================================
-- TuneX — Company Calendar: Announcements, Leave Requests, Settings
-- ============================================================================
-- Extends the existing company_calendar_events table (created in
-- 20260904000000_create_company_calendar_events.sql) with the supporting
-- tables required for the full Holiday & Workday Management System.
--
-- Idempotent: safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. company_calendar_announcements
--    Announcements attached to calendar dates. Shown on the calendar and
--    surfaced as important banners on the dashboard.
-- ----------------------------------------------------------------------------
create table if not exists public.company_calendar_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  announcement_date date not null,
  priority text not null default 'normal' check (priority in ('normal', 'important', 'urgent')),
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists company_calendar_announcements_date_idx
  on public.company_calendar_announcements (announcement_date);
create index if not exists company_calendar_announcements_priority_idx
  on public.company_calendar_announcements (priority);
create index if not exists company_calendar_announcements_is_active_idx
  on public.company_calendar_announcements (is_active);

-- ----------------------------------------------------------------------------
-- 2. employee_leave_requests
--    Minimum leave structure. Derives employee identity from the existing
-- `profiles` table (clerk_user_id / auth.users id) — never duplicates it.
-- ----------------------------------------------------------------------------
create table if not exists public.employee_leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references auth.users(id) on delete cascade,
  leave_type text not null,
  start_date date not null,
  end_date date not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists employee_leave_requests_employee_id_idx
  on public.employee_leave_requests (employee_id);
create index if not exists employee_leave_requests_status_idx
  on public.employee_leave_requests (status);
create index if not exists employee_leave_requests_start_date_idx
  on public.employee_leave_requests (start_date);
create index if not exists employee_leave_requests_end_date_idx
  on public.employee_leave_requests (end_date);

-- ----------------------------------------------------------------------------
-- 3. company_calendar_settings
--    Singleton row (key = 'default') storing company work calendar settings.
-- ----------------------------------------------------------------------------
create table if not exists public.company_calendar_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  timezone text not null default 'Asia/Kolkata',
  working_days integer[] default ARRAY[1, 2, 3, 4, 5],
  work_start_time text default '09:00',
  work_end_time text default '18:00',
  half_day_morning_cutoff text default '13:00',
  holiday_behavior text default 'block_work' check (holiday_behavior in ('block_work', 'allow_work')),
  half_day_behavior text default 'block_morning',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists company_calendar_settings_key_idx
  on public.company_calendar_settings (key);

-- ----------------------------------------------------------------------------
-- 4. company_calendar_audit
--    Dedicated audit log for calendar administrative changes so calendar
--    events are tracked independently of the generic admin_activity_log.
-- ----------------------------------------------------------------------------
create table if not exists public.company_calendar_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

create index if not exists company_calendar_audit_entity_idx
  on public.company_calendar_audit (entity);
create index if not exists company_calendar_audit_entity_id_idx
  on public.company_calendar_audit (entity_id);
create index if not exists company_calendar_audit_created_at_idx
  on public.company_calendar_audit (created_at desc);

-- ----------------------------------------------------------------------------
-- 5. Enable RLS + policies
-- ----------------------------------------------------------------------------

-- Announcements: active announcements readable by all authenticated users;
-- only admins (via service-role) write.
alter table public.company_calendar_announcements enable row level security;

drop policy if exists "calendar_announcements_select_active" on public.company_calendar_announcements;
create policy "calendar_announcements_select_active"
  on public.company_calendar_announcements
  for select
  to authenticated
  using (is_active = true);

-- Leave requests: employees read their own; admins read/write via service-role.
alter table public.employee_leave_requests enable row level security;

drop policy if exists "leave_select_own" on public.employee_leave_requests;
create policy "leave_select_own"
  on public.employee_leave_requests
  for select
  to authenticated
  using (employee_id = auth.uid());

drop policy if exists "leave_insert_own" on public.employee_leave_requests;
create policy "leave_insert_own"
  on public.employee_leave_requests
  for insert
  to authenticated
  with check (employee_id = auth.uid());

drop policy if exists "leave_cancel_own" on public.employee_leave_requests;
create policy "leave_cancel_own"
  on public.employee_leave_requests
  for update
  to authenticated
  using (
    employee_id = auth.uid()
    and status = 'pending'
  )
  with check (
    employee_id = auth.uid()
    and status = 'cancelled'
  );

-- Settings: read-only for authenticated users, admin-write via service-role.
alter table public.company_calendar_settings enable row level security;
drop policy if exists "calendar_settings_select" on public.company_calendar_settings;
create policy "calendar_settings_select"
  on public.company_calendar_settings
  for select
  to authenticated
  using (true);

-- Audit log: read-only for admins via service-role; no direct table access.
alter table public.company_calendar_audit enable row level security;
drop policy if exists "calendar_audit_select_admin" on public.company_calendar_audit;
create policy "calendar_audit_select_admin"
  on public.company_calendar_audit
  for select
  to authenticated
  using (false);

-- ----------------------------------------------------------------------------
-- 6. Realtime subscriptions (optional, safe to re-run)
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.company_calendar_events;
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'employee_leave_requests') then
    alter publication supabase_realtime add table public.employee_leave_requests;
  end if;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 7. Seed default company calendar settings
-- ----------------------------------------------------------------------------
insert into public.company_calendar_settings (key, timezone, working_days, work_start_time, work_end_time)
values ('default', 'Asia/Kolkata', ARRAY[1, 2, 3, 4, 5], '09:00', '18:00')
on conflict (key) do nothing;
