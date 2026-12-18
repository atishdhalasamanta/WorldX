-- ============================================================================
-- WorldX — Admin Login Temporary Secret Code Fields
-- ============================================================================
-- Adds per-login temporary secret code tracking fields to admin_accounts.
-- These fields are used for the two-step login verification flow.
-- Run AFTER all previous migrations.
-- Safe to re-run: uses ADD COLUMN IF NOT EXISTS.
-- ============================================================================

alter table public.admin_accounts
  add column if not exists login_secret_hash text;
alter table public.admin_accounts
  add column if not exists login_secret_expires_at timestamptz;
alter table public.admin_accounts
  add column if not exists login_secret_attempts integer not null default 0;
alter table public.admin_accounts
  add column if not exists login_secret_locked_until timestamptz;
create index if not exists admin_accounts_login_secret_hash_idx
  on public.admin_accounts (login_secret_hash)
  where login_secret_hash is not null;
create index if not exists admin_accounts_login_secret_lock_idx
  on public.admin_accounts (login_secret_locked_until)
  where login_secret_locked_until is not null;
