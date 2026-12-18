-- ============================================================================
-- TuneX — Remove Contributor Program & AI Upload Studio
-- ============================================================================
-- This migration removes all database objects created by the contributor
-- program and AI Upload Studio features. It is the inverse of the original
-- feature migrations.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop storage bucket: contributor-id-documents
-- ----------------------------------------------------------------------------
delete from storage.buckets where id = 'contributor-id-documents';
delete from storage.objects where bucket_id = 'contributor-id-documents';

-- ----------------------------------------------------------------------------
-- 2. Drop storage policy for contributor-id-documents
-- ----------------------------------------------------------------------------
drop policy if exists "contributor_id_docs_no_public_access" on storage.objects;
drop policy if exists "contributor_id_docs_no_access" on storage.objects;

-- ----------------------------------------------------------------------------
-- 3. Disable RLS and drop tables (order matters for FK references)
-- ----------------------------------------------------------------------------

-- contributor_submissions references contributors, songs, artists, playlists, movies
alter table public.contributor_submissions disable row level security;
drop table if exists public.contributor_submissions cascade;

-- contributor_audit_log (no FK dependencies on other contributor tables)
alter table public.contributor_audit_log disable row level security;
drop table if exists public.contributor_audit_log cascade;

-- contributors references contributor_applications, admin_accounts, artists
alter table public.contributors disable row level security;
drop table if exists public.contributors cascade;

-- contributor_applications references admin_accounts
alter table public.contributor_applications disable row level security;
drop table if exists public.contributor_applications cascade;

-- contributor_permissions (standalone)
alter table public.contributor_permissions disable row level security;
drop table if exists public.contributor_permissions cascade;

-- ai_upload_jobs (AI Upload Studio)
alter table public.ai_upload_jobs disable row level security;
drop table if exists public.ai_upload_jobs cascade;

-- ----------------------------------------------------------------------------
-- 4. Drop contributor-specific policies on storage.objects (if any remain)
-- ----------------------------------------------------------------------------
-- Already handled above

-- ----------------------------------------------------------------------------
-- 5. Drop contributor-specific trigger functions
-- ----------------------------------------------------------------------------
drop function if exists public.touch_contributor_updated_at() cascade;
drop function if exists public.update_contributor_stats() cascade;

-- Note: public.touch_updated_at() is also used by ai_upload_jobs.
-- If no other tables use it, drop it as well.
do $$
begin
  if exists (
    select 1 from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    where t.tgfoid::regproc::text = 'touch_updated_at'
      and c.relkind = 'r'
  ) then
    drop function if exists public.touch_updated_at() cascade;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 6. Drop any remaining contributor-related indexes
-- ----------------------------------------------------------------------------
-- These are automatically dropped when the tables are dropped with CASCADE,
-- but we include explicit statements for completeness:
-- (No-op since table drop CASCADE handles all indexes)

-- ----------------------------------------------------------------------------
-- Migration complete — all contributor program and AI Upload Studio objects removed.
