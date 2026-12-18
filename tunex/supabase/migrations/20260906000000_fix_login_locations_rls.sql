-- Fix RLS on login_locations so normal authenticated users cannot read the full table
-- World Map APIs continue to use service_role / server-side admin checks.

drop policy if exists "Authenticated users can read login locations" on public.login_locations;

create policy "Users can read own login location"
    on public.login_locations
    for select
    to authenticated
    using (auth.uid()::text = user_id);

drop policy if exists "Users can upsert their own login location" on public.login_locations;

create policy "Users can upsert own login location"
    on public.login_locations
    for all
    to authenticated
    using (auth.uid()::text = user_id)
    with check (auth.uid()::text = user_id);
