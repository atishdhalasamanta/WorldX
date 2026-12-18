-- ============================================================================
-- TuneX — Company Holiday & Working Calendar System
-- ============================================================================

create table if not exists public.company_calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  start_date date not null,
  end_date date,
  event_type text not null default 'Company Holiday',
  is_full_day boolean not null default true,
  is_recurring boolean not null default false,
  recurrence_rule text,
  status text not null default 'active',
  blocks_company_work boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.company_calendar_events is 'Company holidays, events, and working calendar entries visible to authorized users.';
comment on column public.company_calendar_events.event_type is 'Allowed values: Public Holiday, Company Holiday, Festival Holiday, National Holiday, Optional Holiday, Half Day, Company Event.';
comment on column public.company_calendar_events.status is 'Allowed values: active, inactive.';
comment on column public.company_calendar_events.blocks_company_work is 'When true, full/half holidays should block company work operations.';

alter table public.company_calendar_events enable row level security;

create index if not exists company_calendar_events_start_date_idx
  on public.company_calendar_events (start_date);

create index if not exists company_calendar_events_end_date_idx
  on public.company_calendar_events (end_date);

create index if not exists company_calendar_events_event_type_idx
  on public.company_calendar_events (event_type);

create index if not exists company_calendar_events_status_idx
  on public.company_calendar_events (status);

create policy "Authenticated users can read active company calendar events"
  on public.company_calendar_events
  for select
  to authenticated
  using (status = 'active');

create policy "Admins can insert company calendar events"
  on public.company_calendar_events
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_accounts
      where admin_accounts.email = auth.jwt()->>'email'
        and admin_accounts.role = 'admin'
        and admin_accounts.status = 'approved'
    )
  );

create policy "Admins can update company calendar events"
  on public.company_calendar_events
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_accounts
      where admin_accounts.email = auth.jwt()->>'email'
        and admin_accounts.role = 'admin'
        and admin_accounts.status = 'approved'
    )
  );

create policy "Admins can delete company calendar events"
  on public.company_calendar_events
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.admin_accounts
      where admin_accounts.email = auth.jwt()->>'email'
        and admin_accounts.role = 'admin'
        and admin_accounts.status = 'approved'
    )
  );

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger company_calendar_events_updated_at
  before update on public.company_calendar_events
  for each row
  execute procedure public.handle_updated_at();
