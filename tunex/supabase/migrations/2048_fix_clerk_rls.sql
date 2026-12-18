-- ============================================================================
-- TuneX — Fix Clerk Authentication RLS Policies
-- ============================================================================
-- This migration fixes RLS policies and foreign keys for tables that were
-- created with Supabase Auth assumptions (auth.users(id), auth.uid()) but
-- the app uses Clerk authentication.
--
-- For Clerk integration, user IDs are TEXT ("user_xxx"). We read the subject
-- via `auth.jwt() ->> 'sub'` rather than `auth.uid()` (which casts to uuid
-- and fails for Clerk ids).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop all existing policies on affected tables (to allow column type changes)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'artist_follows', 'fusions', 'fusion_members', 'fusion_reactions',
        'fusion_messages', 'fusion_tracks', 'user_listening_stats',
        'content_reports', 'playlist_items', 'playlist_songs', 'playlists'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Drop foreign key constraints and alter column types
-- ----------------------------------------------------------------------------

-- artist_follows
alter table public.artist_follows
  drop constraint if exists artist_follows_user_id_fkey;

alter table public.artist_follows
  alter column user_id type text using user_id::text;

-- fusions
alter table public.fusions
  drop constraint if exists fusions_created_by_fkey;

alter table public.fusions
  alter column created_by type text using created_by::text;

-- fusion_members
alter table public.fusion_members
  drop constraint if exists fusion_members_user_id_fkey;

alter table public.fusion_members
  alter column user_id type text using user_id::text;

-- fusion_reactions
alter table public.fusion_reactions
  drop constraint if exists fusion_reactions_user_id_fkey;

alter table public.fusion_reactions
  alter column user_id type text using user_id::text;

-- fusion_messages
alter table public.fusion_messages
  drop constraint if exists fusion_messages_user_id_fkey;

alter table public.fusion_messages
  alter column user_id type text using user_id::text;

-- user_listening_stats
alter table public.user_listening_stats
  drop constraint if exists user_listening_stats_user_id_fkey;

alter table public.user_listening_stats
  alter column user_id type text using user_id::text;

-- content_reports
alter table public.content_reports
  drop constraint if exists content_reports_user_id_fkey;

alter table public.content_reports
  alter column user_id type text using user_id::text;

alter table public.content_reports
  drop constraint if exists content_reports_reviewed_by_fkey;

alter table public.content_reports
  alter column reviewed_by type text using reviewed_by::text;

-- playlist_items
alter table public.playlist_items
  drop constraint if exists playlist_items_user_id_fkey;

alter table public.playlist_items
  alter column user_id type text using user_id::text;

-- playlists
drop view if exists public.active_playlists;

alter table public.playlists
  drop constraint if exists playlists_user_id_fkey;

alter table public.playlists
  alter column user_id type text using user_id::text;

create or replace view public.active_playlists as
select * from public.playlists
where visibility = 'public' and deleted_at is null
order by created_at desc;

-- ----------------------------------------------------------------------------
-- 3. Recreate RLS policies
-- ----------------------------------------------------------------------------

-- artist_follows
create policy "users_can_view_own_follows"
  on public.artist_follows for select
  using ((auth.jwt() ->> 'sub') = user_id);

create policy "users_can_insert_own_follows"
  on public.artist_follows for insert
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "users_can_delete_own_follows"
  on public.artist_follows for delete
  using ((auth.jwt() ->> 'sub') = user_id);

-- fusions
create policy "users_can_view_own_fusions"
  on public.fusions for select
  using ((auth.jwt() ->> 'sub') = created_by);

create policy "users_can_insert_own_fusions"
  on public.fusions for insert
  with check ((auth.jwt() ->> 'sub') = created_by);

create policy "users_can_update_own_fusions"
  on public.fusions for update
  using ((auth.jwt() ->> 'sub') = created_by);

create policy "users_can_delete_own_fusions"
  on public.fusions for delete
  using ((auth.jwt() ->> 'sub') = created_by);

-- fusion_members
create policy "users_can_view_fusion_members"
  on public.fusion_members for select
  using (
    exists (
      select 1 from public.fusions
      where fusions.id = fusion_id
      and (fusions.created_by = (auth.jwt() ->> 'sub')
        or public.is_fusion_member(fusion_id, auth.jwt() ->> 'sub'))
    )
  );

create policy "fusion_members_insert"
  on public.fusion_members for insert
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "fusion_members_delete"
  on public.fusion_members for delete
  using ((auth.jwt() ->> 'sub') = user_id);

-- fusion_reactions
create policy "users_can_view_fusion_reactions"
  on public.fusion_reactions for select
  using (
    exists (
      select 1 from public.fusions
      where fusions.id = fusion_id
      and (fusions.created_by = (auth.jwt() ->> 'sub')
        or public.is_fusion_member(fusion_id, auth.jwt() ->> 'sub'))
    )
  );

create policy "users_can_insert_fusion_reactions"
  on public.fusion_reactions for insert
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "users_can_delete_fusion_reactions"
  on public.fusion_reactions for delete
  using ((auth.jwt() ->> 'sub') = user_id);

-- fusion_messages
create policy "users_can_view_fusion_messages"
  on public.fusion_messages for select
  using (
    exists (
      select 1 from public.fusions
      where fusions.id = fusion_id
      and (fusions.created_by = (auth.jwt() ->> 'sub')
        or public.is_fusion_member(fusion_id, auth.jwt() ->> 'sub'))
    )
  );

create policy "users_can_insert_fusion_messages"
  on public.fusion_messages for insert
  with check (
    (auth.jwt() ->> 'sub') = user_id
    and exists (
      select 1 from public.fusion_members
      where fusion_id = fusion_messages.fusion_id and user_id = fusion_messages.user_id
    )
  );

-- user_listening_stats
create policy "users_can_view_own_stats"
  on public.user_listening_stats for select
  using ((auth.jwt() ->> 'sub') = user_id);

create policy "users_can_update_own_stats"
  on public.user_listening_stats for update
  using ((auth.jwt() ->> 'sub') = user_id);

-- content_reports
create policy "users_can_view_own_reports"
  on public.content_reports for select
  using ((auth.jwt() ->> 'sub') = user_id);

create policy "users_can_insert_reports"
  on public.content_reports for insert
  with check ((auth.jwt() ->> 'sub') = user_id);

-- playlist_songs
create policy "playlist_songs_select_own"
  on public.playlist_songs for select
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

create policy "playlist_songs_insert_own"
  on public.playlist_songs for insert
  with check (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

create policy "playlist_songs_delete_own"
  on public.playlist_songs for delete
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

-- playlist_items
create policy "playlist_items_select_own"
  on public.playlist_items for select
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

create policy "playlist_items_insert_own"
  on public.playlist_items for insert
  with check (
    (auth.jwt() ->> 'sub') = user_id
    and exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

create policy "playlist_items_delete_own"
  on public.playlist_items for delete
  using (
    exists (
      select 1 from public.playlists
      where playlists.id = playlist_id
      and playlists.user_id = (auth.jwt() ->> 'sub')
    )
  );

-- fusion_tracks
create policy "users_can_view_fusion_tracks"
  on public.fusion_tracks for select
  using (
    exists (
      select 1 from public.fusions
      where fusions.id = fusion_id
      and (fusions.created_by = (auth.jwt() ->> 'sub')
        or public.is_fusion_member(fusion_id, auth.jwt() ->> 'sub'))
    )
  );

-- playlists
create policy "playlists_select_own"
  on public.playlists for select
  using (user_id = (auth.jwt() ->> 'sub'));

create policy "playlists_select_public"
  on public.playlists for select
  using (visibility = 'public');

create policy "playlists_insert_own"
  on public.playlists for insert
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "playlists_update_own"
  on public.playlists for update
  using ((auth.jwt() ->> 'sub') = user_id);

create policy "playlists_delete_own"
  on public.playlists for delete
  using ((auth.jwt() ->> 'sub') = user_id);

-- ----------------------------------------------------------------------------
-- 4. Update helper function to use text user_id
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.update_listening_stats(UUID, INTEGER);
create or replace function public.update_listening_stats(p_user_id text, p_listening_seconds integer)
returns void as $$
begin
  insert into public.user_listening_stats (user_id, total_listening_time, last_listened_at)
  values (p_user_id, p_listening_seconds, now())
  on conflict (user_id)
  do update set
    total_listening_time = user_listening_stats.total_listening_time + p_listening_seconds,
    last_listened_at = now(),
    week_listening_time = case
      when user_listening_stats.week_start_date = date_trunc('week', current_date)::date
      then user_listening_stats.week_listening_time + p_listening_seconds
      else p_listening_seconds
    end,
    week_start_date = case
      when user_listening_stats.week_start_date = date_trunc('week', current_date)::date
      then user_listening_stats.week_start_date
      else date_trunc('week', current_date)::date
    end,
    month_listening_time = case
      when user_listening_stats.month_start_date = date_trunc('month', current_date)::date
      then user_listening_stats.month_listening_time + p_listening_seconds
      else p_listening_seconds
    end,
    month_start_date = case
      when user_listening_stats.month_start_date = date_trunc('month', current_date)::date
      then user_listening_stats.month_start_date
      else date_trunc('month', current_date)::date
    end,
    updated_at = now();
end;
$$ language plpgsql security definer
set search_path = public;

revoke execute on function public.update_listening_stats(text, integer) from public, anon;
grant execute on function public.update_listening_stats(text, integer) to authenticated;
