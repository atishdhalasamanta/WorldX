-- ============================================================================
-- TuneX — Artist Auto-Detection Jobs & Staged Field Results
-- ============================================================================
-- 1. public.artist_detection_jobs: resumable batch execution, concurrency lock,
--    progress tracking, and job history.
-- 2. public.artist_detection_results: per-artist, per-field candidate detection
--    results with source, confidence, status, and review timestamps.
-- 3. Extends public.artist_detection_logs action check constraint.
-- ============================================================================

create table if not exists public.artist_detection_jobs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending' check (status in (
    'pending',
    'detecting',
    'completed',
    'completed_with_errors',
    'failed',
    'cancelled'
  )),
  trigger_type text not null default 'manual' check (trigger_type in (
    'manual',
    'retry_failed',
    'single_artist',
    'song_upload',
    'bulk_import'
  )),
  target_filter text not null default 'all_missing',
  total_artists integer not null default 0,
  scanned_artists integer not null default 0,
  processed_artists integer not null default 0,
  found_count integer not null default 0,
  needs_review_count integer not null default 0,
  failed_count integer not null default 0,
  skipped_count integer not null default 0,
  artist_ids uuid[] not null default '{}'::uuid[],
  last_processed_index integer not null default 0,
  lock_key text,
  error_message text,
  error_details jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists artist_detection_jobs_active_lock_idx
  on public.artist_detection_jobs (lock_key)
  where status in ('pending', 'detecting') and lock_key is not null;

create index if not exists artist_detection_jobs_status_created_idx
  on public.artist_detection_jobs (status, created_at desc);

alter table public.artist_detection_jobs enable row level security;

drop policy if exists "admins_can_manage_artist_detection_jobs" on public.artist_detection_jobs;
create policy "admins_can_manage_artist_detection_jobs"
  on public.artist_detection_jobs for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select, insert, update on public.artist_detection_jobs to authenticated;
grant all on public.artist_detection_jobs to service_role;

create table if not exists public.artist_detection_results (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.artist_detection_jobs(id) on delete set null,
  artist_id uuid not null references public.artists(id) on delete cascade,
  field_name text not null check (field_name in (
    'photo_url',
    'banner_url',
    'cover_image_url',
    'bio',
    'country',
    'genres',
    'instagram_url',
    'facebook_url',
    'twitter_url',
    'youtube_url',
    'website_url',
    'threads_url'
  )),
  status text not null default 'pending' check (status in (
    'pending',
    'detecting',
    'found',
    'needs_review',
    'approved',
    'rejected',
    'failed'
  )),
  current_value text,
  detected_value text,
  detected_payload jsonb not null default '{}'::jsonb,
  source text,
  source_url text,
  confidence numeric(4,3) not null default 0.000,
  match_reason text,
  error_message text,
  retry_count integer not null default 0,
  detected_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  rejection_reason text,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists artist_detection_results_active_field_idx
  on public.artist_detection_results (artist_id, field_name)
  where status in ('pending', 'detecting', 'found', 'needs_review', 'failed');

create index if not exists artist_detection_results_status_detected_idx
  on public.artist_detection_results (status, detected_at desc);

create index if not exists artist_detection_results_artist_idx
  on public.artist_detection_results (artist_id, field_name, detected_at desc);

create index if not exists artist_detection_results_job_idx
  on public.artist_detection_results (job_id)
  where job_id is not null;

alter table public.artist_detection_results enable row level security;

drop policy if exists "admins_can_manage_artist_detection_results" on public.artist_detection_results;
create policy "admins_can_manage_artist_detection_results"
  on public.artist_detection_results for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select, insert, update, delete on public.artist_detection_results to authenticated;
grant all on public.artist_detection_results to service_role;

alter table public.artist_detection_logs
  drop constraint if exists artist_detection_logs_action_check;

alter table public.artist_detection_logs
  add constraint artist_detection_logs_action_check
  check (action in (
    'matched_exact',
    'matched_alias',
    'matched_external_id',
    'matched_normalized',
    'created_pending',
    'created_complete',
    'enriched',
    'enrichment_failed',
    'duplicate_warning',
    'duplicate_dismissed',
    'approved',
    'rejected',
    'detection_started',
    'detection_completed',
    'detection_failed',
    'field_approved',
    'field_rejected',
    'error'
  ));
