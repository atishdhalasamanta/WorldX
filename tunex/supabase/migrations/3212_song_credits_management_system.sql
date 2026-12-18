-- ============================================================================
-- TuneX — Song Credits & Contributors Management System
-- ============================================================================
-- 1. Creates public.song_credits as the authoritative, normalized per-credit
--    table supporting multiple singers, featured artists, composers, producers,
--    lyricists, songwriters, arrangers, and remixers.
-- 2. Preserves exact official_role labels, source attribution, source_url,
--    verification_status, verified_by, verified_at, and editorial notes.
-- 3. Enforces duplicate prevention via unique indexes on
--    (song_id, role_category, artist_id) and (song_id, role_category, normalized_name).
-- 4. Expands public.song_artists role constraints and updates auto_link_song_artists()
--    so non-performer roles are never clobbered.
-- 5. Provides atomic RPC public.save_song_credits_atomic(...) to persist
--    song_credits, rebuild song_artists, and sync songs summary fields.
-- 6. Seeds initial song_credits strictly from existing database records
--    (song_artists + songs.composer/lyricist/featured_artists) marked as
--    unverified — never guessing or inventing contributors.
-- ============================================================================

-- 1. Create public.song_credits
create table if not exists public.song_credits (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  artist_id uuid references public.artists(id) on delete set null,
  contributor_name text not null,
  normalized_name text not null,
  role_category text not null check (
    role_category in (
      'singer',
      'featured_artist',
      'composer',
      'producer',
      'lyricist',
      'songwriter',
      'arranger',
      'remixer'
    )
  ),
  official_role text not null,
  source text not null default 'manual_admin',
  source_url text,
  verification_status text not null default 'unverified' check (
    verification_status in ('verified', 'unverified', 'pending_review', 'disputed')
  ),
  verified_by uuid references public.admin_accounts(id) on delete set null,
  verified_at timestamptz,
  position integer not null default 0,
  notes text,
  created_by uuid references public.admin_accounts(id) on delete set null,
  updated_by uuid references public.admin_accounts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes & duplicate-prevention constraints
create unique index if not exists song_credits_unique_artist_role_idx
  on public.song_credits (song_id, role_category, artist_id)
  where artist_id is not null;

create unique index if not exists song_credits_unique_name_role_idx
  on public.song_credits (song_id, role_category, normalized_name);

create index if not exists song_credits_song_pos_idx
  on public.song_credits (song_id, position, created_at);

create index if not exists song_credits_artist_idx
  on public.song_credits (artist_id)
  where artist_id is not null;

create index if not exists song_credits_verification_idx
  on public.song_credits (verification_status, role_category);

create index if not exists song_credits_verified_by_idx
  on public.song_credits (verified_by)
  where verified_by is not null;

create index if not exists song_credits_created_by_idx
  on public.song_credits (created_by)
  where created_by is not null;

create index if not exists song_credits_updated_by_idx
  on public.song_credits (updated_by)
  where updated_by is not null;

-- Trigger to auto-normalize contributor_name and touch updated_at
create or replace function public.song_credits_before_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  NEW.contributor_name := trim(regexp_replace(coalesce(NEW.contributor_name, ''), '\s+', ' ', 'g'));
  if NEW.contributor_name = '' then
    raise exception 'contributor_name cannot be empty';
  end if;

  NEW.official_role := trim(regexp_replace(coalesce(NEW.official_role, ''), '\s+', ' ', 'g'));
  if NEW.official_role = '' then
    NEW.official_role := initcap(replace(NEW.role_category, '_', ' '));
  end if;

  NEW.normalized_name := public.normalize_artist_name(NEW.contributor_name);
  if NEW.normalized_name = '' then
    NEW.normalized_name := lower(NEW.contributor_name);
  end if;

  NEW.source := coalesce(nullif(trim(NEW.source), ''), 'manual_admin');

  if NEW.verification_status = 'verified' and NEW.verified_at is null then
    NEW.verified_at := now();
  elsif NEW.verification_status <> 'verified' then
    NEW.verified_at := null;
    NEW.verified_by := null;
  end if;

  if TG_OP = 'UPDATE' then
    NEW.updated_at := now();
  end if;

  return NEW;
end;
$$;

drop trigger if exists song_credits_before_write_trg on public.song_credits;
create trigger song_credits_before_write_trg
  before insert or update on public.song_credits
  for each row execute function public.song_credits_before_write();

-- RLS & Data API permissions
alter table public.song_credits enable row level security;

drop policy if exists "song_credits_public_read" on public.song_credits;
create policy "song_credits_public_read"
  on public.song_credits for select
  to anon
  using (
    exists (
      select 1
      from public.songs s
      where s.id = song_id
        and s.published = true
        and s.deleted_at is null
    )
  );

drop policy if exists "song_credits_admin_select" on public.song_credits;
drop policy if exists "song_credits_authenticated_read" on public.song_credits;
create policy "song_credits_authenticated_read"
  on public.song_credits for select
  to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1
      from public.songs s
      where s.id = song_id
        and s.published = true
        and s.deleted_at is null
    )
  );

drop policy if exists "song_credits_admin_insert" on public.song_credits;
create policy "song_credits_admin_insert"
  on public.song_credits for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "song_credits_admin_update" on public.song_credits;
create policy "song_credits_admin_update"
  on public.song_credits for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "song_credits_admin_delete" on public.song_credits;
create policy "song_credits_admin_delete"
  on public.song_credits for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.song_credits to anon, authenticated;
grant insert, update, delete on public.song_credits to authenticated;
grant all on public.song_credits to service_role;

-- 2. Expand public.song_artists role constraint to support all credit roles
alter table public.song_artists
  drop constraint if exists song_artists_role_check;

alter table public.song_artists
  add constraint song_artists_role_check
  check (
    role in (
      'primary',
      'singer',
      'featured',
      'featured_artist',
      'collaborator',
      'composer',
      'producer',
      'lyricist',
      'songwriter',
      'arranger',
      'remixer'
    )
  );

-- 3. Harden auto_link_song_artists() so it respects tunex.skip_auto_link
--    and never deletes non-performer roles (composer, producer, lyricist, songwriter, arranger, remixer)
create or replace function public.auto_link_song_artists()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_raw_name text;
  v_name text;
  v_norm text;
  v_slug text;
  v_new_id uuid;
  v_artist_id uuid;
  v_primary_artist_id uuid;
  v_artist_ids uuid[] := '{}'::uuid[];
  v_featured_ids uuid[] := '{}'::uuid[];
  v_pos integer := 0;
  v_existing_roles text[];
begin
  if current_setting('tunex.skip_auto_link', true) = '1' then
    return new;
  end if;

  -- Resolve main artists.
  for v_raw_name in
    select btrim(part)
    from regexp_split_to_table(coalesce(new.artist, ''), ',') as part
    where btrim(part) <> ''
  loop
    v_name := regexp_replace(btrim(v_raw_name), '\s+', ' ', 'g');
    v_norm := public.normalize_artist_name(v_name);
    if v_norm = '' then continue; end if;

    perform pg_advisory_xact_lock(hashtextextended(v_norm, 0));

    select a.id into v_artist_id
    from public.artists a
    where (
      public.normalize_artist_name(a.name) = v_norm
      or lower(coalesce(a.normalized_name, '')) = v_norm
      or exists (
        select 1 from unnest(coalesce(a.aliases, '{}'::text[])) alias
        where public.normalize_artist_name(alias) = v_norm
      )
    )
      and a.deleted_at is null
    order by a.is_verified desc, a.created_at asc
    limit 1;

    if v_artist_id is null then
      v_new_id := gen_random_uuid();
      v_slug := trim(both '-' from regexp_replace(v_norm, '[^a-z0-9]+', '-', 'g'));
      if coalesce(v_slug, '') = '' then
        v_slug := 'artist-' || left(v_new_id::text, 8);
      end if;
      if exists (select 1 from public.artists where slug = v_slug) then
        v_slug := v_slug || '-' || left(v_new_id::text, 8);
      end if;

      insert into public.artists (
        id, name, display_name, normalized_name, slug,
        verification_status, is_verified, is_active, published, visibility,
        auto_created, auto_detected_source, enrichment_status, metadata
      )
      values (
        v_new_id, v_name, v_name, v_norm, v_slug,
        'pending', false, true, true, 'public',
        true, 'song_upload', 'not_started',
        jsonb_build_object('auto_created', true, 'created_by', 'song_upload')
      );
      v_artist_id := v_new_id;
    end if;

    if not (v_artist_id = any(v_artist_ids)) then
      v_artist_ids := array_append(v_artist_ids, v_artist_id);
    end if;
  end loop;

  -- Resolve featured artists separately, preserving their featured role.
  for v_raw_name in
    select btrim(part)
    from regexp_split_to_table(coalesce(new.featured_artists, ''), ',') as part
    where btrim(part) <> ''
  loop
    v_name := regexp_replace(btrim(v_raw_name), '\s+', ' ', 'g');
    v_norm := public.normalize_artist_name(v_name);
    if v_norm = '' then continue; end if;

    perform pg_advisory_xact_lock(hashtextextended(v_norm, 0));

    select a.id into v_artist_id
    from public.artists a
    where (
      public.normalize_artist_name(a.name) = v_norm
      or lower(coalesce(a.normalized_name, '')) = v_norm
      or exists (
        select 1 from unnest(coalesce(a.aliases, '{}'::text[])) alias
        where public.normalize_artist_name(alias) = v_norm
      )
    )
      and a.deleted_at is null
    order by a.is_verified desc, a.created_at asc
    limit 1;

    if v_artist_id is null then
      v_new_id := gen_random_uuid();
      v_slug := trim(both '-' from regexp_replace(v_norm, '[^a-z0-9]+', '-', 'g'));
      if coalesce(v_slug, '') = '' then
        v_slug := 'artist-' || left(v_new_id::text, 8);
      end if;
      if exists (select 1 from public.artists where slug = v_slug) then
        v_slug := v_slug || '-' || left(v_new_id::text, 8);
      end if;

      insert into public.artists (
        id, name, display_name, normalized_name, slug,
        verification_status, is_verified, is_active, published, visibility,
        auto_created, auto_detected_source, enrichment_status, metadata
      )
      values (
        v_new_id, v_name, v_name, v_norm, v_slug,
        'pending', false, true, true, 'public',
        true, 'song_upload', 'not_started',
        jsonb_build_object('auto_created', true, 'created_by', 'song_upload')
      );
      v_artist_id := v_new_id;
    end if;

    if not (v_artist_id = any(v_artist_ids))
       and not (v_artist_id = any(v_featured_ids)) then
      v_featured_ids := array_append(v_featured_ids, v_artist_id);
    end if;
  end loop;

  if coalesce(array_length(v_artist_ids, 1), 0) = 0
     and coalesce(array_length(v_featured_ids, 1), 0) = 0 then
    return new;
  end if;

  v_primary_artist_id := coalesce(v_artist_ids[1], v_featured_ids[1]);

  update public.songs
  set artist_id = v_primary_artist_id
  where id = new.id
    and artist_id is distinct from v_primary_artist_id;

  -- Only remove stale performer/featured links; preserve composer/producer/lyricist/songwriter/arranger/remixer links
  delete from public.song_artists
  where song_id = new.id
    and role in ('primary', 'singer', 'collaborator', 'featured', 'featured_artist')
    and not (
      artist_id = any(v_artist_ids)
      or artist_id = any(v_featured_ids)
    );

  v_pos := 0;
  foreach v_artist_id in array v_artist_ids loop
    select coalesce(sa.roles, '{}'::text[]) into v_existing_roles
    from public.song_artists sa
    where sa.song_id = new.id and sa.artist_id = v_artist_id;

    insert into public.song_artists (song_id, artist_id, position, role, roles)
    values (
      new.id,
      v_artist_id,
      v_pos,
      case when v_pos = 0 then 'primary' else 'collaborator' end,
      array(
        select distinct r from unnest(
          coalesce(v_existing_roles, '{}'::text[]) || array[case when v_pos = 0 then 'primary' else 'collaborator' end]::text[]
        ) as r
      )
    )
    on conflict (song_id, artist_id)
    do update set position = excluded.position, role = excluded.role, roles = excluded.roles;
    v_pos := v_pos + 1;
  end loop;

  foreach v_artist_id in array v_featured_ids loop
    select coalesce(sa.roles, '{}'::text[]) into v_existing_roles
    from public.song_artists sa
    where sa.song_id = new.id and sa.artist_id = v_artist_id;

    insert into public.song_artists (song_id, artist_id, position, role, roles)
    values (
      new.id,
      v_artist_id,
      v_pos,
      'featured',
      array(
        select distinct r from unnest(
          coalesce(v_existing_roles, '{}'::text[]) || array['featured']::text[]
        ) as r
      )
    )
    on conflict (song_id, artist_id)
    do update set position = excluded.position, role = excluded.role, roles = excluded.roles;
    v_pos := v_pos + 1;
  end loop;

  return new;
end;
$$;

-- 4. Atomic RPC to save song_credits, rebuild song_artists, and sync songs summary fields
create or replace function public.save_song_credits_atomic(
  p_song_id uuid,
  p_credits jsonb,
  p_admin_id uuid default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_song_exists boolean;
  v_singer_names text;
  v_featured_names text;
  v_composer_names text;
  v_lyricist_names text;
  v_primary_artist_id uuid;
  v_dup_artist_count integer;
  v_dup_name_count integer;
  v_saved_count integer;
begin
  perform pg_advisory_xact_lock(hashtext('tunex_song_credits:' || p_song_id::text));
  perform pg_advisory_xact_lock(hashtext('tunex_song_artists:' || p_song_id::text));
  perform set_config('tunex.skip_auto_link', '1', true);

  select exists(select 1 from public.songs where id = p_song_id) into v_song_exists;
  if not v_song_exists then
    raise exception 'Song not found: %', p_song_id;
  end if;

  if p_credits is null then
    p_credits := '[]'::jsonb;
  end if;

  -- Validate no duplicate (role_category, artist_id) or (role_category, normalized_name) in payload
  with parsed as (
    select
      x.id,
      x.artist_id,
      trim(regexp_replace(coalesce(x.contributor_name, ''), '\s+', ' ', 'g')) as contributor_name,
      public.normalize_artist_name(trim(regexp_replace(coalesce(x.contributor_name, ''), '\s+', ' ', 'g'))) as normalized_name,
      x.role_category,
      coalesce(nullif(trim(x.official_role), ''), initcap(replace(x.role_category, '_', ' '))) as official_role,
      coalesce(nullif(trim(x.source), ''), 'manual_admin') as source,
      nullif(trim(coalesce(x.source_url, '')), '') as source_url,
      coalesce(nullif(trim(x.verification_status), ''), 'unverified') as verification_status,
      coalesce(x.position, (row_number() over ())::integer - 1) as position,
      nullif(trim(coalesce(x.notes, '')), '') as notes
    from jsonb_to_recordset(p_credits) as x(
      id uuid,
      artist_id uuid,
      contributor_name text,
      role_category text,
      official_role text,
      source text,
      source_url text,
      verification_status text,
      position integer,
      notes text
    )
  )
  select
    coalesce((select count(*) from (select 1 from parsed where artist_id is not null group by role_category, artist_id having count(*) > 1) d1), 0),
    coalesce((select count(*) from (select 1 from parsed group by role_category, normalized_name having count(*) > 1) d2), 0)
  into v_dup_artist_count, v_dup_name_count;

  if v_dup_artist_count > 0 or v_dup_name_count > 0 then
    raise exception 'Duplicate contributor entry detected in the same credit role';
  end if;

  -- Clear and replace song_credits cleanly within transaction (preserving existing IDs if present)
  delete from public.song_credits where song_id = p_song_id;

  if jsonb_array_length(p_credits) > 0 then
    insert into public.song_credits (
      id,
      song_id,
      artist_id,
      contributor_name,
      normalized_name,
      role_category,
      official_role,
      source,
      source_url,
      verification_status,
      verified_by,
      verified_at,
      position,
      notes,
      created_by,
      updated_by
    )
    select
      coalesce(x.id, gen_random_uuid()),
      p_song_id,
      x.artist_id,
      trim(regexp_replace(coalesce(x.contributor_name, ''), '\s+', ' ', 'g')),
      public.normalize_artist_name(trim(regexp_replace(coalesce(x.contributor_name, ''), '\s+', ' ', 'g'))),
      x.role_category,
      coalesce(nullif(trim(x.official_role), ''), initcap(replace(x.role_category, '_', ' '))),
      coalesce(nullif(trim(x.source), ''), 'manual_admin'),
      nullif(trim(coalesce(x.source_url, '')), ''),
      coalesce(nullif(trim(x.verification_status), ''), 'unverified'),
      case when coalesce(x.verification_status, 'unverified') = 'verified' then p_admin_id else null end,
      case when coalesce(x.verification_status, 'unverified') = 'verified' then now() else null end,
      coalesce(x.position, (row_number() over ())::integer - 1),
      nullif(trim(coalesce(x.notes, '')), ''),
      p_admin_id,
      p_admin_id
    from jsonb_to_recordset(p_credits) as x(
      id uuid,
      artist_id uuid,
      contributor_name text,
      role_category text,
      official_role text,
      source text,
      source_url text,
      verification_status text,
      position integer,
      notes text
    )
    where trim(coalesce(x.contributor_name, '')) <> '';
  end if;

  -- Rebuild public.song_artists from linked artist_id credits
  delete from public.song_artists where song_id = p_song_id;

  with linked as (
    select
      sc.artist_id,
      sc.role_category,
      sc.position,
      case sc.role_category
        when 'singer' then 0
        when 'featured_artist' then 1
        when 'composer' then 2
        when 'producer' then 3
        when 'lyricist' then 4
        when 'songwriter' then 5
        when 'arranger' then 6
        when 'remixer' then 7
        else 9
      end as role_prio,
      row_number() over (partition by sc.role_category order by sc.position asc, sc.created_at asc) as role_rank
    from public.song_credits sc
    where sc.song_id = p_song_id
      and sc.artist_id is not null
  ),
  mapped as (
    select
      artist_id,
      role_prio,
      position,
      case
        when role_category = 'singer' and role_rank = 1 then 'primary'
        when role_category = 'singer' then 'collaborator'
        when role_category = 'featured_artist' then 'featured'
        else role_category
      end as sa_role
    from linked
  ),
  aggregated as (
    select
      artist_id,
      min(role_prio) as best_prio,
      min(position) as first_pos,
      (array_agg(sa_role order by role_prio asc, position asc))[1] as primary_role,
      array_agg(distinct sa_role) as all_roles
    from mapped
    group by artist_id
  ),
  ordered as (
    select
      artist_id,
      primary_role,
      all_roles,
      row_number() over (order by best_prio asc, first_pos asc) - 1 as final_pos
    from aggregated
  )
  insert into public.song_artists (song_id, artist_id, position, role, roles)
  select
    p_song_id,
    artist_id,
    final_pos,
    primary_role,
    all_roles
  from ordered;

  -- Compute summary columns on songs strictly from saved credits
  select
    string_agg(contributor_name, ', ' order by position asc, created_at asc) filter (where role_category = 'singer'),
    string_agg(contributor_name, ', ' order by position asc, created_at asc) filter (where role_category = 'featured_artist'),
    string_agg(contributor_name, ', ' order by position asc, created_at asc) filter (where role_category = 'composer'),
    string_agg(contributor_name, ', ' order by position asc, created_at asc) filter (where role_category = 'lyricist')
  into v_singer_names, v_featured_names, v_composer_names, v_lyricist_names
  from public.song_credits
  where song_id = p_song_id;

  select artist_id into v_primary_artist_id
  from public.song_credits
  where song_id = p_song_id
    and artist_id is not null
  order by
    case role_category
      when 'singer' then 0
      when 'featured_artist' then 1
      else 2
    end asc,
    position asc,
    created_at asc
  limit 1;

  update public.songs
  set
    artist = coalesce(nullif(v_singer_names, ''), artist),
    artist_id = v_primary_artist_id,
    featured_artists = nullif(v_featured_names, ''),
    composer = nullif(v_composer_names, ''),
    lyricist = nullif(v_lyricist_names, ''),
    updated_at = now()
  where id = p_song_id;

  select count(*) into v_saved_count from public.song_credits where song_id = p_song_id;

  return jsonb_build_object(
    'success', true,
    'song_id', p_song_id,
    'credits_count', v_saved_count,
    'primary_artist_id', v_primary_artist_id
  );
end;
$$;

revoke all on function public.save_song_credits_atomic(uuid, jsonb, uuid) from public;
grant execute on function public.save_song_credits_atomic(uuid, jsonb, uuid) to service_role;

-- 5. Seed initial song_credits strictly from existing database records (idempotent, never guesses)
insert into public.song_credits (
  song_id,
  artist_id,
  contributor_name,
  normalized_name,
  role_category,
  official_role,
  source,
  verification_status,
  position,
  notes
)
select
  sa.song_id,
  sa.artist_id,
  a.name,
  public.normalize_artist_name(a.name),
  case sa.role
    when 'featured' then 'featured_artist'
    when 'featured_artist' then 'featured_artist'
    when 'composer' then 'composer'
    when 'producer' then 'producer'
    when 'lyricist' then 'lyricist'
    when 'songwriter' then 'songwriter'
    when 'arranger' then 'arranger'
    when 'remixer' then 'remixer'
    else 'singer'
  end as role_category,
  case sa.role
    when 'primary' then 'Primary Artist'
    when 'collaborator' then 'Collaborating Artist'
    when 'featured' then 'Featured Artist'
    when 'featured_artist' then 'Featured Artist'
    when 'composer' then 'Composer'
    when 'producer' then 'Producer'
    when 'lyricist' then 'Lyricist'
    when 'songwriter' then 'Songwriter'
    when 'arranger' then 'Arranger'
    when 'remixer' then 'Remixer'
    else 'Singer'
  end as official_role,
  'legacy_song_artists',
  'unverified',
  sa.position,
  'Imported from existing song_artists link; pending source verification'
from public.song_artists sa
join public.artists a on a.id = sa.artist_id
where a.deleted_at is null
on conflict do nothing;

-- Seed existing songs.composer entries
insert into public.song_credits (
  song_id,
  artist_id,
  contributor_name,
  normalized_name,
  role_category,
  official_role,
  source,
  verification_status,
  position,
  notes
)
select
  s.id as song_id,
  matched.id as artist_id,
  trim(part) as contributor_name,
  public.normalize_artist_name(trim(part)) as normalized_name,
  'composer' as role_category,
  'Composer' as official_role,
  'song_metadata' as source,
  'unverified' as verification_status,
  (ord - 1)::integer as position,
  'Imported from songs.composer metadata column; pending source verification' as notes
from public.songs s
cross join lateral regexp_split_to_table(coalesce(s.composer, ''), '\s*,\s*') with ordinality as t(part, ord)
left join lateral (
  select a.id
  from public.artists a
  where a.deleted_at is null
    and (
      a.normalized_name = public.normalize_artist_name(trim(t.part))
      or public.normalize_artist_name(a.name) = public.normalize_artist_name(trim(t.part))
      or exists (
        select 1 from unnest(coalesce(a.aliases, '{}'::text[])) al
        where public.normalize_artist_name(al) = public.normalize_artist_name(trim(t.part))
      )
    )
  order by a.is_verified desc, a.created_at asc
  limit 1
) matched on true
where trim(t.part) <> ''
on conflict do nothing;

-- Seed existing songs.lyricist entries
insert into public.song_credits (
  song_id,
  artist_id,
  contributor_name,
  normalized_name,
  role_category,
  official_role,
  source,
  verification_status,
  position,
  notes
)
select
  s.id as song_id,
  matched.id as artist_id,
  trim(part) as contributor_name,
  public.normalize_artist_name(trim(part)) as normalized_name,
  'lyricist' as role_category,
  'Lyricist' as official_role,
  'song_metadata' as source,
  'unverified' as verification_status,
  (ord - 1)::integer as position,
  'Imported from songs.lyricist metadata column; pending source verification' as notes
from public.songs s
cross join lateral regexp_split_to_table(coalesce(s.lyricist, ''), '\s*,\s*') with ordinality as t(part, ord)
left join lateral (
  select a.id
  from public.artists a
  where a.deleted_at is null
    and (
      a.normalized_name = public.normalize_artist_name(trim(t.part))
      or public.normalize_artist_name(a.name) = public.normalize_artist_name(trim(t.part))
      or exists (
        select 1 from unnest(coalesce(a.aliases, '{}'::text[])) al
        where public.normalize_artist_name(al) = public.normalize_artist_name(trim(t.part))
      )
    )
  order by a.is_verified desc, a.created_at asc
  limit 1
) matched on true
where trim(t.part) <> ''
on conflict do nothing;

-- Seed existing songs.featured_artists entries
insert into public.song_credits (
  song_id,
  artist_id,
  contributor_name,
  normalized_name,
  role_category,
  official_role,
  source,
  verification_status,
  position,
  notes
)
select
  s.id as song_id,
  matched.id as artist_id,
  trim(part) as contributor_name,
  public.normalize_artist_name(trim(part)) as normalized_name,
  'featured_artist' as role_category,
  'Featured Artist' as official_role,
  'song_metadata' as source,
  'unverified' as verification_status,
  (ord - 1)::integer as position,
  'Imported from songs.featured_artists metadata column; pending source verification' as notes
from public.songs s
cross join lateral regexp_split_to_table(coalesce(s.featured_artists, ''), '\s*,\s*') with ordinality as t(part, ord)
left join lateral (
  select a.id
  from public.artists a
  where a.deleted_at is null
    and (
      a.normalized_name = public.normalize_artist_name(trim(t.part))
      or public.normalize_artist_name(a.name) = public.normalize_artist_name(trim(t.part))
      or exists (
        select 1 from unnest(coalesce(a.aliases, '{}'::text[])) al
        where public.normalize_artist_name(al) = public.normalize_artist_name(trim(t.part))
      )
    )
  order by a.is_verified desc, a.created_at asc
  limit 1
) matched on true
where trim(t.part) <> ''
on conflict do nothing;
