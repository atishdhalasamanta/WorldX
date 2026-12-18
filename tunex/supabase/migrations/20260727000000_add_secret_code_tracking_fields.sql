-- ============================================================================
-- WorldX — Admin Secret Code Tracking Fields
-- ============================================================================
-- Adds tracking fields for the one-time secret code system.
-- Run AFTER all previous migrations.
-- Safe to re-run: uses ADD COLUMN IF NOT EXISTS.
-- ============================================================================

alter table public.admin_accounts
  add column if not exists secret_code_generated boolean not null default false;
alter table public.admin_accounts
  add column if not exists secret_code_sent boolean not null default false;
alter table public.admin_accounts
  add column if not exists secret_code_generated_at timestamptz;
alter table public.admin_accounts
  add column if not exists secret_code_verified_at timestamptz;
alter table public.admin_accounts
  add column if not exists failed_secret_attempts integer not null default 0;
alter table public.admin_accounts
  add column if not exists last_secret_attempt_at timestamptz;
alter table public.admin_accounts
  add column if not exists secret_code_encrypted text;
create index if not exists admin_accounts_secret_code_generated_idx
  on public.admin_accounts (secret_code_generated);
create index if not exists admin_accounts_secret_verification_lock_idx2
  on public.admin_accounts (secret_verification_locked_until)
  where secret_verification_locked_until is not null;
