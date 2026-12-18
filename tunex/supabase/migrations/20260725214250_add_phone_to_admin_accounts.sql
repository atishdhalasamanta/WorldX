alter table public.admin_accounts
  add column if not exists phone text;
comment on column public.admin_accounts.phone is 'Optional phone number of the admin account';
