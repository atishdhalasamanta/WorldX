alter table public.admin_requests
  add column if not exists role_requested text not null default 'admin';
alter table public.admin_requests
  add column if not exists approval_token text;
alter table public.admin_requests
  add column if not exists approval_token_expires_at timestamptz;
comment on column public.admin_requests.approval_token_expires_at is
  '24-hour expiry for the single-use approval token (previously token_expiry).';
