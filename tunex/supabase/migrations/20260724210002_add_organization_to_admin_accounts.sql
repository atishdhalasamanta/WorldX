alter table public.admin_accounts
  add column if not exists organization text;
comment on column public.admin_accounts.organization is 'Organization or company name of the admin';
