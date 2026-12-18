-- ============================================================================
-- TuneX — Admin Requests Encrypted Password Column
-- ============================================================================
-- Adds password_encrypted to admin_requests so the register flow can store
-- the AES-256-GCM encrypted password for approval-time use.
-- Run AFTER 0005_admin_requests.sql. Safe to re-run (IF NOT EXISTS).
-- ============================================================================

alter table public.admin_requests
  add column if not exists password_encrypted text;
comment on column public.admin_requests.password_encrypted is
  'Server-side AES-256-GCM encrypted password. Used only during approval to create the Supabase Auth user. Cleared after successful approval.';
