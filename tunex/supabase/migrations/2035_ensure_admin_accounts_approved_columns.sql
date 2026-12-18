-- ============================================================================
-- WorldX — Ensure admin_accounts approval boolean columns exist
-- ============================================================================
-- Run AFTER all previous migrations. Safe to re-run (ADD COLUMN IF NOT EXISTS).
--
-- This migration adds the `approved` and `rejected` boolean columns to
-- admin_accounts if they are missing. These columns were introduced in
-- migration 0010 but may be absent in environments where the schema cache
-- was stale or the migration was not applied.
--
-- The application-level approval state is tracked primarily by `status`
-- ('pending' | 'approved' | 'rejected'), `approved_at`, and `approved_by`.
-- These boolean columns exist as a compatibility layer and are no longer
-- written by the approval flow.
-- ============================================================================

alter table public.admin_accounts
  add column if not exists approved boolean not null default false;
alter table public.admin_accounts
  add column if not exists rejected boolean not null default false;
