-- ============================================================================
-- TuneX Complete CMS Tables Migration
-- ============================================================================
-- This migration creates the missing tables for a complete dynamic CMS
-- Run this in the Supabase Dashboard > SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. genres table
-- ----------------------------------------------------------------------------
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  icon text,
  color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  cover_url text,
  cover_storage_path text,
  song_count integer default 0,
  is_featured boolean default false,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists genres_name_idx on public.genres (name);
create index if not exists genres_slug_idx on public.genres (slug);
create index if not exists genres_status_idx on public.genres (status);
create index if not exists genres_priority_idx on public.genres (priority);
alter table public.genres enable row level security;
create policy "genres_select_all" on public.genres for select using (true);
create policy "genres_insert_admin" on public.genres for insert with check (false);
create policy "genres_update_admin" on public.genres for update using (false);
create policy "genres_delete_admin" on public.genres for delete using (false);
alter publication supabase_realtime add table public.genres;
-- ----------------------------------------------------------------------------
-- 2. featured_items table
-- ----------------------------------------------------------------------------
create table if not exists public.featured_items (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('song','video','album','artist','playlist','genre')),
  item_id uuid not null,
  title text not null,
  subtitle text,
  cover_url text,
  cover_storage_path text,
  featured_by uuid references auth.users(id) on delete set null,
  featured_by_name text,
  featured_at timestamptz not null default now(),
  expires_at timestamptz,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','expired','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists featured_items_item_type_idx on public.featured_items (item_type);
create index if not exists featured_items_item_id_idx on public.featured_items (item_id);
create index if not exists featured_items_status_idx on public.featured_items (status);
create index if not exists featured_items_priority_idx on public.featured_items (priority);
create index if not exists featured_items_expires_at_idx on public.featured_items (expires_at);
alter table public.featured_items enable row level security;
create policy "featured_items_select_all" on public.featured_items for select using (true);
create policy "featured_items_insert_admin" on public.featured_items for insert with check (false);
create policy "featured_items_update_admin" on public.featured_items for update using (false);
create policy "featured_items_delete_admin" on public.featured_items for delete using (false);
alter publication supabase_realtime add table public.featured_items;
-- ----------------------------------------------------------------------------
-- 3. trending_items table
-- ----------------------------------------------------------------------------
create table if not exists public.trending_items (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('song','video','album','artist','playlist','genre')),
  item_id uuid not null,
  title text not null,
  subtitle text,
  cover_url text,
  cover_storage_path text,
  play_count integer default 0,
  like_count integer default 0,
  trend_score integer default 0,
  trend_direction text default 'rising' check (trend_direction in ('rising','stable','falling')),
  position integer not null default 0,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive')),
  period_start timestamptz not null default now(),
  period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists trending_items_item_type_idx on public.trending_items (item_type);
create index if not exists trending_items_item_id_idx on public.trending_items (item_id);
create index if not exists trending_items_status_idx on public.trending_items (status);
create index if not exists trending_items_position_idx on public.trending_items (position);
create index if not exists trending_items_trend_score_idx on public.trending_items (trend_score desc);
alter table public.trending_items enable row level security;
create policy "trending_items_select_all" on public.trending_items for select using (true);
create policy "trending_items_insert_admin" on public.trending_items for insert with check (false);
create policy "trending_items_update_admin" on public.trending_items for update using (false);
create policy "trending_items_delete_admin" on public.trending_items for delete using (false);
alter publication supabase_realtime add table public.trending_items;
-- ----------------------------------------------------------------------------
-- 4. announcements table
-- ----------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  type text not null default 'info' check (type in ('info','warning','success','error','maintenance','feature')),
  icon text,
  color text default '#dc2626',
  banner_url text,
  banner_storage_path text,
  link_url text,
  link_text text,
  target_audience text not null default 'all' check (target_audience in ('all','premium','free','artists','admins')),
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','scheduled','inactive','expired')),
  start_date timestamptz,
  end_date timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text,
  view_count integer default 0,
  click_count integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists announcements_type_idx on public.announcements (type);
create index if not exists announcements_status_idx on public.announcements (status);
create index if not exists announcements_priority_idx on public.announcements (priority);
create index if not exists announcements_start_date_idx on public.announcements (start_date);
create index if not exists announcements_end_date_idx on public.announcements (end_date);
alter table public.announcements enable row level security;
create policy "announcements_select_all" on public.announcements for select using (true);
create policy "announcements_insert_admin" on public.announcements for insert with check (false);
create policy "announcements_update_admin" on public.announcements for update using (false);
create policy "announcements_delete_admin" on public.announcements for delete using (false);
alter publication supabase_realtime add table public.announcements;
-- ----------------------------------------------------------------------------
-- 5. categories table
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  icon text,
  color text default '#dc2626',
  gradient_from text default '#dc2626',
  gradient_to text default '#f43f5e',
  cover_url text,
  cover_storage_path text,
  parent_id uuid references public.categories(id) on delete cascade,
  item_count integer default 0,
  is_featured boolean default false,
  priority integer not null default 0,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categories_name_idx on public.categories (name);
create index if not exists categories_slug_idx on public.categories (slug);
create index if not exists categories_parent_id_idx on public.categories (parent_id);
create index if not exists categories_status_idx on public.categories (status);
create index if not exists categories_priority_idx on public.categories (priority);
alter table public.categories enable row level security;
create policy "categories_select_all" on public.categories for select using (true);
create policy "categories_insert_admin" on public.categories for insert with check (false);
create policy "categories_update_admin" on public.categories for update using (false);
create policy "categories_delete_admin" on public.categories for delete using (false);
alter publication supabase_realtime add table public.categories;
-- ----------------------------------------------------------------------------
-- 6. recently_played table (separate from history for quick access)
-- ----------------------------------------------------------------------------
create table if not exists public.recently_played (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid references public.songs(id) on delete cascade,
  video_id uuid references public.video_songs(id) on delete cascade,
  title text,
  artist text,
  cover_url text,
  played_at timestamptz not null default now(),
  progress_seconds integer default 0,
  duration integer,
  constraint recently_played_target_check check (
    (song_id is not null and video_id is null) or
    (song_id is null and video_id is not null)
  )
);
create index if not exists recently_played_user_id_idx on public.recently_played (user_id);
create index if not exists recently_played_played_at_idx on public.recently_played (played_at desc);
create index if not exists recently_played_song_id_idx on public.recently_played (song_id);
create index if not exists recently_played_video_id_idx on public.recently_played (video_id);
alter table public.recently_played enable row level security;
create policy "recently_played_select_own" on public.recently_played for select using (auth.uid() = user_id);
create policy "recently_played_insert_own" on public.recently_played for insert with check (auth.uid() = user_id);
create policy "recently_played_update_own" on public.recently_played for update using (auth.uid() = user_id);
create policy "recently_played_delete_own" on public.recently_played for delete using (auth.uid() = user_id);
alter publication supabase_realtime add table public.recently_played;
-- ----------------------------------------------------------------------------
-- 7. Add missing columns to songs table for full CMS functionality
-- ----------------------------------------------------------------------------
alter table public.songs add column if not exists is_featured boolean default false;
alter table public.songs add column if not exists is_trending boolean default false;
alter table public.songs add column if not exists is_recommended boolean default false;
alter table public.songs add column if not exists published boolean default true;
alter table public.songs add column if not exists visibility text default 'public' check (visibility in ('public','private','unlisted'));
alter table public.songs add column if not exists display_order integer default 0;
alter table public.songs add column if not exists published_at timestamptz;
alter table public.songs add column if not exists deleted_at timestamptz;
alter table public.songs add column if not exists plays integer default 0;
alter table public.songs add column if not exists likes integer default 0;
alter table public.songs add column if not exists tags text[] default '{}';
alter table public.songs add column if not exists mood text;
alter table public.songs add column if not exists language text;
alter table public.songs add column if not exists metadata jsonb default '{}'::jsonb;
-- ----------------------------------------------------------------------------
-- 8. Add missing columns to video_songs table for full CMS functionality
-- ----------------------------------------------------------------------------
alter table public.video_songs add column if not exists is_featured boolean default false;
alter table public.video_songs add column if not exists is_trending boolean default false;
alter table public.video_songs add column if not exists is_recommended boolean default false;
alter table public.video_songs add column if not exists published boolean default true;
alter table public.video_songs add column if not exists visibility text default 'public' check (visibility in ('public','private','unlisted'));
alter table public.video_songs add column if not exists display_order integer default 0;
alter table public.video_songs add column if not exists published_at timestamptz;
alter table public.video_songs add column if not exists deleted_at timestamptz;
alter table public.video_songs add column if not exists plays integer default 0;
alter table public.video_songs add column if not exists likes integer default 0;
alter table public.video_songs add column if not exists tags text[] default '{}';
alter table public.video_songs add column if not exists mood text;
alter table public.video_songs add column if not exists language text;
alter table public.video_songs add column if not exists metadata jsonb default '{}'::jsonb;
-- ----------------------------------------------------------------------------
-- 9. Add missing columns to albums table for full CMS functionality
-- ----------------------------------------------------------------------------
alter table public.albums add column if not exists is_featured boolean default false;
alter table public.albums add column if not exists is_trending boolean default false;
alter table public.albums add column if not exists is_recommended boolean default false;
alter table public.albums add column if not exists published boolean default true;
alter table public.albums add column if not exists visibility text default 'public' check (visibility in ('public','private','unlisted'));
alter table public.albums add column if not exists display_order integer default 0;
alter table public.albums add column if not exists published_at timestamptz;
alter table public.albums add column if not exists deleted_at timestamptz;
alter table public.albums add column if not exists plays integer default 0;
alter table public.albums add column if not exists tags text[] default '{}';
alter table public.albums add column if not exists metadata jsonb default '{}'::jsonb;
-- ----------------------------------------------------------------------------
-- 10. Add missing columns to artists table for full CMS functionality
-- ----------------------------------------------------------------------------
alter table public.artists add column if not exists is_featured boolean default false;
alter table public.artists add column if not exists is_trending boolean default false;
alter table public.artists add column if not exists is_recommended boolean default false;
alter table public.artists add column if not exists published boolean default true;
alter table public.artists add column if not exists visibility text default 'public' check (visibility in ('public','private','unlisted'));
alter table public.artists add column if not exists display_order integer default 0;
alter table public.artists add column if not exists published_at timestamptz;
alter table public.artists add column if not exists deleted_at timestamptz;
alter table public.artists add column if not exists followers integer default 0;
alter table public.artists add column if not exists metadata jsonb default '{}'::jsonb;
-- ----------------------------------------------------------------------------
-- 11. Add missing columns to playlists table for full CMS functionality
-- ----------------------------------------------------------------------------
alter table public.playlists add column if not exists is_featured boolean default false;
alter table public.playlists add column if not exists is_trending boolean default false;
alter table public.playlists add column if not exists is_recommended boolean default false;
alter table public.playlists add column if not exists published boolean default true;
alter table public.playlists add column if not exists display_order integer default 0;
alter table public.playlists add column if not exists published_at timestamptz;
alter table public.playlists add column if not exists deleted_at timestamptz;
alter table public.playlists add column if not exists tags text[] default '{}';
alter table public.playlists add column if not exists metadata jsonb default '{}'::jsonb;
-- ----------------------------------------------------------------------------
-- 12. Auto-update triggers for new tables
-- ----------------------------------------------------------------------------
drop trigger if exists genres_touch_updated_at on public.genres;
create trigger genres_touch_updated_at before update on public.genres for each row execute function public.touch_updated_at();
drop trigger if exists featured_items_touch_updated_at on public.featured_items;
create trigger featured_items_touch_updated_at before update on public.featured_items for each row execute function public.touch_updated_at();
drop trigger if exists trending_items_touch_updated_at on public.trending_items;
create trigger trending_items_touch_updated_at before update on public.trending_items for each row execute function public.touch_updated_at();
drop trigger if exists announcements_touch_updated_at on public.announcements;
create trigger announcements_touch_updated_at before update on public.announcements for each row execute function public.touch_updated_at();
drop trigger if exists categories_touch_updated_at on public.categories;
create trigger categories_touch_updated_at before update on public.categories for each row execute function public.touch_updated_at();
-- ----------------------------------------------------------------------------
-- 13. Create views for active items
-- ----------------------------------------------------------------------------
create or replace view public.active_genres as
select * from public.genres
where status = 'active'
order by priority asc, name asc;
create or replace view public.active_featured_items as
select * from public.featured_items
where status = 'active' and (expires_at is null or expires_at > now())
order by priority asc, featured_at desc;
create or replace view public.active_trending_items as
select * from public.trending_items
where status = 'active'
order by trend_score desc, position asc;
create or replace view public.active_announcements as
select * from public.announcements
where status = 'active' and 
  (start_date is null or start_date <= now()) and 
  (end_date is null or end_date > now())
order by priority desc, created_at desc;
create or replace view public.active_categories as
select * from public.categories
where status = 'active'
order by priority asc, name asc;
create or replace view public.active_songs as
select * from public.songs
where status = 'active' and published = true and deleted_at is null
order by created_at desc;
create or replace view public.active_video_songs as
select * from public.video_songs
where status = 'active' and published = true and deleted_at is null
order by created_at desc;
create or replace view public.active_artists as
select * from public.artists
where published = true and deleted_at is null
order by created_at desc;
create or replace view public.active_albums as
select * from public.albums
where published = true and deleted_at is null
order by created_at desc;
create or replace view public.active_playlists as
select * from public.playlists
where visibility = 'public' and deleted_at is null
order by created_at desc;
