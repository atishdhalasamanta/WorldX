-- ============================================================================
-- WorldX — Admin Approval System — Encrypted Password Column
-- ============================================================================
-- Run AFTER 0010_admin_approval_system.sql. Safe to re-run (IF NOT EXISTS).
--
-- Adds password_encrypted to admin_accounts so the approval flow can create
-- the corresponding Supabase Auth user with the original password.
-- The encrypted blob is cleared immediately after approval.
-- ============================================================================

alter table public.admin_accounts
  add column if not exists password_encrypted text;
comment on column public.admin_accounts.password_encrypted is
  'Server-side AES-256-GCM encrypted password. Used only during approval to create the Supabase Auth user. Cleared after successful approval.';
