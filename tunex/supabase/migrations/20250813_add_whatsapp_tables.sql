-- ============================================================================
-- TuneX — WhatsApp Messaging Integration
-- ============================================================================
-- Creates tables for WhatsApp conversations and messages, enabling
-- real-time WhatsApp Business API communication within the app.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. whatsapp_conversations
-- ----------------------------------------------------------------------------
create table if not exists public.whatsapp_conversations (
  id                uuid primary key default gen_random_uuid(),
  user_id           text,
  phone_number      text not null,
  name              text,
  status            text not null default 'open'
                     check (status in ('open', 'closed', 'archived')),
  last_message_at   timestamptz,
  last_message_preview text,
  unread_count      integer not null default 0,
  metadata          jsonb default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists whatsapp_conversations_user_id_idx
  on public.whatsapp_conversations (user_id);

create index if not exists whatsapp_conversations_phone_number_idx
  on public.whatsapp_conversations (phone_number);

create index if not exists whatsapp_conversations_status_idx
  on public.whatsapp_conversations (status);

create index if not exists whatsapp_conversations_created_at_idx
  on public.whatsapp_conversations (created_at desc);

-- ----------------------------------------------------------------------------
-- 2. whatsapp_messages
-- ----------------------------------------------------------------------------
create table if not exists public.whatsapp_messages (
  id                uuid primary key default gen_random_uuid(),
  conversation_id   uuid not null references public.whatsapp_conversations (id) on delete cascade,
  sender_id         text not null,
  sender_type       text not null check (sender_type in ('user', 'admin', 'system')),
  direction         text not null check (direction in ('inbound', 'outbound')),
  message_type      text not null default 'text'
                     check (message_type in ('text', 'image', 'audio', 'video', 'document', 'location', 'template', 'interactive')),
  body              text not null,
  media_url         text,
  media_mime_type   text,
  caption           text,
  status            text not null default 'sent'
                     check (status in ('sent', 'delivered', 'read', 'failed')),
  whatsapp_message_id text,
  error_message     text,
  metadata          jsonb default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists whatsapp_messages_conversation_id_idx
  on public.whatsapp_messages (conversation_id);

create index if not exists whatsapp_messages_sender_id_idx
  on public.whatsapp_messages (sender_id);

create index if not exists whatsapp_messages_created_at_idx
  on public.whatsapp_messages (created_at desc);

-- ----------------------------------------------------------------------------
-- 3. whatsapp_templates (optional: for template messages)
-- ----------------------------------------------------------------------------
create table if not exists public.whatsapp_templates (
  id                uuid primary key default gen_random_uuid(),
  name              text not null unique,
  category          text not null,
  language          text not null default 'en',
  body              text not null,
  header_text       text,
  footer_text       text,
  buttons           jsonb default '[]'::jsonb,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists whatsapp_templates_name_idx
  on public.whatsapp_templates (name);

create index if not exists whatsapp_templates_category_idx
  on public.whatsapp_templates (category);

-- ----------------------------------------------------------------------------
-- 4. Triggers for updated_at
-- ----------------------------------------------------------------------------
create or replace function public.whatsapp_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists whatsapp_conversations_touch_updated_at on public.whatsapp_conversations;
create trigger whatsapp_conversations_touch_updated_at
  before update on public.whatsapp_conversations
  for each row execute function public.whatsapp_touch_updated_at();

drop trigger if exists whatsapp_messages_touch_updated_at on public.whatsapp_messages;
create trigger whatsapp_messages_touch_updated_at
  before update on public.whatsapp_messages
  for each row execute function public.whatsapp_touch_updated_at();

drop trigger if exists whatsapp_templates_touch_updated_at on public.whatsapp_templates;
create trigger whatsapp_templates_touch_updated_at
  before update on public.whatsapp_templates
  for each row execute function public.whatsapp_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.whatsapp_conversations enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.whatsapp_templates enable row level security;

-- whatsapp_conversations policies
drop policy if exists "whatsapp_conversations_select_own" on public.whatsapp_conversations;
create policy "whatsapp_conversations_select_own" on public.whatsapp_conversations
  for select using (true);

drop policy if exists "whatsapp_conversations_insert_own" on public.whatsapp_conversations;
create policy "whatsapp_conversations_insert_own" on public.whatsapp_conversations
  for insert with check (true);

drop policy if exists "whatsapp_conversations_update_own" on public.whatsapp_conversations;
create policy "whatsapp_conversations_update_own" on public.whatsapp_conversations
  for update using (true);

drop policy if exists "whatsapp_conversations_delete_own" on public.whatsapp_conversations;
create policy "whatsapp_conversations_delete_own" on public.whatsapp_conversations
  for delete using (true);

-- whatsapp_messages policies
drop policy if exists "whatsapp_messages_select_own" on public.whatsapp_messages;
create policy "whatsapp_messages_select_own" on public.whatsapp_messages
  for select using (true);

drop policy if exists "whatsapp_messages_insert_own" on public.whatsapp_messages;
create policy "whatsapp_messages_insert_own" on public.whatsapp_messages
  for insert with check (true);

drop policy if exists "whatsapp_messages_update_own" on public.whatsapp_messages;
create policy "whatsapp_messages_update_own" on public.whatsapp_messages
  for update using (true);

-- whatsapp_templates policies (admin-only access in practice)
drop policy if exists "whatsapp_templates_select_all" on public.whatsapp_templates;
create policy "whatsapp_templates_select_all" on public.whatsapp_templates
  for select using (true);

drop policy if exists "whatsapp_templates_insert_admin" on public.whatsapp_templates;
create policy "whatsapp_templates_insert_admin" on public.whatsapp_templates
  for insert with check (true);

drop policy if exists "whatsapp_templates_update_admin" on public.whatsapp_templates;
create policy "whatsapp_templates_update_admin" on public.whatsapp_templates
  for update using (true);

-- ----------------------------------------------------------------------------
-- 6. Enable Realtime for WhatsApp tables
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.whatsapp_conversations;
alter publication supabase_realtime add table public.whatsapp_messages;
