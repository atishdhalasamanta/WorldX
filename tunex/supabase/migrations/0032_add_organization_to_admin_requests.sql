-- ============================================================================
-- WorldX — Add organization column back to admin_requests
-- ============================================================================
-- This migration adds back the organization column to admin_requests
-- as it's needed for the admin registration workflow.
-- ============================================================================

alter table public.admin_requests
  add column if not exists organization text;
comment on column public.admin_requests.organization is
  'Organization or company name of the admin applicant.';
