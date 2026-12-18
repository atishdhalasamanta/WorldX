-- ============================================================================
-- TuneX — Intelligent Automatic Artist Detection, Enrichment & Review System
-- ============================================================================
-- 1. Enhances public.artists with normalized_name, aliases, external_ids,
--    auto-creation tracking, enrichment status, and duplicate warnings.
-- 2. Enhances public.song_artists with role & roles[] while preserving the
--    existing composite primary key (song_id, artist_id) to prevent duplicates.
-- 3. Creates public.artist_detection_logs with RLS for auditability.
-- 4. Provides concurrency-safe atomic RPCs:
--      - public.normalize_artist_name(text)
--      - public.resolve_or_create_artist(...)
--      - public.sync_song_artists_atomic(...)
-- ============================================================================

-- 1. Deterministic SQL normalization helper (diacritic-insensitive + lowercase + collapsed whitespace)
create or replace function public.normalize_artist_name(p_input text)
returns text
language sql
immutable
set search_path = public
as $$
  select trim(
    regexp_replace(
      lower(
        translate(
          coalesce(p_input, ''),
          'ÁÀÂÄÃÅĀĂĄáàâäãåāăąÉÈÊËĒĔĖĘĚéèêëēĕėęěÍÌÎÏĨĪĬĮİíìîïĩīĭįıÓÒÔÖÕØŌŎŐóòôöõøōŏőÚÙÛÜŨŪŬŮŰŲúùûüũūŭůűųÑñÇçĆćČčŚśŠšŞşŹźŻżŽžÝýŸÿÐðÞþ’‘`´',
          'AAAAAAAAAaaaaaaaaEEEEEEEEEeeeeeeeeeIIIIIIIIIiiiiiiiiiOOOOOOOOOoooooooooUUUUUUUUUUuuuuuuuuuuNnCcCcCcSsSsSsZzZzZzYyYyDdPp'''''
        )
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- 2. Enhance public.artists table safely (nullable / safe defaults)
alter table public.artists
  add column if not exists normalized_name text,
  add column if not exists aliases text[] not null default '{}'::text[],
  add column if not exists external_ids jsonb not null default '{}'::jsonb,
  add column if not exists auto_created boolean not null default false,
  add column if not exists auto_detected_source text,
  add column if not exists enrichment_status text not null default 'not_started',
  add column if not exists last_enriched_at timestamptz,
  add column if not exists review_notes text,
  add column if not exists duplicate_warning jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'artists_enrichment_status_check'
      and conrelid = 'public.artists'::regclass
  ) then
    alter table public.artists
      add constraint artists_enrichment_status_check
      check (enrichment_status in ('not_started', 'enriched', 'partial', 'failed', 'skipped'));
  end if;
end $$;

-- Backfill normalized_name for all existing artists where null or blank
update public.artists
set normalized_name = public.normalize_artist_name(name)
where normalized_name is null or trim(normalized_name) = '';

-- Keep normalized_name synced automatically on insert/update
create or replace function public.sync_artist_normalized_name()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if TG_OP = 'INSERT' then
    if NEW.normalized_name is null or trim(NEW.normalized_name) = '' then
      NEW.normalized_name := public.normalize_artist_name(NEW.name);
    end if;
  elsif TG_OP = 'UPDATE' then
    if NEW.name is distinct from OLD.name and (NEW.normalized_name is null or NEW.normalized_name = OLD.normalized_name) then
      NEW.normalized_name := public.normalize_artist_name(NEW.name);
    elsif NEW.normalized_name is null or trim(NEW.normalized_name) = '' then
      NEW.normalized_name := public.normalize_artist_name(NEW.name);
    end if;
  end if;
  return NEW;
end;
$$;

drop trigger if exists artists_sync_normalized_name on public.artists;
create trigger artists_sync_normalized_name
  before insert or update on public.artists
  for each row execute function public.sync_artist_normalized_name();

-- Indexes for fast matching and admin dashboard filtering
create index if not exists artists_normalized_name_idx
  on public.artists (normalized_name)
  where deleted_at is null;

create index if not exists artists_aliases_gin_idx
  on public.artists using gin (aliases);

create index if not exists artists_external_ids_gin_idx
  on public.artists using gin (external_ids);

create index if not exists artists_auto_created_status_idx
  on public.artists (auto_created, verification_status, created_at desc)
  where deleted_at is null;

create index if not exists artists_duplicate_warning_idx
  on public.artists (created_at desc)
  where duplicate_warning is not null and deleted_at is null;

-- 3. Enhance public.song_artists with role & roles[] (keeping PK (song_id, artist_id))
alter table public.song_artists
  add column if not exists role text not null default 'primary',
  add column if not exists roles text[] not null default array['primary']::text[];

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'song_artists_role_check'
      and conrelid = 'public.song_artists'::regclass
  ) then
    alter table public.song_artists
      add constraint song_artists_role_check
      check (role in ('primary', 'featured', 'collaborator', 'composer', 'producer', 'lyricist'));
  end if;
end $$;

create index if not exists song_artists_role_idx
  on public.song_artists (song_id, role, position);

-- 4. Create public.artist_detection_logs table for full auditability
create table if not exists public.artist_detection_logs (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete set null,
  artist_id uuid references public.artists(id) on delete set null,
  raw_name text not null,
  normalized_name text not null,
  role text not null default 'primary',
  action text not null check (action in (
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
    'error'
  )),
  source text not null default 'song_upload',
  details jsonb not null default '{}'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists artist_detection_logs_created_at_idx
  on public.artist_detection_logs (created_at desc);

create index if not exists artist_detection_logs_artist_id_idx
  on public.artist_detection_logs (artist_id)
  where artist_id is not null;

create index if not exists artist_detection_logs_song_id_idx
  on public.artist_detection_logs (song_id)
  where song_id is not null;

create index if not exists artist_detection_logs_action_idx
  on public.artist_detection_logs (action, created_at desc);

alter table public.artist_detection_logs enable row level security;

drop policy if exists "admins_can_view_artist_detection_logs" on public.artist_detection_logs;
create policy "admins_can_view_artist_detection_logs"
  on public.artist_detection_logs for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "admins_can_insert_artist_detection_logs" on public.artist_detection_logs;
create policy "admins_can_insert_artist_detection_logs"
  on public.artist_detection_logs for insert
  to authenticated
  with check ((select public.is_admin()));

grant select, insert on public.artist_detection_logs to authenticated;
grant all on public.artist_detection_logs to service_role;

-- 5. Concurrency-safe atomic artist resolution & creation RPC
create or replace function public.resolve_or_create_artist(
  p_display_name text,
  p_normalized_name text,
  p_base_slug text,
  p_aliases text[] default '{}'::text[],
  p_external_ids jsonb default '{}'::jsonb,
  p_source text default 'song_upload',
  p_duplicate_warning jsonb default null
)
returns table (
  artist_id uuid,
  artist_name text,
  artist_slug text,
  created_new boolean,
  match_method text
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_display_name text;
  v_norm text;
  v_compact text;
  v_existing record;
  v_slug text;
  v_base_slug text;
  v_counter integer := 1;
  v_new_id uuid;
  v_mbid text;
  v_wikidata text;
  v_spotify text;
begin
  v_display_name := trim(regexp_replace(coalesce(p_display_name, ''), '\s+', ' ', 'g'));
  if v_display_name = '' then
    raise exception 'Artist display name cannot be empty';
  end if;

  v_norm := coalesce(nullif(trim(p_normalized_name), ''), public.normalize_artist_name(v_display_name));
  v_compact := regexp_replace(v_norm, '[^a-z0-9]', '', 'g');

  -- Serialize concurrent operations for the same normalized artist name
  perform pg_advisory_xact_lock(hashtext('tunex_artist_norm:' || v_norm));
  if length(v_compact) >= 4 then
    perform pg_advisory_xact_lock(hashtext('tunex_artist_compact:' || v_compact));
  end if;

  -- 1. Check verified external identifiers if supplied
  v_mbid := nullif(trim(coalesce(p_external_ids->>'musicbrainz_id', '')), '');
  v_wikidata := nullif(trim(coalesce(p_external_ids->>'wikidata_id', '')), '');
  v_spotify := nullif(trim(coalesce(p_external_ids->>'spotify_id', '')), '');

  if v_mbid is not null or v_wikidata is not null or v_spotify is not null then
    select a.id, a.name, a.slug into v_existing
    from public.artists a
    where a.deleted_at is null
      and (
        (v_mbid is not null and a.external_ids->>'musicbrainz_id' = v_mbid)
        or (v_wikidata is not null and a.external_ids->>'wikidata_id' = v_wikidata)
        or (v_spotify is not null and a.external_ids->>'spotify_id' = v_spotify)
      )
    order by a.created_at asc
    limit 1;

    if found then
      return query select v_existing.id, v_existing.name, v_existing.slug, false, 'matched_external_id'::text;
      return;
    end if;
  end if;

  -- 2. Check exact normalized name
  select a.id, a.name, a.slug into v_existing
  from public.artists a
  where a.deleted_at is null
    and (
      a.normalized_name = v_norm
      or public.normalize_artist_name(a.name) = v_norm
      or (a.display_name is not null and public.normalize_artist_name(a.display_name) = v_norm)
    )
  order by a.is_verified desc, a.created_at asc
  limit 1;

  if found then
    return query select v_existing.id, v_existing.name, v_existing.slug, false, 'matched_exact'::text;
    return;
  end if;

  -- 3. Check aliases array (case-insensitive / normalized)
  select a.id, a.name, a.slug into v_existing
  from public.artists a
  where a.deleted_at is null
    and exists (
      select 1
      from unnest(coalesce(a.aliases, '{}'::text[])) as al
      where public.normalize_artist_name(al) = v_norm
    )
  order by a.is_verified desc, a.created_at asc
  limit 1;

  if found then
    return query select v_existing.id, v_existing.name, v_existing.slug, false, 'matched_alias'::text;
    return;
  end if;

  -- 4. Check safe initials/punctuation compact match (only if >= 4 alphanumeric chars and no multi-artist ambiguity)
  if length(v_compact) >= 4 then
    select a.id, a.name, a.slug into v_existing
    from public.artists a
    where a.deleted_at is null
      and regexp_replace(coalesce(a.normalized_name, public.normalize_artist_name(a.name)), '[^a-z0-9]', '', 'g') = v_compact
    order by a.is_verified desc, a.created_at asc
    limit 1;

    if found then
      -- Record the spelling variation as an alias if not already present
      update public.artists
      set aliases = case
        when not (coalesce(aliases, '{}'::text[]) @> array[v_display_name])
          and public.normalize_artist_name(name) <> v_norm
        then array_append(coalesce(aliases, '{}'::text[]), v_display_name)
        else aliases
      end
      where id = v_existing.id;

      return query select v_existing.id, v_existing.name, v_existing.slug, false, 'matched_normalized'::text;
      return;
    end if;
  end if;

  -- 5. Generate unique SEO-friendly slug (advisory-locked on slug prefix)
  v_base_slug := regexp_replace(
    regexp_replace(lower(coalesce(nullif(trim(p_base_slug), ''), v_norm, v_display_name)), '[^a-z0-9-]+', '-', 'g'),
    '(^-+|-+$)',
    '',
    'g'
  );
  if v_base_slug is null or v_base_slug = '' then
    v_base_slug := 'artist';
  end if;

  perform pg_advisory_xact_lock(hashtext('tunex_artist_slug:' || v_base_slug));

  v_slug := v_base_slug;
  while exists (select 1 from public.artists where slug = v_slug) loop
    v_counter := v_counter + 1;
    v_slug := v_base_slug || '-' || v_counter;
  end loop;

  -- 6. Insert new auto-detected artist (pending review, never auto-verified)
  insert into public.artists (
    name,
    display_name,
    normalized_name,
    slug,
    aliases,
    external_ids,
    auto_created,
    auto_detected_source,
    enrichment_status,
    verification_status,
    verification_requested_at,
    is_verified,
    is_active,
    published,
    visibility,
    genres,
    followers,
    plays,
    duplicate_warning,
    metadata
  ) values (
    v_display_name,
    v_display_name,
    v_norm,
    v_slug,
    coalesce(p_aliases, '{}'::text[]),
    coalesce(p_external_ids, '{}'::jsonb),
    true,
    coalesce(nullif(trim(p_source), ''), 'song_upload'),
    'not_started',
    'pending',
    now(),
    false,
    true,
    true,
    'public',
    '{}'::text[],
    0,
    0,
    p_duplicate_warning,
    jsonb_build_object(
      'auto_created', true,
      'auto_detected_source', coalesce(nullif(trim(p_source), ''), 'song_upload'),
      'profile_completion', 'incomplete_pending_review'
    )
  )
  returning id into v_new_id;

  return query select v_new_id, v_display_name, v_slug, true, 'created_pending'::text;
end;
$$;

revoke all on function public.resolve_or_create_artist(text, text, text, text[], jsonb, text, jsonb) from public;
grant execute on function public.resolve_or_create_artist(text, text, text, text[], jsonb, text, jsonb) to service_role;

-- 6. Atomic transaction RPC to sync song_artists links without duplicates
create or replace function public.sync_song_artists_atomic(
  p_song_id uuid,
  p_links jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  -- Advisory lock per song_id to serialize concurrent edits on the same song
  perform pg_advisory_xact_lock(hashtext('tunex_song_artists:' || p_song_id::text));

  if p_links is null or jsonb_array_length(p_links) = 0 then
    delete from public.song_artists where song_id = p_song_id;
    return;
  end if;

  -- Remove stale artist associations not in the new set
  delete from public.song_artists sa
  where sa.song_id = p_song_id
    and not exists (
      select 1
      from jsonb_to_recordset(p_links) as x(artist_id uuid, position integer, role text, roles text[])
      where x.artist_id = sa.artist_id
    );

  -- Upsert deduplicated relationships
  insert into public.song_artists (song_id, artist_id, position, role, roles)
  select
    p_song_id,
    x.artist_id,
    coalesce(x.position, 0),
    coalesce(nullif(x.role, ''), 'primary'),
    coalesce(x.roles, array[coalesce(nullif(x.role, ''), 'primary')]::text[])
  from jsonb_to_recordset(p_links) as x(artist_id uuid, position integer, role text, roles text[])
  on conflict (song_id, artist_id) do update
  set
    position = excluded.position,
    role = excluded.role,
    roles = excluded.roles;
end;
$$;

revoke all on function public.sync_song_artists_atomic(uuid, jsonb) from public;
grant execute on function public.sync_song_artists_atomic(uuid, jsonb) to service_role;
