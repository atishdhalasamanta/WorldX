-- ============================================================================
-- TuneX — Artist Enrichment & Social Verification Audit Log
-- ============================================================================
-- Records per-artist, per-platform/field enrichment & verification attempts:
-- artist_id, platform, previous_value, new_value, verification_status,
-- source, checked_at, batch_id, details.
-- ============================================================================

create table if not exists public.artist_enrichment_audit_log (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  platform text not null,
  previous_value text,
  new_value text,
  verification_status text not null check (verification_status in (
    'verified',
    'unverified',
    'rejected',
    'not_found',
    'ambiguous',
    'updated',
    'skipped',
    'failed'
  )),
  source text not null,
  checked_at timestamptz not null default now(),
  batch_id text,
  details jsonb not null default '{}'::jsonb
);

create index if not exists artist_enrichment_audit_log_artist_idx
  on public.artist_enrichment_audit_log (artist_id, checked_at desc);

create index if not exists artist_enrichment_audit_log_platform_status_idx
  on public.artist_enrichment_audit_log (platform, verification_status, checked_at desc);

alter table public.artist_enrichment_audit_log enable row level security;

drop policy if exists "admins_can_view_artist_enrichment_audit_log" on public.artist_enrichment_audit_log;
create policy "admins_can_view_artist_enrichment_audit_log"
  on public.artist_enrichment_audit_log for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "admins_can_insert_artist_enrichment_audit_log" on public.artist_enrichment_audit_log;
create policy "admins_can_insert_artist_enrichment_audit_log"
  on public.artist_enrichment_audit_log for insert
  to authenticated
  with check ((select public.is_admin()));

grant select, insert on public.artist_enrichment_audit_log to authenticated;
grant all on public.artist_enrichment_audit_log to service_role;
