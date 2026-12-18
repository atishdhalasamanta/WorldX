-- ============================================================================
-- TuneX — Support Attachments and Enhanced WhatsApp Support
-- ============================================================================
-- Adds support_attachments table for media attachments in support conversations.
-- Enhances WhatsApp tables with missing columns for production-ready support.
-- Safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. support_attachments table
-- ----------------------------------------------------------------------------
create table if not exists public.support_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.whatsapp_messages(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  file_name text not null,
  file_size bigint,
  public_url text,
  created_at timestamptz not null default now()
);

create index if not exists support_attachments_message_id_idx
  on public.support_attachments (message_id);

alter table public.support_attachments enable row level security;

drop policy if exists "support_attachments_select_own" on public.support_attachments;
create policy "support_attachments_select_own"
  on public.support_attachments for select
  using (true);

drop policy if exists "support_attachments_insert_own" on public.support_attachments;
create policy "support_attachments_insert_own"
  on public.support_attachments for insert
  with check (true);

-- ----------------------------------------------------------------------------
-- 2. Ensure whatsapp_conversations has all required columns
-- ----------------------------------------------------------------------------
alter table public.whatsapp_conversations
  add column if not exists channel text not null default 'whatsapp'
    check (channel in ('web', 'whatsapp'));

alter table public.whatsapp_conversations
  add column if not exists assigned_admin_id text;

alter table public.whatsapp_conversations
  add column if not exists contact_name text;

alter table public.whatsapp_conversations
  add column if not exists user_id text;

alter table public.whatsapp_conversations
  add column if not exists status text not null default 'open'
    check (status in ('open', 'pending', 'resolved', 'closed'));

drop index if exists whatsapp_conversations_channel_idx;
create index if not exists whatsapp_conversations_channel_idx
  on public.whatsapp_conversations (channel);

drop index if exists whatsapp_conversations_assigned_admin_id_idx;
create index if not exists whatsapp_conversations_assigned_admin_id_idx
  on public.whatsapp_conversations (assigned_admin_id);

-- ----------------------------------------------------------------------------
-- 3. Ensure whatsapp_messages has all required columns
-- ----------------------------------------------------------------------------
alter table public.whatsapp_messages
  add column if not exists channel text not null default 'whatsapp'
    check (channel in ('web', 'whatsapp'));

alter table public.whatsapp_messages
  add column if not exists attachment_url text;

alter table public.whatsapp_messages
  add column if not exists attachment_mime_type text;

alter table public.whatsapp_messages
  add column if not exists attachment_name text;

alter table public.whatsapp_messages
  add column if not exists metadata jsonb default '{}'::jsonb;

alter table public.whatsapp_messages
  add column if not exists error_message text;

drop index if exists whatsapp_messages_channel_idx;
create index if not exists whatsapp_messages_channel_idx
  on public.whatsapp_messages (channel);

-- ----------------------------------------------------------------------------
-- 4. Update status constraints to include all statuses
-- ----------------------------------------------------------------------------
alter table public.whatsapp_messages
  drop constraint if exists whatsapp_messages_status_check;

alter table public.whatsapp_messages
  add constraint whatsapp_messages_status_check
  check (status in ('queued', 'sent', 'delivered', 'read', 'failed', 'received'));

alter table public.whatsapp_conversations
  drop constraint if exists whatsapp_conversations_status_check;

alter table public.whatsapp_conversations
  add constraint whatsapp_conversations_status_check
  check (status in ('open', 'pending', 'resolved', 'closed'));

-- ----------------------------------------------------------------------------
-- 5. Unique constraint for WhatsApp message idempotency
-- ----------------------------------------------------------------------------
drop index if exists whatsapp_messages_whatsapp_message_id_idx;
create unique index if not exists whatsapp_messages_whatsapp_message_id_idx
  on public.whatsapp_messages (whatsapp_message_id)
  where whatsapp_message_id is not null;

-- ----------------------------------------------------------------------------
-- 6. Enable Realtime
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.support_attachments;
exception
  when duplicate_object then null;
end
$$;
do $$
begin
  alter publication supabase_realtime add table public.whatsapp_conversations;
exception
  when duplicate_object then null;
end
$$;
do $$
begin
  alter publication supabase_realtime add table public.whatsapp_messages;
exception
  when duplicate_object then null;
end
$$;
