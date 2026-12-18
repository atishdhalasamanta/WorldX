-- ============================================================================
-- TuneX Support System — Support Tickets & Messages
-- ============================================================================
-- This migration creates the support ticket system tables with proper RLS,
-- realtime, and indexes. Safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. support_tickets table
-- ----------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default ('TUN-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(floor(random() * 100000)::text, 5, '0')),
  user_id text not null,
  subject text not null,
  category text not null check (category in ('Music & Playback', 'Account & Profile', 'Playlists & Library', 'Artists & Movies', 'Technical Issue', 'Other')),
  message text not null,
  priority text not null default 'Normal' check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Waiting for User', 'Resolved', 'Closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists support_tickets_user_id_idx on public.support_tickets(user_id);
create index if not exists support_tickets_status_idx on public.support_tickets(status);
create index if not exists support_tickets_priority_idx on public.support_tickets(priority);
create index if not exists support_tickets_created_at_idx on public.support_tickets(created_at desc);
create index if not exists support_tickets_ticket_number_idx on public.support_tickets(ticket_number);

alter table public.support_tickets enable row level security;

-- Users can view their own tickets
drop policy if exists "support_tickets_select_own" on public.support_tickets;
create policy "support_tickets_select_own"
  on public.support_tickets for select
  using (user_id = auth.uid()::text);

-- Admins can view all tickets
drop policy if exists "support_tickets_select_admin" on public.support_tickets;
create policy "support_tickets_select_admin"
  on public.support_tickets for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can insert their own tickets
drop policy if exists "support_tickets_insert_own" on public.support_tickets;
create policy "support_tickets_insert_own"
  on public.support_tickets for insert
  with check (user_id = auth.uid()::text);

-- Admins can update any ticket
drop policy if exists "support_tickets_update_admin" on public.support_tickets;
create policy "support_tickets_update_admin"
  on public.support_tickets for update
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

alter publication supabase_realtime add table public.support_tickets;

-- ----------------------------------------------------------------------------
-- 2. support_messages table
-- ----------------------------------------------------------------------------
create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id text not null,
  sender_type text not null check (sender_type in ('user', 'admin')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_messages_ticket_id_idx on public.support_messages(ticket_id);
create index if not exists support_messages_sender_id_idx on public.support_messages(sender_id);
create index if not exists support_messages_created_at_idx on public.support_messages(created_at);

alter table public.support_messages enable row level security;

-- Users can view messages on their own tickets
drop policy if exists "support_messages_select_own_ticket" on public.support_messages;
create policy "support_messages_select_own_ticket"
  on public.support_messages for select
  using (
    exists (
      select 1 from public.support_tickets
      where support_tickets.id = support_messages.ticket_id
        and support_tickets.user_id = auth.uid()::text
    )
  );

-- Admins can view all messages
drop policy if exists "support_messages_select_admin" on public.support_messages;
create policy "support_messages_select_admin"
  on public.support_messages for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can insert messages on their own tickets (only if ticket is not closed)
drop policy if exists "support_messages_insert_user" on public.support_messages;
create policy "support_messages_insert_user"
  on public.support_messages for insert
  with check (
    sender_type = 'user'
    and sender_id = auth.uid()::text
    and exists (
      select 1 from public.support_tickets
      where support_tickets.id = support_messages.ticket_id
        and support_tickets.user_id = auth.uid()::text
        and support_tickets.status != 'Closed'
    )
  );

-- Admins can insert messages on any ticket
drop policy if exists "support_messages_insert_admin" on public.support_messages;
create policy "support_messages_insert_admin"
  on public.support_messages for insert
  with check (
    sender_type = 'admin'
    and exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

alter publication supabase_realtime add table public.support_messages;

-- ----------------------------------------------------------------------------
-- 3. Helper function to update updated_at
-- ----------------------------------------------------------------------------
create or replace function public.update_support_tickets_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists support_tickets_updated_at on public.support_tickets;
create trigger support_tickets_updated_at
  before update on public.support_tickets
  for each row
  execute function public.update_support_tickets_updated_at();
