-- ============================================================================
-- TuneX — Admin Sessions Table
-- ============================================================================
-- Dedicated session/presence tracking for Supabase-authenticated admins.
-- Replaces the missing login_activity table for admin presence.
-- Safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin_sessions table
-- ----------------------------------------------------------------------------
create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  session_id text not null unique,
  is_online boolean not null default false,
  login_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  logout_at timestamptz,
  ip_address text,
  user_agent text,
  device_name text,
  device_type text,
  platform text,
  browser text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists admin_sessions_admin_id_idx on public.admin_sessions(admin_id);
create index if not exists admin_sessions_user_id_idx on public.admin_sessions(user_id);
create index if not exists admin_sessions_session_id_idx on public.admin_sessions(session_id);
create index if not exists admin_sessions_is_online_idx on public.admin_sessions(is_online);
create index if not exists admin_sessions_last_seen_at_idx on public.admin_sessions(last_seen_at desc);

-- ----------------------------------------------------------------------------
-- 2. RLS
-- ----------------------------------------------------------------------------
alter table public.admin_sessions enable row level security;

-- Admins can read their own sessions
drop policy if exists "admin_sessions_select_own" on public.admin_sessions;
create policy "admin_sessions_select_own"
  on public.admin_sessions for select
  using (
    admin_id = (
      select id from public.admin_accounts
      where supabase_user_id = auth.uid()
      and status = 'approved'
    )
  );

-- Service role / server-side can do everything
drop policy if exists "admin_sessions_service_role_all" on public.admin_sessions;
create policy "admin_sessions_service_role_all"
  on public.admin_sessions for all
  to service_role
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 3. Realtime
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.admin_sessions;
exception
  when duplicate_object then null;
end
$$;

-- ----------------------------------------------------------------------------
-- 4. Helper: update admin heartbeat
-- ----------------------------------------------------------------------------
create or replace function public.update_admin_heartbeat(
  p_session_id text,
  p_is_online boolean default true
)
returns void as $$
begin
  update public.admin_sessions
  set 
    is_online = p_is_online,
    last_seen_at = now(),
    updated_at = now()
  where session_id = p_session_id;
  
  if not found then
    insert into public.admin_sessions (
      user_id,
      session_id,
      is_online,
      last_seen_at,
      login_at
    )
    values (
      auth.uid(),
      p_session_id,
      p_is_online,
      now(),
      now()
    );
  end if;
end;
$$ language plpgsql security definer;

revoke all on function public.update_admin_heartbeat(text, boolean) from public, anon, authenticated;
grant execute on function public.update_admin_heartbeat(text, boolean) to service_role;

-- ----------------------------------------------------------------------------
-- 5. Helper: mark admin session offline
-- ----------------------------------------------------------------------------
create or replace function public.mark_admin_session_offline(
  p_session_id text
)
returns void as $$
begin
  update public.admin_sessions
  set 
    is_online = false,
    logout_at = now(),
    last_seen_at = now(),
    updated_at = now()
  where session_id = p_session_id;
end;
$$ language plpgsql security definer;

revoke all on function public.mark_admin_session_offline(text) from public, anon, authenticated;
grant execute on function public.mark_admin_session_offline(text) to service_role;

-- ----------------------------------------------------------------------------
-- 6. Auto-update updated_at
-- ----------------------------------------------------------------------------
drop trigger if exists admin_sessions_touch_updated_at on public.admin_sessions;
create trigger admin_sessions_touch_updated_at
  before update on public.admin_sessions
  for each row execute function public.touch_updated_at();
