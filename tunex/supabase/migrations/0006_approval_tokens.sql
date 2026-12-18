-- ============================================================================
-- TuneX — Secure email approval tokens for admin_requests
-- ============================================================================
-- Run AFTER 0005_admin_requests.sql. Safe to re-run (IF NOT EXISTS).
--
-- Adds single-use, expiring approval tokens so the Founder/CEO can approve or
-- reject an admin request directly from a button inside the email. The token is
-- embedded in a link (e.g. /api/admin/approve?token=...). It is valid for
-- 24 hours and is invalidated (cleared) the moment it is used.
--
-- SECURITY:
--   - The token is a high-entropy random value (generated with Node crypto).
--   - It is NEVER exposed as a database id. The endpoint resolves the row
--     BY TOKEN, and only acts if the token matches AND has not expired AND
--     status is still 'pending'.
--   - On approve/reject the token column is set to NULL (single-use).
--   - A unique index prevents token collisions / replay.
-- ============================================================================

alter table public.admin_requests
  add column if not exists approval_token text,
  add column if not exists approval_token_expires_at timestamptz;
create unique index if not exists admin_requests_approval_token_idx
  on public.admin_requests (approval_token)
  where approval_token is not null;
-- ----------------------------------------------------------------------------
-- Revoke any token whose row has left the 'pending' state (defense in depth).
-- ----------------------------------------------------------------------------
create or replace function public.revoke_admin_request_token()
returns trigger
language plpgsql
as $$
begin
  -- If the request is no longer pending, force the token to NULL so it
  -- cannot be replayed.
  if new.status is distinct from 'pending' then
    new.approval_token = null;
    new.approval_token_expires_at = null;
  end if;
  return new;
end;
$$;
drop trigger if exists admin_requests_revoke_token on public.admin_requests;
create trigger admin_requests_revoke_token
  before update on public.admin_requests
  for each row execute function public.revoke_admin_request_token();
