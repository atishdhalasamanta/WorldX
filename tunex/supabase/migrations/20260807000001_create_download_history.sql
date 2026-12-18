-- ============================================================================
-- TuneX — Download History Table
-- ============================================================================
-- Run this in the Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Safe to re-run (uses IF NOT EXISTS / DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. download_history table
-- ----------------------------------------------------------------------------
create table if not exists public.download_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  download_type text not null default 'audio' check (download_type in ('audio', 'video')),
  file_url text,
  file_name text,
  file_size bigint,
  status text not null default 'completed' check (status in ('downloading', 'completed', 'failed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists download_history_user_id_idx on public.download_history(user_id);
create index if not exists download_history_song_id_idx on public.download_history(song_id);
create index if not exists download_history_created_at_idx on public.download_history(created_at desc);

alter table public.download_history enable row level security;

-- Users can read their own download records
drop policy if exists "download_history_select_own" on public.download_history;
create policy "download_history_select_own"
  on public.download_history for select
  using (auth.uid() = user_id);

-- Users can insert their own download records
drop policy if exists "download_history_insert_own" on public.download_history;
create policy "download_history_insert_own"
  on public.download_history for insert
  with check (auth.uid() = user_id);

-- Users can delete their own download records
drop policy if exists "download_history_delete_own" on public.download_history;
create policy "download_history_delete_own"
  on public.download_history for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Auto-update trigger
-- ----------------------------------------------------------------------------
drop trigger if exists download_history_touch_updated_at on public.download_history;
create trigger download_history_touch_updated_at
  before update on public.download_history
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Increment song download counter (optional helper)
-- ----------------------------------------------------------------------------
create or replace function public.increment_song_downloads()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if TG_OP = 'INSERT' then
    update public.songs
    set downloads = coalesce(downloads, 0) + 1
    where id = NEW.song_id;
  end if;
  return NEW;
end;
$$;

drop trigger if exists trigger_increment_song_downloads on public.download_history;
create trigger trigger_increment_song_downloads
  after insert on public.download_history
  for each row execute function public.increment_song_downloads();
