-- ============================================================================
-- TuneX — Make song_artists PK = (song_id, artist_id)
-- ============================================================================
-- This migration converts the song_artists junction table to use a composite
-- primary key on (song_id, artist_id) instead of the surrogate id column.
-- This enforces the authoritative many-to-many relationship and prevents
-- duplicate artist-song pairs at the database level.
-- Safe to run: idempotent.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Deduplicate any existing duplicate (song_id, artist_id) pairs
--    Keep the row with the smallest id (or lowest position) and remove others.
-- ----------------------------------------------------------------------------
with duplicates as (
  select ctid
  from public.song_artists sa
  where exists (
    select 1
    from public.song_artists sa2
    where sa2.song_id = sa.song_id
      and sa2.artist_id = sa.artist_id
      and (sa2.id < sa.id or (sa2.id = sa.id and sa2.position < sa.position))
  )
)
delete from public.song_artists where ctid in (select ctid from duplicates);

-- ----------------------------------------------------------------------------
-- 2. Drop the old primary key on id (if it exists)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.song_artists'::regclass
      and contype = 'p'
  ) then
    alter table public.song_artists drop constraint song_artists_pkey;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. Add composite primary key on (song_id, artist_id)
-- ----------------------------------------------------------------------------
alter table public.song_artists add primary key (song_id, artist_id);

-- ----------------------------------------------------------------------------
-- 4. Drop the now-unused unique constraint (PK subsumes it)
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.song_artists'::regclass
      and conname = 'song_artists_song_id_artist_id_key'
  ) then
    alter table public.song_artists drop constraint song_artists_song_id_artist_id_key;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 5. Verify the change
-- ----------------------------------------------------------------------------
select
  tc.constraint_name,
  tc.constraint_type,
  string_agg(kcu.column_name, ', ' order by kcu.ordinal_position) as columns
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name
  and tc.table_schema = kcu.table_schema
where tc.table_schema = 'public'
  and tc.table_name = 'song_artists'
  and tc.constraint_type = 'PRIMARY KEY'
group by tc.constraint_name, tc.constraint_type;
