-- ============================================
-- Explore Sections and Section Songs Tables
-- ============================================

-- Explore Sections table
create table if not exists public.explore_sections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  icon text,
  color text default '#dc2626',
  banner text,
  banner_storage_path text,
  description text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  song_count integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Explore Section Songs junction table
create table if not exists public.explore_section_songs (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.explore_sections(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  constraint explore_section_songs_target check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  ),
  unique(section_id, song_id),
  unique(section_id, video_id)
);

-- Create indexes for performance
create index if not exists idx_explore_sections_status on public.explore_sections(status);
create index if not exists idx_explore_sections_priority on public.explore_sections(priority);
create index if not exists idx_explore_section_songs_section on public.explore_section_songs(section_id);
create index if not exists idx_explore_section_songs_position on public.explore_section_songs(section_id, position);

-- Enable RLS
alter table public.explore_sections enable row level security;
alter table public.explore_section_songs enable row level security;

-- RLS Policies for explore_sections
create policy "anon_can_read_active_sections" on public.explore_sections for select using (status = 'active');
create policy "admins_can_manage_sections" on public.explore_sections for all using (auth.uid() is not null);

-- RLS Policies for explore_section_songs
create policy "anon_can_read_section_songs" on public.explore_section_songs for select using (true);
create policy "admins_can_manage_section_songs" on public.explore_section_songs for all using (auth.uid() is not null);

-- Enable Realtime
do $$
begin
  alter publication supabase_realtime add table public.explore_sections;
exception
  when duplicate_object then null;
end
$$;
do $$
begin
  alter publication supabase_realtime add table public.explore_section_songs;
exception
  when duplicate_object then null;
end
$$;

-- Function to increment song count
create or replace function increment_explore_section_song_count(p_section_id uuid)
returns void as $$
begin
  update public.explore_sections
  set song_count = song_count + 1,
      updated_at = now()
  where id = p_section_id;
end;
$$ language plpgsql;

-- Function to decrement song count
create or replace function decrement_explore_section_song_count(p_section_id uuid)
returns void as $$
begin
  update public.explore_sections
  set song_count = greatest(song_count - 1, 0),
      updated_at = now()
  where id = p_section_id;
end;
$$ language plpgsql;
