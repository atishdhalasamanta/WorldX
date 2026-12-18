alter table public.admin_requests
  add column if not exists phone text;
comment on column public.admin_requests.phone is 'Optional phone number provided during registration';
