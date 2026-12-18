-- ============================================================================
-- TuneX — Song Video Quality Sources
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Safe to re-run. Preserves existing songs.video_url for backward compatibility.
-- ============================================================================

create table if not exists public.song_video_sources (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  quality text not null,
  video_url text not null,
  cloudinary_public_id text,
  format text,
  width integer,
  height integer,
  bitrate integer,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(song_id, quality)
);

create index if not exists song_video_sources_song_id_idx
  on public.song_video_sources(song_id);
create index if not exists song_video_sources_quality_idx
  on public.song_video_sources(quality);

alter table public.song_video_sources enable row level security;

create policy "song_video_sources_select_public"
  on public.song_video_sources for select
  using (
    exists (
      select 1 from public.songs
      where songs.id = song_video_sources.song_id
        and songs.visibility = 'public'
        and songs.published = true
    )
  );

create policy "song_video_sources_insert_admin"
  on public.song_video_sources for insert
  with check (false);

create policy "song_video_sources_update_admin"
  on public.song_video_sources for update
  using (false);

create policy "song_video_sources_delete_admin"
  on public.song_video_sources for delete
  using (false);

drop trigger if exists song_video_sources_touch_updated_at on public.song_video_sources;
create trigger song_video_sources_touch_updated_at
  before update on public.song_video_sources
  for each row execute function public.touch_updated_at();
