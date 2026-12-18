create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity text not null,
  entity_id uuid,
  admin_id uuid,
  admin_email text,
  details jsonb default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_action_idx on public.activity_logs (action);
create index if not exists activity_logs_entity_idx on public.activity_logs (entity);
create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);
create index if not exists activity_logs_admin_email_idx on public.activity_logs (admin_email);
alter table public.activity_logs enable row level security;
create policy "activity_logs_select_admin" on public.activity_logs for select using (false);
create policy "activity_logs_insert_admin" on public.activity_logs for insert with check (false);
create policy "activity_logs_update_admin" on public.activity_logs for update using (false);
create policy "activity_logs_delete_admin" on public.activity_logs for delete using (false);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('song','video','user','comment')),
  entity_id uuid not null,
  entity_title text,
  reason text not null,
  reporter_id uuid,
  reporter_email text,
  status text not null default 'pending' check (status in ('pending','reviewed','resolved','dismissed')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  resolution text,
  created_at timestamptz not null default now()
);
create index if not exists reports_entity_idx on public.reports (entity_type, entity_id);
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_created_at_idx on public.reports (created_at desc);
alter table public.reports enable row level security;
create policy "reports_select_admin" on public.reports for select using (false);
create policy "reports_insert_admin" on public.reports for insert with check (false);
create policy "reports_update_admin" on public.reports for update using (false);
create policy "reports_delete_admin" on public.reports for delete using (false);
create table if not exists public.moderation_queue (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('song','video')),
  entity_id uuid not null,
  title text not null,
  artist text,
  genre text,
  cover_url text,
  storage_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_by uuid,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  rejection_reason text
);
create index if not exists moderation_queue_status_idx on public.moderation_queue (status);
create index if not exists moderation_queue_entity_idx on public.moderation_queue (entity_type, entity_id);
create index if not exists moderation_queue_submitted_at_idx on public.moderation_queue (submitted_at desc);
alter table public.moderation_queue enable row level security;
create policy "moderation_queue_select_admin" on public.moderation_queue for select using (false);
create policy "moderation_queue_insert_admin" on public.moderation_queue for insert with check (false);
create policy "moderation_queue_update_admin" on public.moderation_queue for update using (false);
create policy "moderation_queue_delete_admin" on public.moderation_queue for delete using (false);
create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text not null,
  body text not null,
  category text not null default 'general' check (category in ('approval','rejection','password_reset','maintenance','newsletter','general')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_templates_category_idx on public.email_templates (category);
alter table public.email_templates enable row level security;
create policy "email_templates_select_admin" on public.email_templates for select using (false);
create policy "email_templates_insert_admin" on public.email_templates for insert with check (false);
create policy "email_templates_update_admin" on public.email_templates for update using (false);
create policy "email_templates_delete_admin" on public.email_templates for delete using (false);
create table if not exists public.email_history (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body text not null,
  template_id uuid references public.email_templates(id) on delete set null,
  sent_by uuid,
  sent_by_email text,
  status text not null default 'sent' check (status in ('sent','failed','bounced')),
  error_message text,
  sent_at timestamptz not null default now()
);
create index if not exists email_history_sent_at_idx on public.email_history (sent_at desc);
create index if not exists email_history_sent_by_idx on public.email_history (sent_by);
alter table public.email_history enable row level security;
create policy "email_history_select_admin" on public.email_history for select using (false);
create policy "email_history_insert_admin" on public.email_history for insert with check (false);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info','warning','success','error','promotion')),
  target_audience text not null default 'all' check (target_audience in ('all','premium','new','active','specific')),
  target_ids uuid[],
  sent_by uuid,
  sent_by_email text,
  sent_at timestamptz not null default now(),
  read_count integer not null default 0,
  total_sent integer not null default 0,
  status text not null default 'sent' check (status in ('draft','sent','failed'))
);
create index if not exists notifications_type_idx on public.notifications (type);
create index if not exists notifications_sent_at_idx on public.notifications (sent_at desc);
create index if not exists notifications_status_idx on public.notifications (status);
alter table public.notifications enable row level security;
create policy "notifications_select_admin" on public.notifications for select using (false);
create policy "notifications_insert_admin" on public.notifications for insert with check (false);
create policy "notifications_update_admin" on public.notifications for update using (false);
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key text not null unique,
  permissions text[] default '{}',
  last_used timestamptz,
  created_by uuid,
  created_by_email text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  is_active boolean not null default true
);
create index if not exists api_keys_key_idx on public.api_keys (key);
create index if not exists api_keys_is_active_idx on public.api_keys (is_active);
alter table public.api_keys enable row level security;
create policy "api_keys_select_admin" on public.api_keys for select using (false);
create policy "api_keys_insert_admin" on public.api_keys for insert with check (false);
create policy "api_keys_update_admin" on public.api_keys for update using (false);
create table if not exists public.login_history (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  email text not null,
  ip_address text,
  user_agent text,
  status text not null check (status in ('success','failed','blocked')),
  created_at timestamptz not null default now()
);
create index if not exists login_history_email_idx on public.login_history (email);
create index if not exists login_history_created_at_idx on public.login_history (created_at desc);
create index if not exists login_history_ip_address_idx on public.login_history (ip_address);
alter table public.login_history enable row level security;
create policy "login_history_select_admin" on public.login_history for select using (false);
create policy "login_history_insert_admin" on public.login_history for insert with check (false);
create table if not exists public.failed_logins (
  id uuid primary key default gen_random_uuid(),
  ip_address text not null,
  attempts integer not null default 1,
  last_attempt_at timestamptz not null default now(),
  blocked_until timestamptz
);
create index if not exists failed_logins_ip_address_idx on public.failed_logins (ip_address);
create index if not exists failed_logins_blocked_until_idx on public.failed_logins (blocked_until);
alter table public.failed_logins enable row level security;
create policy "failed_logins_select_admin" on public.failed_logins for select using (false);
create policy "failed_logins_insert_admin" on public.failed_logins for insert with check (false);
create policy "failed_logins_update_admin" on public.failed_logins for update using (false);
create table if not exists public.secret_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  admin_id uuid,
  admin_email text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  is_used boolean not null default false
);
create index if not exists secret_codes_code_idx on public.secret_codes (code);
create index if not exists secret_codes_admin_email_idx on public.secret_codes (admin_email);
alter table public.secret_codes enable row level security;
create policy "secret_codes_select_admin" on public.secret_codes for select using (false);
create policy "secret_codes_insert_admin" on public.secret_codes for insert with check (false);
create policy "secret_codes_update_admin" on public.secret_codes for update using (false);
create table if not exists public.storage_files (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  path text not null,
  size bigint not null default 0,
  mime_type text,
  created_at timestamptz not null default now(),
  last_accessed timestamptz
);
create index if not exists storage_files_bucket_idx on public.storage_files (bucket);
create index if not exists storage_files_path_idx on public.storage_files (path);
alter table public.storage_files enable row level security;
create policy "storage_files_select_admin" on public.storage_files for select using (false);
create policy "storage_files_insert_admin" on public.storage_files for insert with check (false);
create policy "storage_files_update_admin" on public.storage_files for update using (false);
create policy "storage_files_delete_admin" on public.storage_files for delete using (false);
create table if not exists public.storage_stats (
  id uuid primary key default gen_random_uuid(),
  bucket text not null unique,
  total_files integer not null default 0,
  total_size bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.storage_stats enable row level security;
create policy "storage_stats_select_admin" on public.storage_stats for select using (false);
create policy "storage_stats_insert_admin" on public.storage_stats for insert with check (false);
create policy "storage_stats_update_admin" on public.storage_stats for update using (false);
drop trigger if exists email_templates_touch_updated_at on public.email_templates;
create trigger email_templates_touch_updated_at before update on public.email_templates for each row execute function public.touch_updated_at();
