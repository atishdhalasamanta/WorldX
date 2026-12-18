-- ============================================================================
-- TuneX — User Song Submissions
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- ============================================================================

create table if not exists public.user_song_submissions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  clerk_user_id     text not null,

  -- Song metadata
  title             text not null,
  artist_name       text not null,
  featured_artists  text,
  album             text,
  genre             text not null,
  language          text not null,
  mood              text,
  description       text,
  lyrics            text,
  is_explicit       boolean not null default false,

  -- Storage paths (Supabase Storage buckets)
  cover_storage_path text,
  audio_storage_path text not null,

  -- Status workflow
  status            text not null default 'pending'
                       check (status in ('pending','approved','rejected')),
  rejection_reason   text,

  -- Timestamps
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  reviewed_at       timestamptz,
  reviewed_by       uuid references auth.users (id) on delete set null
);
create index if not exists user_song_submissions_user_id_idx
  on public.user_song_submissions (user_id);
create index if not exists user_song_submissions_clerk_user_id_idx
  on public.user_song_submissions (clerk_user_id);
create index if not exists user_song_submissions_status_idx
  on public.user_song_submissions (status);
create index if not exists user_song_submissions_created_at_idx
  on public.user_song_submissions (created_at desc);
alter table public.user_song_submissions enable row level security;
-- Users can read their own submissions
drop policy if exists "submissions_select_own" on public.user_song_submissions;
create policy "submissions_select_own" on public.user_song_submissions
  for select
  using (auth.uid() = user_id);
-- Users can insert their own submissions
drop policy if exists "submissions_insert_own" on public.user_song_submissions;
create policy "submissions_insert_own" on public.user_song_submissions
  for insert
  with check (auth.uid() = user_id);
-- Users can update their own pending submissions
drop policy if exists "submissions_update_own_pending" on public.user_song_submissions;
create policy "submissions_update_own_pending" on public.user_song_submissions
  for update
  using (auth.uid() = user_id and status = 'pending');
-- Users can delete their own pending submissions
drop policy if exists "submissions_delete_own_pending" on public.user_song_submissions;
create policy "submissions_delete_own_pending" on public.user_song_submissions
  for delete
  using (auth.uid() = user_id and status = 'pending');
-- Admins can view all submissions (service-role only, no policy needed for RLS bypass)

-- Auto-update updated_at
drop trigger if exists submissions_touch_updated_at on public.user_song_submissions;
create trigger submissions_touch_updated_at
  before update on public.user_song_submissions
  for each row execute function public.touch_updated_at();
