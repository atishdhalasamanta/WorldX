alter table public.admin_accounts
  add column if not exists verified_at timestamptz;
comment on column public.admin_accounts.verified_at is 'Timestamp of successful secret-code verification';
