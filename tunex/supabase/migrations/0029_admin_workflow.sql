-- ============================================================================
-- WorldX — Admin Workflow Missing Columns (0029)
-- ============================================================================
-- Run AFTER all previous migrations.
-- Safe to re-run: uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. admin_requests — missing metadata columns
-- ----------------------------------------------------------------------------
alter table public.admin_requests
  add column if not exists request_number text unique;
alter table public.admin_requests
  add column if not exists ip_address text;
alter table public.admin_requests
  add column if not exists browser text;
alter table public.admin_requests
  add column if not exists operating_system text;
alter table public.admin_requests
  add column if not exists country text;
alter table public.admin_requests
  add column if not exists phone text;
create index if not exists admin_requests_request_number_idx
  on public.admin_requests (request_number);
-- ----------------------------------------------------------------------------
-- 2. admin_accounts — login security columns
-- ----------------------------------------------------------------------------
alter table public.admin_accounts
  add column if not exists admin_id text unique;
alter table public.admin_accounts
  add column if not exists secret_code_expiry timestamptz;
alter table public.admin_accounts
  add column if not exists secret_verified boolean not null default false;
alter table public.admin_accounts
  add column if not exists failed_attempts integer not null default 0;
alter table public.admin_accounts
  add column if not exists first_login_completed boolean not null default false;
alter table public.admin_accounts
  add column if not exists login_count integer not null default 0;
alter table public.admin_accounts
  add column if not exists account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'locked'));
create index if not exists admin_accounts_admin_id_idx
  on public.admin_accounts (admin_id);
create index if not exists admin_accounts_secret_verified_idx
  on public.admin_accounts (secret_verified);
