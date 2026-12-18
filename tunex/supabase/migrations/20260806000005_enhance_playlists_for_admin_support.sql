-- ============================================================================
-- Enhance playlists table to support admin playlists
-- ============================================================================
-- This migration adds fields to distinguish admin playlists from user playlists
-- and adds proper support for playlist ownership and management

-- Add admin playlist support fields
alter table public.playlists
  add column if not exists is_admin_playlist boolean not null default false,
  add column if not exists followers integer not null default 0,
  add column if not exists is_featured boolean not null default false,
  add column if not exists deleted_at timestamptz;

-- Add index for admin playlists
create index if not exists playlists_is_admin_playlist_idx on public.playlists(is_admin_playlist);
create index if not exists playlists_deleted_at_idx on public.playlists(deleted_at);

-- Update RLS policies to properly handle admin playlists
-- Drop existing policies first
drop policy if exists "playlists_select_own" on public.playlists;
drop policy if exists "playlists_select_public" on public.playlists;
drop policy if exists "playlists_insert_own" on public.playlists;
drop policy if exists "playlists_update_own" on public.playlists;
drop policy if exists "playlists_delete_own" on public.playlists;

-- Create enhanced policies
-- Users can view their own playlists and public playlists
drop policy if exists "users_can_view_playlists" on public.playlists;
create policy "users_can_view_playlists"
on public.playlists for select
using (
  user_id = auth.uid() 
  OR (visibility = 'public' AND deleted_at IS NULL)
);

-- Admins can view all playlists
drop policy if exists "admins_can_view_all_playlists" on public.playlists;
create policy "admins_can_view_all_playlists"
on public.playlists for select
using (
  EXISTS (
    SELECT 1 FROM admin_accounts
    WHERE supabase_user_id = auth.uid()
  )
);

-- Users can create their own playlists (not admin playlists)
drop policy if exists "users_can_insert_playlists" on public.playlists;
create policy "users_can_insert_playlists"
on public.playlists for insert
with check (
  user_id = auth.uid() 
  AND is_admin_playlist = false
);

-- Admins can create admin playlists
drop policy if exists "admins_can_insert_admin_playlists" on public.playlists;
create policy "admins_can_insert_admin_playlists"
on public.playlists for insert
with check (
  EXISTS (
    SELECT 1 FROM admin_accounts
    WHERE supabase_user_id = auth.uid()
  )
  AND is_admin_playlist = true
);

-- Users can update their own playlists (not admin playlists)
drop policy if exists "users_can_update_own_playlists" on public.playlists;
create policy "users_can_update_own_playlists"
on public.playlists for update
using (
  user_id = auth.uid() 
  AND is_admin_playlist = false
);

-- Admins can update any playlist
drop policy if exists "admins_can_update_playlists" on public.playlists;
create policy "admins_can_update_playlists"
on public.playlists for update
using (
  EXISTS (
    SELECT 1 FROM admin_accounts
    WHERE supabase_user_id = auth.uid()
  )
);

-- Users can delete their own playlists (not admin playlists)
drop policy if exists "users_can_delete_own_playlists" on public.playlists;
create policy "users_can_delete_own_playlists"
on public.playlists for delete
using (
  user_id = auth.uid() 
  AND is_admin_playlist = false
);

-- Admins can delete any playlist
drop policy if exists "admins_can_delete_playlists" on public.playlists;
create policy "admins_can_delete_playlists"
on public.playlists for delete
using (
  EXISTS (
    SELECT 1 FROM admin_accounts
    WHERE supabase_user_id = auth.uid()
  )
);

-- Add comment
comment on column public.playlists.is_admin_playlist is 'Flag to distinguish admin-created playlists from user playlists';
comment on column public.playlists.followers is 'Number of users following this playlist';
comment on column public.playlists.is_featured is 'Flag to feature this playlist on homepage';
comment on column public.playlists.deleted_at is 'Soft delete timestamp';