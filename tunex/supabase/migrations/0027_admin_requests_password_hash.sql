alter table public.admin_requests
  add column if not exists password_hash text;
comment on column public.admin_requests.password_hash is
  'bcrypt hash of the admin password. Used for login verification after approval.';
