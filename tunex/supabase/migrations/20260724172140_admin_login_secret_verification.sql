-- Per-login secret-code state. Server-only routes access admin_accounts.
alter table public.admin_accounts
  add column if not exists secret_code_expires_at timestamptz,
  add column if not exists secret_code_attempts integer not null default 0,
  add column if not exists last_secret_code_sent_at timestamptz,
  add column if not exists secret_verification_locked_until timestamptz;
create index if not exists admin_accounts_secret_verification_lock_idx
  on public.admin_accounts (secret_verification_locked_until)
  where secret_verification_locked_until is not null;
