-- ============================================================================
-- WorldX — Company Approval Based Admin Registration System
-- ============================================================================
-- Self-contained admin accounts table that implements the company-approval
-- workflow described in the spec. This is SEPARATE from the existing
-- Supabase-Auth-based `public.admin` table so the two systems never conflict.
--
-- Flow:
--   1. Admin registers -> password hashed with bcrypt, status='pending',
--      approved=false, rejected=false, secure approval token + 24h expiry.
--   2. A company-approval email (with Approve / Reject buttons) is sent to the
--      configured company inbox.
--   3. Approve -> status='approved', approved=true, token cleared.
--   4. Reject  -> status='rejected', rejected=true, token cleared.
--   5. Login verifies approval status server-side (never trusts frontend).
--
-- Safe to re-run: uses CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS /
-- CREATE INDEX IF NOT EXISTS / CREATE OR REPLACE / DROP+CREATE POLICY.
-- ============================================================================

create table if not exists public.admin_accounts (
  id              uuid primary key default gen_random_uuid(),

  -- Profile
  name            text not null,
  email           text not null unique,
  password_hash   text not null,
  role            text not null default 'admin'
                   check (role in ('admin','super_admin','manager','editor')),

  -- Auto-generated unique admin code, e.g. WX-ADM-000001
  admin_code      text not null unique,

  -- Approval workflow state
  status          text not null default 'pending'
                   check (status in ('pending','approved','rejected')),
  approved        boolean not null default false,
  rejected        boolean not null default false,

  -- Single-use, expiring approval token (validated server-side only)
  approval_token  text,
  token_expiry    timestamptz,

  -- Decision timestamps
  approved_at     timestamptz,
  rejected_at     timestamptz,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists admin_accounts_email_idx
  on public.admin_accounts (email);
create index if not exists admin_accounts_status_idx
  on public.admin_accounts (status);
create index if not exists admin_accounts_admin_code_idx
  on public.admin_accounts (admin_code);
-- A unique partial index guarantees at most one live token per row and
-- prevents replay / collisions across rows.
alter table public.admin_accounts
  add column if not exists approval_token text;
alter table public.admin_accounts
  add column if not exists token_expiry timestamptz;
create unique index if not exists admin_accounts_approval_token_idx
  on public.admin_accounts (approval_token)
  where approval_token is not null;
-- ----------------------------------------------------------------------------
-- Keep updated_at fresh
-- ----------------------------------------------------------------------------
create or replace function public.touch_admin_accounts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists admin_accounts_touch_updated_at on public.admin_accounts;
create trigger admin_accounts_touch_updated_at
  before update on public.admin_accounts
  for each row execute function public.touch_admin_accounts_updated_at();
-- ----------------------------------------------------------------------------
-- Generate the human-friendly admin code: WX-ADM-000001 ...
-- Uses a per-run sequence so codes are gap-free and unique.
-- ----------------------------------------------------------------------------
create sequence if not exists public.admin_code_seq start with 1 increment by 1;
create or replace function public.next_admin_code()
returns text
language plpgsql
as $$
declare
  n bigint;
begin
  select nextval('public.admin_code_seq') into n;
  return 'WX-ADM-' || lpad(n::text, 6, '0');
end;
$$;
-- ----------------------------------------------------------------------------
-- Defense in depth: force the token to NULL whenever the row leaves the
-- 'pending' state. This invalidates the link after first use even if a caller
-- forgets to clear the token explicitly.
-- ----------------------------------------------------------------------------
create or replace function public.revoke_admin_approval_token()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from 'pending' then
    new.approval_token = null;
    new.token_expiry = null;
  end if;
  return new;
end;
$$;
drop trigger if exists admin_accounts_revoke_token on public.admin_accounts;
create trigger admin_accounts_revoke_token
  before update on public.admin_accounts
  for each row execute function public.revoke_admin_approval_token();
-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
-- The table holds password hashes + approval tokens, so NO client (anon or
-- authenticated) may ever read or write it. All access goes through the
-- SERVICE-ROLE client inside server-only API routes. RLS deny-by-default plus
-- the absence of any policy means even a leaked anon key cannot touch it.
alter table public.admin_accounts enable row level security;
-- Explicitly deny everything (policies are not auto-created for anon/auth).
drop policy if exists "admin_accounts_no_access" on public.admin_accounts;
create policy "admin_accounts_no_access" on public.admin_accounts
  for all
  to anon, authenticated
  using (false)
  with check (false);
