-- ============================================================================
-- TuneX — Artist Auto-Detection & Enrichment Command Center Enhancements
-- ============================================================================
-- 1. Extends artist_detection_jobs status ('paused') and trigger_type
--    ('full_scan', 'missing_data_scan', 'song_discovery').
-- 2. Extends artist_detection_logs action check constraint for merge, image
--    integrity, song discovery, settings, pause/resume auditability.
-- 3. Provides transactional, advisory-locked public.merge_artists_atomic RPC
--    that preserves all song credits, song_artists links, albums, and follows.
-- 4. Seeds default artist_auto_detection_settings in public.app_settings.
-- ============================================================================

-- 1. Extend artist_detection_jobs constraints
alter table public.artist_detection_jobs
  drop constraint if exists artist_detection_jobs_status_check;

alter table public.artist_detection_jobs
  add constraint artist_detection_jobs_status_check
  check (status in (
    'pending',
    'detecting',
    'paused',
    'completed',
    'completed_with_errors',
    'failed',
    'cancelled'
  ));

alter table public.artist_detection_jobs
  drop constraint if exists artist_detection_jobs_trigger_type_check;

alter table public.artist_detection_jobs
  add constraint artist_detection_jobs_trigger_type_check
  check (trigger_type in (
    'manual',
    'full_scan',
    'missing_data_scan',
    'song_discovery',
    'retry_failed',
    'single_artist',
    'song_upload',
    'bulk_import'
  ));

-- 2. Extend artist_detection_logs action constraint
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
    'merged',
    'image_flagged',
    'song_discovered',
    'settings_updated',
    'job_paused',
    'job_resumed',
    'error'
  ));

-- 3. Concurrency-safe, relationship-preserving artist merge RPC
create or replace function public.merge_artists_atomic(
  p_primary_id uuid,
  p_duplicate_id uuid,
  p_merged_fields jsonb default '{}'::jsonb,
  p_admin_id uuid default null
)
returns table (
  primary_id uuid,
  duplicate_id uuid,
  moved_song_artists integer,
  merged_song_artists integer,
  moved_song_credits integer,
  moved_songs integer,
  moved_albums integer,
  moved_follows integer
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_primary public.artists%rowtype;
  v_dup public.artists%rowtype;
  v_lock_first uuid;
  v_lock_second uuid;
  v_moved_sa integer := 0;
  v_merged_sa integer := 0;
  v_moved_sc integer := 0;
  v_moved_songs integer := 0;
  v_moved_albums integer := 0;
  v_moved_follows integer := 0;
  v_new_aliases text[];
  v_new_ext jsonb;
  v_new_socials jsonb;
  v_now timestamptz := now();
begin
  if p_primary_id is null or p_duplicate_id is null then
    raise exception 'Both primary_id and duplicate_id are required';
  end if;

  if p_primary_id = p_duplicate_id then
    raise exception 'Cannot merge an artist with itself';
  end if;

  -- Deterministic lock ordering to avoid deadlocks
  v_lock_first := least(p_primary_id, p_duplicate_id);
  v_lock_second := greatest(p_primary_id, p_duplicate_id);
  perform pg_advisory_xact_lock(hashtext('tunex_artist_merge:' || v_lock_first::text));
  perform pg_advisory_xact_lock(hashtext('tunex_artist_merge:' || v_lock_second::text));

  select * into v_primary
  from public.artists
  where id = p_primary_id and deleted_at is null
  for update;

  if not found then
    raise exception 'Primary artist % not found or already deleted', p_primary_id;
  end if;

  select * into v_dup
  from public.artists
  where id = p_duplicate_id and deleted_at is null
  for update;

  if not found then
    raise exception 'Duplicate artist % not found or already deleted', p_duplicate_id;
  end if;

  -- 1) Merge song_artists where primary is already linked on the same song
  with merged_rows as (
    update public.song_artists sa_prim
    set roles = (
      select array_agg(distinct r)
      from unnest(coalesce(sa_prim.roles, array[sa_prim.role]) || coalesce(sa_dup.roles, array[sa_dup.role])) as r
      where r is not null
    )
    from public.song_artists sa_dup
    where sa_dup.artist_id = p_duplicate_id
      and sa_prim.artist_id = p_primary_id
      and sa_prim.song_id = sa_dup.song_id
    returning sa_prim.song_id
  )
  select count(*) into v_merged_sa from merged_rows;

  delete from public.song_artists sa_dup
  where sa_dup.artist_id = p_duplicate_id
    and exists (
      select 1 from public.song_artists sa_prim
      where sa_prim.song_id = sa_dup.song_id
        and sa_prim.artist_id = p_primary_id
    );

  -- Move remaining song_artists from duplicate to primary
  with moved_rows as (
    update public.song_artists
    set artist_id = p_primary_id
    where artist_id = p_duplicate_id
    returning song_id
  )
  select count(*) into v_moved_sa from moved_rows;

  -- 2) Re-point songs.artist_id
  with moved_s as (
    update public.songs
    set artist_id = p_primary_id,
        updated_at = v_now
    where artist_id = p_duplicate_id
    returning id
  )
  select count(*) into v_moved_songs from moved_s;

  -- 3) Re-point song_credits.artist_id
  with moved_c as (
    update public.song_credits
    set artist_id = p_primary_id,
        updated_at = v_now
    where artist_id = p_duplicate_id
    returning id
  )
  select count(*) into v_moved_sc from moved_c;

  -- 4) Re-point albums.artist_id
  with moved_a as (
    update public.albums
    set artist_id = p_primary_id,
        updated_at = v_now
    where artist_id = p_duplicate_id
    returning id
  )
  select count(*) into v_moved_albums from moved_a;

  -- 5) Merge artist_follows (artist_id is text) without violating (user_id, artist_id) unique constraint
  delete from public.artist_follows af_dup
  where af_dup.artist_id = p_duplicate_id::text
    and exists (
      select 1 from public.artist_follows af_prim
      where af_prim.user_id = af_dup.user_id
        and af_prim.artist_id = p_primary_id::text
    );

  with moved_f as (
    update public.artist_follows
    set artist_id = p_primary_id::text
    where artist_id = p_duplicate_id::text
    returning id
  )
  select count(*) into v_moved_follows from moved_f;

  -- 6) Re-point detection logs, enrichment audit logs, and remove conflicting staged results
  update public.artist_detection_logs
  set artist_id = p_primary_id
  where artist_id = p_duplicate_id;

  update public.artist_enrichment_audit_log
  set artist_id = p_primary_id
  where artist_id = p_duplicate_id;

  delete from public.artist_detection_results r_dup
  where r_dup.artist_id = p_duplicate_id
    and r_dup.status in ('pending', 'detecting', 'found', 'needs_review', 'failed')
    and exists (
      select 1 from public.artist_detection_results r_prim
      where r_prim.artist_id = p_primary_id
        and r_prim.field_name = r_dup.field_name
        and r_prim.status in ('pending', 'detecting', 'found', 'needs_review', 'failed')
    );

  update public.artist_detection_results
  set artist_id = p_primary_id,
      updated_at = v_now
  where artist_id = p_duplicate_id;

  -- 7) Merge aliases, external_ids, and chosen non-empty fields onto primary artist
  select coalesce(array_agg(distinct val), '{}'::text[])
  into v_new_aliases
  from (
    select unnest(coalesce(v_primary.aliases, '{}'::text[])) as val
    union all
    select unnest(coalesce(v_dup.aliases, '{}'::text[])) as val
    union all
    select v_dup.name as val
  ) t
  where val is not null
    and trim(val) <> ''
    and public.normalize_artist_name(val) <> public.normalize_artist_name(v_primary.name);

  v_new_ext := coalesce(v_dup.external_ids, '{}'::jsonb) || coalesce(v_primary.external_ids, '{}'::jsonb);
  v_new_socials := coalesce(v_dup.social_links, '{}'::jsonb) || coalesce(v_primary.social_links, '{}'::jsonb);

  update public.artists
  set
    display_name = coalesce(nullif(p_merged_fields->>'display_name', ''), v_primary.display_name, v_dup.display_name),
    bio = coalesce(nullif(p_merged_fields->>'bio', ''), nullif(v_primary.bio, ''), nullif(v_dup.bio, '')),
    country = coalesce(nullif(p_merged_fields->>'country', ''), nullif(v_primary.country, ''), nullif(v_dup.country, '')),
    genres = case
      when jsonb_typeof(p_merged_fields->'genres') = 'array' and jsonb_array_length(p_merged_fields->'genres') > 0
        then array(select jsonb_array_elements_text(p_merged_fields->'genres'))
      when cardinality(coalesce(v_primary.genres, '{}'::text[])) > 0 then v_primary.genres
      else coalesce(v_dup.genres, '{}'::text[])
    end,
    photo_url = coalesce(nullif(p_merged_fields->>'photo_url', ''), nullif(v_primary.photo_url, ''), nullif(v_dup.photo_url, '')),
    banner_url = coalesce(nullif(p_merged_fields->>'banner_url', ''), nullif(v_primary.banner_url, ''), nullif(v_dup.banner_url, '')),
    cover_image_url = coalesce(nullif(p_merged_fields->>'cover_image_url', ''), nullif(v_primary.cover_image_url, ''), nullif(v_dup.cover_image_url, '')),
    instagram_url = coalesce(nullif(p_merged_fields->>'instagram_url', ''), nullif(v_primary.instagram_url, ''), nullif(v_dup.instagram_url, '')),
    facebook_url = coalesce(nullif(p_merged_fields->>'facebook_url', ''), nullif(v_primary.facebook_url, ''), nullif(v_dup.facebook_url, '')),
    twitter_url = coalesce(nullif(p_merged_fields->>'twitter_url', ''), nullif(v_primary.twitter_url, ''), nullif(v_dup.twitter_url, '')),
    youtube_url = coalesce(nullif(p_merged_fields->>'youtube_url', ''), nullif(v_primary.youtube_url, ''), nullif(v_dup.youtube_url, '')),
    threads_url = coalesce(nullif(p_merged_fields->>'threads_url', ''), nullif(v_primary.threads_url, ''), nullif(v_dup.threads_url, '')),
    website_url = coalesce(nullif(p_merged_fields->>'website_url', ''), nullif(v_primary.website_url, ''), nullif(v_dup.website_url, '')),
    aliases = v_new_aliases,
    external_ids = v_new_ext,
    social_links = v_new_socials,
    duplicate_warning = null,
    updated_at = v_now
  where id = p_primary_id;

  -- 8) Soft-delete the duplicate artist (never hard-delete)
  update public.artists
  set
    deleted_at = v_now,
    is_active = false,
    published = false,
    duplicate_warning = null,
    review_notes = trim(both ' ' from coalesce(review_notes, '') || ' [Merged into ' || p_primary_id::text || ' at ' || v_now::text || ']'),
    updated_at = v_now
  where id = p_duplicate_id;

  -- 9) Audit log
  insert into public.artist_detection_logs (
    artist_id,
    raw_name,
    normalized_name,
    role,
    action,
    source,
    details,
    created_by
  ) values (
    p_primary_id,
    v_primary.name,
    coalesce(v_primary.normalized_name, public.normalize_artist_name(v_primary.name)),
    'primary',
    'merged',
    'admin_merge',
    jsonb_build_object(
      'merged_duplicate_id', p_duplicate_id,
      'merged_duplicate_name', v_dup.name,
      'moved_song_artists', v_moved_sa,
      'merged_song_artists', v_merged_sa,
      'moved_song_credits', v_moved_sc,
      'moved_songs', v_moved_songs,
      'moved_albums', v_moved_albums,
      'moved_follows', v_moved_follows
    ),
    p_admin_id
  );

  return query select
    p_primary_id,
    p_duplicate_id,
    v_moved_sa,
    v_merged_sa,
    v_moved_sc,
    v_moved_songs,
    v_moved_albums,
    v_moved_follows;
end;
$$;

grant execute on function public.merge_artists_atomic(uuid, uuid, jsonb, uuid) to authenticated, service_role;

-- 4. Seed default detection settings safely in app_settings
insert into public.app_settings (key, value, category, description, is_public)
values (
  'artist_auto_detection_settings',
  '{
    "enabledSources": {
      "musicbrainz": true,
      "wikidata": true,
      "wikipedia": true,
      "wikimedia_commons": true,
      "deezer": true,
      "official_website": true,
      "song_credits": true
    },
    "confidenceThreshold": 0.85,
    "duplicateSimilarityThreshold": 0.84,
    "automaticEnrichment": false,
    "manualApprovalRequired": true,
    "batchSize": 4,
    "retryLimit": 2,
    "scanFrequency": "manual",
    "imageValidationEnabled": true,
    "socialVerificationEnabled": true
  }'::jsonb,
  'artists',
  'Configuration for TuneX Artist Auto-Detection & Enrichment Command Center',
  false
)
on conflict (key) do nothing;
