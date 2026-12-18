-- ============================================================================
-- TuneX Support System — Enhancement Migration
-- ============================================================================
-- Adds contact-method fields to support_tickets, a feature-request voting
-- table, and an admin-only internal-notes table for support tickets.
-- Safe to re-run (uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS / DROP IF EXISTS).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extended support_tickets columns
-- ----------------------------------------------------------------------------
-- contact_method: how the customer prefers to be reached
-- customer_email  : the customer's email (sourced from Clerk, server-side)
-- customer_phone  : optional callback phone supplied by the customer
-- support_email   : official TuneX email the customer wants a reply on
-- support_phone   : official TuneX phone the customer wants a reply on
-- admin_notes     : kept empty on this table on purpose; use the dedicated
--                    support_internal_notes table (admin-only) instead.
-- ----------------------------------------------------------------------------
alter table public.support_tickets
  add column if not exists contact_method text
    check (contact_method in ('Email', 'Phone', 'Support Ticket'))
    default 'Support Ticket',
  add column if not exists customer_email text,
  add column if not exists customer_phone text,
  add column if not exists support_email text,
  add column if not exists support_phone text;

create index if not exists support_tickets_contact_method_idx
  on public.support_tickets(contact_method);
create index if not exists support_tickets_customer_email_idx
  on public.support_tickets(customer_email);

-- ----------------------------------------------------------------------------
-- 2. feature_request_votes — one vote per authenticated user per request
-- ----------------------------------------------------------------------------
create table if not exists public.feature_request_votes (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.feature_requests(id) on delete cascade,
  user_id     text not null,
  created_at  timestamptz not null default now(),
  constraint feature_request_votes_unique unique (request_id, user_id)
);

create index if not exists feature_request_votes_request_id_idx
  on public.feature_request_votes(request_id);
create index if not exists feature_request_votes_user_id_idx
  on public.feature_request_votes(user_id);

alter table public.feature_request_votes enable row level security;

-- Users can view their own votes
drop policy if exists "frv_select_own" on public.feature_request_votes;
create policy "frv_select_own"
  on public.feature_request_votes for select
  using (user_id = auth.uid()::text);

-- Admins can view all votes
drop policy if exists "frv_select_admin" on public.feature_request_votes;
create policy "frv_select_admin"
  on public.feature_request_votes for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

-- Users can insert their own vote
drop policy if exists "frv_insert_own" on public.feature_request_votes;
create policy "frv_insert_own"
  on public.feature_request_votes for insert
  with check (user_id = auth.uid()::text);

-- Users can delete (toggle off) their own vote
drop policy if exists "frv_delete_own" on public.feature_request_votes;
create policy "frv_delete_own"
  on public.feature_request_votes for delete
  using (user_id = auth.uid()::text);

-- Admins can delete spam votes
drop policy if exists "frv_delete_admin" on public.feature_request_votes;
create policy "frv_delete_admin"
  on public.feature_request_votes for delete
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

alter publication supabase_realtime add table public.feature_request_votes;

-- ----------------------------------------------------------------------------
-- 3. support_internal_notes — admin-only internal notes per ticket
--    NEVER visible to customers. Access is enforced via RLS (select/update/
--    insert/delete all require an admin account). Admin actions also use the
--    service-role client, so this is defense-in-depth.
-- ----------------------------------------------------------------------------
create table if not exists public.support_internal_notes (
  id         uuid primary key default gen_random_uuid(),
  ticket_id  uuid not null references public.support_tickets(id) on delete cascade,
  admin_id   text not null,
  note       text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_internal_notes_ticket_id_idx
  on public.support_internal_notes(ticket_id);
create index if not exists support_internal_notes_admin_id_idx
  on public.support_internal_notes(admin_id);

alter table public.support_internal_notes enable row level security;

-- Only admins can read internal notes — customers get no rows at all.
drop policy if exists "sin_select_admin" on public.support_internal_notes;
create policy "sin_select_admin"
  on public.support_internal_notes for select
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

drop policy if exists "sin_insert_admin" on public.support_internal_notes;
create policy "sin_insert_admin"
  on public.support_internal_notes for insert
  with check (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

drop policy if exists "sin_update_admin" on public.support_internal_notes;
create policy "sin_update_admin"
  on public.support_internal_notes for update
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );

drop policy if exists "sin_delete_admin" on public.support_internal_notes;
create policy "sin_delete_admin"
  on public.support_internal_notes for delete
  using (
    exists (
      select 1 from admin_accounts
      where supabase_user_id = auth.uid()
    )
  );
