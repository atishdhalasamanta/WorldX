-- Add missing columns to login_locations per spec
-- clerk_user_id, user_type, logout_at

alter table public.login_locations
  add column if not exists clerk_user_id text,
  add column if not exists user_type text,
  add column if not exists logout_at timestamp with time zone;

comment on column public.login_locations.clerk_user_id is 'Clerk user identifier for cross-referencing';
comment on column public.login_locations.user_type is 'User type: user, admin, etc.';
comment on column public.login_locations.logout_at is 'Timestamp of explicit logout, null while online';

-- Indexes for new columns
create index if not exists idx_login_locations_clerk_user_id on public.login_locations(clerk_user_id);
create index if not exists idx_login_locations_user_type on public.login_locations(user_type);
create index if not exists idx_login_locations_logout_at on public.login_locations(logout_at);
