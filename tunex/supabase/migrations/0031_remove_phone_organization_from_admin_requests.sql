-- ============================================================================
-- TuneX — Remove phone and organization columns from admin_requests
-- ============================================================================
-- This migration removes the phone and organization columns from the
-- admin_requests table as they are no longer needed for admin registration.
-- ============================================================================

-- Drop phone column
alter table public.admin_requests
  drop column if exists phone;
-- Drop organization column  
alter table public.admin_requests
  drop column if exists organization;
