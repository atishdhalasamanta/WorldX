-- ============================================================================
-- TuneX Feature Requests & Feedback System
-- ============================================================================
-- This migration creates the feature_requests and feedback tables with proper RLS.
-- Safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. feature_requests table
-- ----------------------------------------------------------------------------
create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique default ('FEAT-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(floor(random() * 100000)::text, 5, '0')),
  user_id text not null,
  title text not null,
  description text not null,
  category text not null check (category in ('Music', 'Player', 'Artists', 'Movies', 'Playlists', 'Library', 'Download', 'Search', 'Account', 'UI/UX', 'Social', 'Other')),
  importance text not null default 'Useful' check (importance in ('Nice to have', 'Useful', 'Important', 'Very Important')),
  status text not null default 'Submitted' check (status in ('Submitted', 'Under Review', 'Planned', 'In Development', 'Released', 'Declined')),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  released_at timestamptz
);

create index if not exists feature_requests_user_id_idx on public.feature_requests(user_id);
create index if not exists feature_requests_status_idx on public.feature_requests(status);
create index if not exists feature_requests_category_idx on public.feature_requests(category);
create index if not exists feature_requests_importance_idx on public.feature_requests(importance);
create index if not exists feature_requests_created_at_idx on public.feature_requests(created_at desc);
create index if not exists feature_requests_request_number_idx on public.feature_requests(request_number);

alter table public.feature_requests enable row level security;

-- Users can view their own feature requests
drop policy if exists "feature_requests_select_own" on public.feature_requests;
create policy "feature_requests_select_own"
  on public.feature_requests for select
  using (user_id = auth.uid()::text);

-- Admins can view all feature requests
drop policy if exists "feature_requests_select_admin" on public.feature_requests;
create policy "feature_requests_select_admin"
  on public.feature_requests for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can insert their own feature requests
drop policy if exists "feature_requests_insert_own" on public.feature_requests;
create policy "feature_requests_insert_own"
  on public.feature_requests for insert
  with check (user_id = auth.uid()::text);

-- Admins can update any feature request
drop policy if exists "feature_requests_update_admin" on public.feature_requests;
create policy "feature_requests_update_admin"
  on public.feature_requests for update
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

alter publication supabase_realtime add table public.feature_requests;

-- ----------------------------------------------------------------------------
-- 2. feedback table
-- ----------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  type text not null check (type in ('General Feedback', 'Bug Report', 'Music Feedback', 'UI/UX Feedback', 'Suggestion', 'Other')),
  message text not null,
  rating integer check (rating >= 1 and rating <= 5),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_id_idx on public.feedback(user_id);
create index if not exists feedback_type_idx on public.feedback(type);
create index if not exists feedback_created_at_idx on public.feedback(created_at desc);

alter table public.feedback enable row level security;

-- Users can view their own feedback
drop policy if exists "feedback_select_own" on public.feedback;
create policy "feedback_select_own"
  on public.feedback for select
  using (user_id = auth.uid()::text);

-- Admins can view all feedback
drop policy if exists "feedback_select_admin" on public.feedback;
create policy "feedback_select_admin"
  on public.feedback for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can insert their own feedback
drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own"
  on public.feedback for insert
  with check (user_id = auth.uid()::text);

alter publication supabase_realtime add table public.feedback;

-- ----------------------------------------------------------------------------
-- 3. Helper function to update updated_at on feature_requests
-- ----------------------------------------------------------------------------
create or replace function public.update_feature_requests_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists feature_requests_updated_at on public.feature_requests;
create trigger feature_requests_updated_at
  before update on public.feature_requests
  for each row
  execute function public.update_feature_requests_updated_at();
