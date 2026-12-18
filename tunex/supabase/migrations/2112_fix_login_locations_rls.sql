-- Fix login_locations RLS: restrict normal users to their own row only
-- The previous migration 2111 added an admin read policy but left a permissive
-- "Authenticated users can read login locations" policy that exposes all locations
-- to any authenticated user. This migration replaces it with row-level access.

-- Drop the overly permissive policy
drop policy if exists "Authenticated users can read login locations" on public.login_locations;

-- Normal users: can read only their own login location
create policy "Users can read own login location"
    on public.login_locations
    for select
    to authenticated
    using (auth.uid()::text = user_id);

-- Admins: can read all login locations (already exists from 2111, but recreate to be safe)
drop policy if exists "Admins can read all login locations" on public.login_locations;

create policy "Admins can read all login locations"
    on public.login_locations
    for select
    to authenticated
    using (public.is_active_admin());
