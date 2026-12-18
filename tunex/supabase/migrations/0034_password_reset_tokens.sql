-- ============================================================================
-- Password Reset Token System
-- ============================================================================
-- Run in Supabase Dashboard > SQL Editor (or `supabase db push`).
-- Safe to re-run.

create table if not exists public.password_reset_tokens (
  id              uuid primary key default gen_random_uuid(),
  admin_id        uuid not null references public.admin_accounts(id) on delete cascade,
  email           text not null,
  token           text not null unique,
  hashed_token    text not null,
  expires_at      timestamptz not null,
  used            boolean not null default false,
  used_at         timestamptz,
  created_at      timestamptz not null default now(),
  ip_address      text,
  user_agent      text
);
create index if not exists password_reset_tokens_token_idx
  on public.password_reset_tokens (token);
create index if not exists password_reset_tokens_admin_idx
  on public.password_reset_tokens (admin_id);
create index if not exists password_reset_tokens_email_idx
  on public.password_reset_tokens (email);
create index if not exists password_reset_tokens_expires_idx
  on public.password_reset_tokens (expires_at);
-- RLS: service role can fully manage; no anon/authenticated access.
alter table public.password_reset_tokens enable row level security;
drop policy if exists "service_role_full_access" on public.password_reset_tokens;
create policy "service_role_full_access"
  on public.password_reset_tokens
  for all
  using (auth.role() = 'service_role');
