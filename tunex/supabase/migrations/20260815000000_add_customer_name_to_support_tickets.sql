-- ============================================================================
-- TuneX Support — Add customer_name to support_tickets
-- ============================================================================
-- Adds customer_name column to support_tickets so admins can see the
-- customer's display name on tickets. Safe to re-run.
-- ============================================================================

alter table public.support_tickets
  add column if not exists customer_name text;
