-- ============================================================================
-- WorldX — Admin Approval System — Secret Code & Request Password Storage
-- ============================================================================
-- Run AFTER 0010_admin_approval_system.sql and 0005_admin_requests.sql.
-- Safe to re-run (IF NOT EXISTS / CREATE INDEX IF NOT EXISTS / ADD COLUMN).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin_requests — add password storage columns
-- ----------------------------------------------------------------------------
alter table public.admin_requests
  add column if not exists password_hash text;
alter table public.admin_requests
  add column if not exists password_encrypted text;
create index if not exists admin_requests_email_idx
  on public.admin_requests (email);
-- ----------------------------------------------------------------------------
-- 2. admin_accounts — add secret code hash + last login
-- ----------------------------------------------------------------------------
alter table public.admin_accounts
  add column if not exists secret_code_hash text;
alter table public.admin_accounts
  add column if not exists last_login_at timestamptz;
create index if not exists admin_accounts_secret_code_hash_idx
  on public.admin_accounts (secret_code_hash);
