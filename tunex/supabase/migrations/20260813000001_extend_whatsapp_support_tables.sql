-- ============================================================================
-- TuneX — Extend WhatsApp tables for unified support conversations
-- ============================================================================
-- Adds channel support to existing whatsapp tables, enabling both 'web' and
-- 'whatsapp' channels in a unified support system. Safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend whatsapp_conversations
-- ----------------------------------------------------------------------------
alter table public.whatsapp_conversations
  add column if not exists channel text not null default 'whatsapp'
    check (channel in ('web', 'whatsapp'));

alter table public.whatsapp_conversations
  add column if not exists assigned_admin_id text;

alter table public.whatsapp_conversations
  add column if not exists contact_name text;

drop index if exists whatsapp_conversations_channel_idx;
create index if not exists whatsapp_conversations_channel_idx
  on public.whatsapp_conversations (channel);

drop index if exists whatsapp_conversations_assigned_admin_id_idx;
create index if not exists whatsapp_conversations_assigned_admin_id_idx
  on public.whatsapp_conversations (assigned_admin_id);

-- ----------------------------------------------------------------------------
-- 2. Extend whatsapp_messages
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

drop index if exists whatsapp_messages_channel_idx;
create index if not exists whatsapp_messages_channel_idx
  on public.whatsapp_messages (channel);

-- ----------------------------------------------------------------------------
-- 3. Update status constraints to include queued/received
-- ----------------------------------------------------------------------------
alter table public.whatsapp_messages
  drop constraint if exists whatsapp_messages_status_check;

alter table public.whatsapp_messages
  add constraint whatsapp_messages_status_check
  check (status in ('queued', 'sent', 'delivered', 'read', 'failed', 'received'));

-- ----------------------------------------------------------------------------
-- 4. Unique constraint for WhatsApp message idempotency
-- ----------------------------------------------------------------------------
drop index if exists whatsapp_messages_whatsapp_message_id_idx;
create unique index if not exists whatsapp_messages_whatsapp_message_id_idx
  on public.whatsapp_messages (whatsapp_message_id)
  where whatsapp_message_id is not null;

-- ----------------------------------------------------------------------------
-- 5. Enable Realtime for updated columns
-- ----------------------------------------------------------------------------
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
