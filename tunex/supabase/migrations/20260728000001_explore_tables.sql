-- ============================================
-- TuneX Explore Tables
-- Completely original Explore experience
-- ============================================

-- 1. Explore Collections (curated grouped content)
create table if not exists public.explore_collections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  color text default '#dc2626',
  banner text,
  banner_storage_path text,
  type text not null default 'collection' check (type in ('collection', 'mood', 'activity', 'theme')),
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  song_count integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 2. Story Cards (full-screen immersive stories)
create table if not exists public.story_cards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  type text not null default 'song' check (type in ('song', 'artist', 'album', 'mood', 'event')),
  content jsonb default '{}',
  background_gradient text default 'from-rose-950 to-zinc-950',
  accent_color text default '#dc2626',
  video_url text,
  video_storage_path text,
  cover_url text,
  cover_storage_path text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 3. Music Universe Categories
create table if not exists public.music_universe_categories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  icon text,
  color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  song_count integer default 0,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 4. Energy Levels
create table if not exists public.energy_levels (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  description text,
  min_energy integer not null default 0,
  max_energy integer not null default 100,
  color text default '#dc2626',
  icon text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 5. Emotion Spaces
create table if not exists public.emotion_spaces (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  description text,
  emotion text not null,
  color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  icon text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 6. Time Machine Periods
create table if not exists public.time_machine_periods (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  era text not null,
  start_year integer not null,
  end_year integer not null,
  description text,
  color text default '#dc2626',
  icon text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 7. Countries
create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  flag text,
  lat double precision,
  lng double precision,
  description text,
  color text default '#dc2626',
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 8. Country Music (songs per country)
create table if not exists public.country_music (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  is_primary boolean not null default true,
  priority integer not null default 0,
  created_at timestamptz not null default now(),
  constraint country_music_target check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  )
);
-- 9. Rising Stars (newly trending artists)
create table if not exists public.rising_stars (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null,
  artist_bio text,
  avatar_url text,
  avatar_storage_path text,
  cover_url text,
  cover_storage_path text,
  genre text,
  country_code text,
  follower_count integer default 0,
  growth_rate integer default 0,
  color text default '#dc2626',
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  featured_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 10. Creator Spotlight (weekly featured artists)
create table if not exists public.creator_spotlight (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null,
  artist_bio text,
  avatar_url text,
  avatar_storage_path text,
  cover_url text,
  cover_storage_path text,
  genre text,
  country_code text,
  weekly_listens integer default 0,
  track_count integer default 0,
  featured_song_id uuid references public.songs(id) on delete set null,
  color text default '#dc2626',
  week_start date not null,
  week_end date not null,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 11. Sound Waves (live trending songs)
create table if not exists public.sound_waves (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  title text,
  artist text,
  cover_url text,
  cover_storage_path text,
  wave_data jsonb default '[]',
  wave_color text default '#dc2626',
  current_energy integer default 50,
  trend text default 'rising' check (trend in ('rising', 'stable', 'falling')),
  position integer not null default 0,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 12. Hidden Vault (rare and underrated songs)
create table if not exists public.hidden_vault_items (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  title text,
  artist text,
  cover_url text,
  cover_storage_path text,
  description text,
  rarity text default 'rare' check (rarity in ('rare', 'ultra_rare', 'legendary')),
  color text default '#dc2626',
  discovery_text text,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  featured_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 13. Community Picks
create table if not exists public.community_picks (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  title text,
  artist text,
  cover_url text,
  cover_storage_path text,
  user_id text,
  user_name text,
  pick_reason text,
  like_count integer default 0,
  color text default '#dc2626',
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 14. AI Recommendations
create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id text,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  title text,
  artist text,
  cover_url text,
  cover_storage_path text,
  reason text,
  confidence integer default 0,
  category text default 'ai_discovery',
  color text default '#dc2626',
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 15. Daily Journeys
create table if not exists public.daily_journeys (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  title text not null,
  subtitle text,
  description text,
  content jsonb default '[]',
  cover_url text,
  cover_storage_path text,
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  color text default '#dc2626',
  mood text default 'neutral',
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 16. Explore Challenges
create table if not exists public.explore_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  icon text,
  color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  goal_type text not null default 'songs' check (goal_type in ('songs', 'artists', 'genres', 'moods', 'countries')),
  target_count integer not null default 10,
  reward_text text,
  reward_color text default '#f59e0b',
  week_start date not null,
  week_end date not null,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 17. TuneX Originals
create table if not exists public.tunex_originals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  type text not null default 'exclusive' check (type in ('exclusive', 'original', 'podcast', 'live', 'collaboration')),
  content jsonb default '{}',
  cover_url text,
  cover_storage_path text,
  video_url text,
  video_storage_path text,
  banner text,
  banner_storage_path text,
  accent_color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- ============================================
-- Views
-- ============================================

create or replace view public.active_explore_collections as
select * from public.explore_collections
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_story_cards as
select * from public.story_cards
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_music_universe_categories as
select * from public.music_universe_categories
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_energy_levels as
select * from public.energy_levels
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_emotion_spaces as
select * from public.emotion_spaces
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_time_machine_periods as
select * from public.time_machine_periods
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_countries as
select * from public.countries
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_rising_stars as
select * from public.rising_stars
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_creator_spotlight as
select * from public.creator_spotlight
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_sound_waves as
select * from public.sound_waves
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_hidden_vault as
select * from public.hidden_vault_items
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_community_picks as
select * from public.community_picks
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_ai_recommendations as
select * from public.ai_recommendations
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_daily_journeys as
select * from public.daily_journeys
where status = 'active'
order by created_at desc;
create or replace view public.active_explore_challenges as
select * from public.explore_challenges
where status = 'active'
order by priority asc, created_at desc;
create or replace view public.active_tunex_originals as
select * from public.tunex_originals
where status = 'active'
order by priority asc, created_at desc;
-- ============================================
-- Enable Realtime for all tables
-- ============================================
alter publication supabase_realtime add table explore_collections;
alter publication supabase_realtime add table story_cards;
alter publication supabase_realtime add table music_universe_categories;
alter publication supabase_realtime add table energy_levels;
alter publication supabase_realtime add table emotion_spaces;
alter publication supabase_realtime add table time_machine_periods;
alter publication supabase_realtime add table countries;
alter publication supabase_realtime add table country_music;
alter publication supabase_realtime add table rising_stars;
alter publication supabase_realtime add table creator_spotlight;
alter publication supabase_realtime add table sound_waves;
alter publication supabase_realtime add table hidden_vault_items;
alter publication supabase_realtime add table community_picks;
alter publication supabase_realtime add table ai_recommendations;
alter publication supabase_realtime add table daily_journeys;
alter publication supabase_realtime add table explore_challenges;
alter publication supabase_realtime add table tunex_originals;
-- ============================================
-- RLS Policies
-- ============================================

-- All tables are service-role accessible; public read via anon key for active records
-- The service role client handles all writes

-- explore_collections
alter table public.explore_collections enable row level security;
create policy "anon_can_read_active_collections" on public.explore_collections for select using (status = 'active');
create policy "admins_can_manage_collections" on public.explore_collections for all using (auth.uid() is not null);
-- story_cards
alter table public.story_cards enable row level security;
create policy "anon_can_read_active_stories" on public.story_cards for select using (status = 'active');
create policy "admins_can_manage_stories" on public.story_cards for all using (auth.uid() is not null);
-- music_universe_categories
alter table public.music_universe_categories enable row level security;
create policy "anon_can_read_active_universe" on public.music_universe_categories for select using (status = 'active');
create policy "admins_can_manage_universe" on public.music_universe_categories for all using (auth.uid() is not null);
-- energy_levels
alter table public.energy_levels enable row level security;
create policy "anon_can_read_active_energy" on public.energy_levels for select using (status = 'active');
create policy "admins_can_manage_energy" on public.energy_levels for all using (auth.uid() is not null);
-- emotion_spaces
alter table public.emotion_spaces enable row level security;
create policy "anon_can_read_active_emotions" on public.emotion_spaces for select using (status = 'active');
create policy "admins_can_manage_emotions" on public.emotion_spaces for all using (auth.uid() is not null);
-- time_machine_periods
alter table public.time_machine_periods enable row level security;
create policy "anon_can_read_active_periods" on public.time_machine_periods for select using (status = 'active');
create policy "admins_can_manage_periods" on public.time_machine_periods for all using (auth.uid() is not null);
-- countries
alter table public.countries enable row level security;
create policy "anon_can_read_active_countries" on public.countries for select using (status = 'active');
create policy "admins_can_manage_countries" on public.countries for all using (auth.uid() is not null);
-- country_music
alter table public.country_music enable row level security;
create policy "anon_can_read_country_music" on public.country_music for select using (true);
create policy "admins_can_manage_country_music" on public.country_music for all using (auth.uid() is not null);
-- rising_stars
alter table public.rising_stars enable row level security;
create policy "anon_can_read_active_rising_stars" on public.rising_stars for select using (status = 'active');
create policy "admins_can_manage_rising_stars" on public.rising_stars for all using (auth.uid() is not null);
-- creator_spotlight
alter table public.creator_spotlight enable row level security;
create policy "anon_can_read_active_creator_spotlight" on public.creator_spotlight for select using (status = 'active');
create policy "admins_can_manage_creator_spotlight" on public.creator_spotlight for all using (auth.uid() is not null);
-- sound_waves
alter table public.sound_waves enable row level security;
create policy "anon_can_read_active_sound_waves" on public.sound_waves for select using (status = 'active');
create policy "admins_can_manage_sound_waves" on public.sound_waves for all using (auth.uid() is not null);
-- hidden_vault_items
alter table public.hidden_vault_items enable row level security;
create policy "anon_can_read_active_hidden_vault" on public.hidden_vault_items for select using (status = 'active');
create policy "admins_can_manage_hidden_vault" on public.hidden_vault_items for all using (auth.uid() is not null);
-- community_picks
alter table public.community_picks enable row level security;
create policy "anon_can_read_active_community_picks" on public.community_picks for select using (status = 'active');
create policy "admins_can_manage_community_picks" on public.community_picks for all using (auth.uid() is not null);
-- ai_recommendations
alter table public.ai_recommendations enable row level security;
create policy "anon_can_read_active_ai_recs" on public.ai_recommendations for select using (status = 'active');
create policy "admins_can_manage_ai_recs" on public.ai_recommendations for all using (auth.uid() is not null);
create policy "users_can_read_own_ai_recs" on public.ai_recommendations for select using (auth.uid()::text = user_id);
-- daily_journeys
alter table public.daily_journeys enable row level security;
create policy "anon_can_read_active_daily_journeys" on public.daily_journeys for select using (status = 'active');
create policy "admins_can_manage_daily_journeys" on public.daily_journeys for all using (auth.uid() is not null);
-- explore_challenges
alter table public.explore_challenges enable row level security;
create policy "anon_can_read_active_challenges" on public.explore_challenges for select using (status = 'active');
create policy "admins_can_manage_challenges" on public.explore_challenges for all using (auth.uid() is not null);
-- tunex_originals
alter table public.tunex_originals enable row level security;
create policy "anon_can_read_active_originals" on public.tunex_originals for select using (status = 'active');
create policy "admins_can_manage_originals" on public.tunex_originals for all using (auth.uid() is not null);
