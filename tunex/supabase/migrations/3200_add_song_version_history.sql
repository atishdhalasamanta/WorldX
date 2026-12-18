-- ============================================================================
-- TuneX — Song Version History
-- ============================================================================
-- Adds a song_versions table to track changes to songs over time.
-- This enables the "Version History" and "Restore" features in the TuneX
-- Music Studio edit flow.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. song_versions table
-- ----------------------------------------------------------------------------
create table if not exists public.song_versions (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  version_number integer not null,
  snapshot jsonb not null default '{}'::jsonb,
  changed_fields text[],
  changed_by uuid references public.admin_accounts(id) on delete set null,
  change_reason text,
  created_at timestamptz not null default now()
);

create index if not exists song_versions_song_id_idx on public.song_versions(song_id);
create index if not exists song_versions_song_id_created_at_idx on public.song_versions(song_id, created_at desc);
create index if not exists song_versions_song_id_version_idx on public.song_versions(song_id, version_number);

-- ----------------------------------------------------------------------------
-- 2. Draft recovery table (for auto-save drafts outside of the main songs table)
-- ----------------------------------------------------------------------------
create table if not exists public.studio_drafts (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  content_type text not null check (content_type in ('song', 'movie-song')),
  draft_data jsonb not null default '{}'::jsonb,
  created_by uuid references public.admin_accounts(id) on delete set null,
  last_saved_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists studio_drafts_song_id_idx on public.studio_drafts(song_id);
create index if not exists studio_drafts_created_by_idx on public.studio_drafts(created_by);
create index if not exists studio_drafts_content_type_idx on public.studio_drafts(content_type);

-- Upsert single draft per song (ensures only one draft row per song)
create unique index if not exists studio_drafts_song_id_unique_idx
  on public.studio_drafts(song_id)
  where song_id is not null;

-- ----------------------------------------------------------------------------
-- 3. RLS Policies (service_role only — admin access via supabaseAdmin)
-- ----------------------------------------------------------------------------
alter table public.song_versions enable row level security;
alter table public.studio_drafts enable row level security;

drop policy if exists "song_versions_select_own" on public.song_versions;
create policy "song_versions_select_own"
  on public.song_versions for select
  using (true);

drop policy if exists "song_versions_service_role_all" on public.song_versions;
create policy "song_versions_service_role_all"
  on public.song_versions for all
  using ((select public.is_admin_user()));

drop policy if exists "studio_drafts_select_own" on public.studio_drafts;
create policy "studio_drafts_select_own"
  on public.studio_drafts for select
  using ((select public.is_admin_user()));

drop policy if exists "studio_drafts_service_role_all" on public.studio_drafts;
create policy "studio_drafts_service_role_all"
  on public.studio_drafts for all
  using ((select public.is_admin_user()));

-- ----------------------------------------------------------------------------
-- 4. Helper function: create a song version snapshot
-- ----------------------------------------------------------------------------
create or replace function public.create_song_version(
  p_song_id uuid,
  p_changed_by uuid default null,
  p_change_reason text default null
) returns uuid as $$
declare
  v_version integer;
  v_snapshot jsonb;
  v_changed_fields text[];
  v_version_id uuid;
begin
  -- Get current version count + 1
  select coalesce(max(version_number), 0) + 1 into v_version
  from public.song_versions
  where song_id = p_song_id;

  -- Snapshot the entire song row
  select to_jsonb(s) into v_snapshot
  from public.songs s
  where s.id = p_song_id;

  -- Track which fields changed (comparing to previous version)
  if v_version > 1 then
    select into v_changed_fields
      select jsonb_object_keys(s2.snapshot)
      from (
        select snapshot as old_snap from public.song_versions
        where song_id = p_song_id
        order by version_number desc
        limit 1
      ) s1
      cross join lateral (
        select snapshot as new_snap from public.song_versions
        where song_id = p_song_id
        order by version_number desc
        limit 1
      ) s2
      where s1.old_snap is distinct from s2.new_snap;
  else
    v_changed_fields := array(select jsonb_object_keys(v_snapshot));
  end if;

  insert into public.song_versions (
    song_id,
    version_number,
    snapshot,
    changed_fields,
    changed_by,
    change_reason
  ) values (
    p_song_id,
    v_version,
    v_snapshot,
    v_changed_fields,
    p_changed_by,
    p_change_reason
  ) returning id into v_version_id;

  return v_version_id;
end;
$$ language plpgsql;

revoke all on function public.create_song_version(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.create_song_version(uuid, uuid, text) to service_role;
