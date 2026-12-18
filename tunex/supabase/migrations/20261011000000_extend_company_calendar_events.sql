-- ============================================================================
-- TuneX — Company Calendar: Extend events table with region, source tracking
-- and optional holiday flags
-- ============================================================================
-- Adds columns needed for festival import/sync and regional holiday management.
-- All columns are added with IF NOT EXISTS / IF missing checks so the
-- migration is idempotent and safe to re-run.
--
-- Does NOT drop or recreate existing data. Existing rows get sensible defaults.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper: add a column only if it does not already exist
-- ----------------------------------------------------------------------------
do $$
declare
  col text;
begin
  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'region';

  if col is null then
    alter table public.company_calendar_events
      add column region text default 'all-india';
  end if;

  -- ----------------------------------------------------------------------------
  -- region: 'all-india' | 'odisha' | 'west-bengal' | 'tamil-nadu' | etc.
  -- Used for regional festivals (e.g. Raja Parba, Durga Puja).
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'is_optional_holiday';

  if col is null then
    alter table public.company_calendar_events
      add column is_optional_holiday boolean not null default false;
  end if;

  -- ----------------------------------------------------------------------------
  -- is_optional_holiday: when true the event is a holiday that employees can
  -- opt into rather than a company-wide day off.
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'source';

  if col is null then
    alter table public.company_calendar_events
      add column source text default 'manual';
  end if;

  -- ----------------------------------------------------------------------------
  -- source: 'manual' | 'api_import' | 'csv_import' | 'seed'
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'external_id';

  if col is null then
    alter table public.company_calendar_events
      add column external_id text;
  end if;

  -- ----------------------------------------------------------------------------
  -- external_id: identifier from the upstream API, used for upsert dedup.
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'last_synced';

  if col is null then
    alter table public.company_calendar_events
      add column last_synced timestamptz;
  end if;

  -- ----------------------------------------------------------------------------
  -- last_synced: timestamp of the last successful import sync.
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'verification_status';

  if col is null then
    alter table public.company_calendar_events
      add column verification_status text default 'verified';
  end if;

  -- ----------------------------------------------------------------------------
  -- verification_status: 'verified' | 'pending' | 'unverified'
  -- ----------------------------------------------------------------------------

  select column_name into col
  from information_schema.columns
  where table_schema = 'public'
    and table_name   = 'company_calendar_events'
    and column_name  = 'data_source_url';

  if col is null then
    alter table public.company_calendar_events
      add column data_source_url text;
  end if;

  -- ----------------------------------------------------------------------------
  -- data_source_url: link to the original source for transparency.
  -- ----------------------------------------------------------------------------
end $$;

-- ----------------------------------------------------------------------------
-- Unique constraint to prevent duplicate imported festivals.
-- Two imported rows with the same external_id must not exist.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'company_calendar_events_external_id_unique'
    and conrelid = 'public.company_calendar_events'::regclass
  ) then
    alter table public.company_calendar_events
      add constraint company_calendar_events_external_id_unique
      unique (external_id)
      nulls not distinct;
  end if;
end $$;
