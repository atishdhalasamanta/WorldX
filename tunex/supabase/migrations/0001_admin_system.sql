-- ============================================================================
-- TuneX — Admin Registration, OTP, Approval & Login Security
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).
--
-- NOTE: This project DOES NOT use a `profiles` table. All admin + user rows
-- live in the `public.admin` table. Do NOT create a `profiles` table.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin table
-- ----------------------------------------------------------------------------
create table if not exists public.admin (
  id                uuid primary key default gen_random_uuid(),
  supabase_user_id  uuid unique references auth.users (id) on delete cascade,
  clerk_user_id     text unique,
  email             text not null unique,
  full_name         text,
  image_url         text,
  role              text not null default 'user'
                      check (role in ('user','pending_admin','admin','super_admin')),
  approval_status   text not null default 'none'
                      check (approval_status in ('none','pending','approved','rejected')),
  approved_at       timestamptz,
  approved_by       uuid references public.admin (id) on delete set null,
  rejected_at       timestamptz,
  rejected_by       uuid references public.admin (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists admin_supabase_user_id_idx on public.admin (supabase_user_id);
create index if not exists admin_clerk_user_id_idx on public.admin (clerk_user_id);
create index if not exists admin_email_idx on public.admin (email);
create index if not exists admin_role_idx on public.admin (role);
create index if not exists admin_approval_status_idx on public.admin (approval_status);
-- ----------------------------------------------------------------------------
-- 2. admin_audit_log table (audit + notification dedupe)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_log (
  id              uuid primary key default gen_random_uuid(),
  actor_user_id   uuid references auth.users (id) on delete set null,
  target_user_id  uuid references auth.users (id) on delete set null,
  action          text not null
                    check (action in
                      ('register_request','existing_user_warning','approval_notification',
                       'approved','rejected','admin_login','login_notification')),
  email           text,
  detail          jsonb,
  ip_address      text,
  created_at      timestamptz not null default now()
);
create index if not exists admin_audit_log_action_created_idx
  on public.admin_audit_log (action, created_at desc);
create index if not exists admin_audit_log_target_idx
  on public.admin_audit_log (target_user_id);
-- ----------------------------------------------------------------------------
-- 3. Auto-create an admin row when a new Supabase Auth user is created.
--    The trigger always seeds a SAFE default: role='user', approval_status='none'.
--    Admin promotion to 'pending_admin' happens ONLY later, server-side, by
--    the service-role client. Never trust user_metadata.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin (supabase_user_id, email, full_name, role, approval_status)
  values (
    new.id,
    coalesce(lower(new.email), ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'user',
    'none'
  )
  on conflict (supabase_user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
-- Keep updated_at fresh on admin changes.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists admin_touch_updated_at on public.admin;
create trigger admin_touch_updated_at
  before update on public.admin
  for each row execute function public.touch_updated_at();
-- ----------------------------------------------------------------------------
-- 4. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.admin enable row level security;
alter table public.admin_audit_log enable row level security;
-- Owners may read their own admin row.
drop policy if exists "admin_select_own" on public.admin;
create policy "admin_select_own" on public.admin
  for select
  using (auth.uid() = supabase_user_id);
-- Owners may insert their own admin row (defensive; service role bypasses RLS).
drop policy if exists "admin_insert_own" on public.admin;
create policy "admin_insert_own" on public.admin
  for insert
  with check (auth.uid() = supabase_user_id);
-- Owners may UPDATE their own admin row, BUT they can NEVER change the privileged
-- columns. The WITH CHECK below rejects any attempt to alter role,
-- approval_status, approved_by, or approved_at. Privilege changes are only
-- possible via the service-role client (server-side, super_admin-gated).
-- Owners may update only their own row.
drop policy if exists "admin_update_own_safe" on public.admin;
create policy "admin_update_own_safe"
on public.admin
for update
using (
  auth.uid() = supabase_user_id
)
with check (
  auth.uid() = supabase_user_id
);
-- Prevent non-service users from changing privileged columns.
create or replace function public.prevent_admin_privilege_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow service_role to perform admin approval operations.
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Changing role is not allowed';
  end if;

  if new.approval_status is distinct from old.approval_status then
    raise exception 'Changing approval_status is not allowed';
  end if;

  if new.approved_by is distinct from old.approved_by then
    raise exception 'Changing approved_by is not allowed';
  end if;

  if new.approved_at is distinct from old.approved_at then
    raise exception 'Changing approved_at is not allowed';
  end if;

  if new.rejected_by is distinct from old.rejected_by then
    raise exception 'Changing rejected_by is not allowed';
  end if;

  if new.rejected_at is distinct from old.rejected_at then
    raise exception 'Changing rejected_at is not allowed';
  end if;

  return new;
end;
$$;
drop trigger if exists admin_protect_privileges on public.admin;
create trigger admin_protect_privileges
before update on public.admin
for each row
execute function public.prevent_admin_privilege_changes();
-- admin_audit_log: no policies for anon/authenticated => denied by default.
-- Only the service-role client (server) can read/write it.

-- ----------------------------------------------------------------------------
-- 5. Seed the first super admin (run manually, then you can approve others).
--    Replace 'admin@tunex.com' with the email of the account you created
--    through /admin/register (and verified). Keep this SQL private.
-- ----------------------------------------------------------------------------
-- update public.admin
-- set role = 'super_admin',
--     approval_status = 'approved',
--     approved_at = now(),
--     approved_by = id
-- where email = 'admin@tunex.com';;
