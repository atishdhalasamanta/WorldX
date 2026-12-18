-- Migration: Fix profiles table contamination from admin authentication
-- Date: 2026-08-01
--
-- Problem: Admin authentication system was incorrectly inserting/updating
-- records in the `profiles` table. Admin records should only exist in
-- `admin_accounts`, not in `profiles`.
--
-- This migration removes all profiles rows that belong to admin accounts
-- (identified by clerk_user_id IS NULL AND supabase_user_id IS NOT NULL).
--
-- Admin accounts should be managed exclusively through the admin_accounts
-- table and the admin registration/approval workflow.

-- Step 1: Delete profiles records that are admin records (clerk_user_id IS NULL)
-- These are records created by the admin auth system that incorrectly wrote to profiles.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name = 'supabase_user_id'
  ) THEN
    DELETE FROM profiles
    WHERE clerk_user_id IS NULL
      AND supabase_user_id IS NOT NULL;
  END IF;
END $$;

-- Step 2: Verify no remaining profiles have clerk_user_id IS NULL
-- (All remaining profiles should have a valid clerk_user_id)
-- This is a safety check - the query should return 0 rows after the delete above.
-- SELECT COUNT(*) FROM profiles WHERE clerk_user_id IS NULL;