-- Fix RLS policies for login_locations table to be more secure
-- Only allow admins to read all locations, users can only read their own

-- Drop existing policies
drop policy if exists "Authenticated users can read login locations" on public.login_locations;
drop policy if exists "Users can upsert their own login location" on public.login_locations;

-- New policy: Users can only read their own location
create policy "Users can read their own login location"
    on public.login_locations
    for select
    to authenticated
    using (auth.uid()::text = user_id);

-- New policy: Users can insert/update their own location
create policy "Users can upsert their own login location"
    on public.login_locations
    for all
    to authenticated
    with check (auth.uid()::text = user_id);

-- Service role retains full access (already exists, no change needed)
