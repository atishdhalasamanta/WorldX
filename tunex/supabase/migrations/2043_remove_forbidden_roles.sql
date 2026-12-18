-- Migration: Remove forbidden roles and enforce only user/admin
-- Date: 2026-08-01
--
-- This migration removes all references to forbidden roles:
--   super_admin, founder, ceo, moderator, owner, manager, editor, developer
--
-- Only two roles remain:
--   - user  (for Clerk users in profiles table)
--   - admin (for admin accounts in admin_accounts table)

-- ============================================================================
-- 1. Fix profiles table - ONLY 'user' role allowed
-- ============================================================================
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role = 'user');

-- ============================================================================
-- 2. Fix admin_accounts table - ONLY 'admin' role allowed
-- ============================================================================
ALTER TABLE public.admin_accounts
  DROP CONSTRAINT IF EXISTS admin_accounts_role_check;

ALTER TABLE public.admin_accounts
  ADD CONSTRAINT admin_accounts_role_check CHECK (role = 'admin');

-- ============================================================================
-- 3. Fix old admin table - remove super_admin from role check (if exists)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'admin'
  ) THEN
    ALTER TABLE public.admin
      DROP CONSTRAINT IF EXISTS admin_one_identity;

    ALTER TABLE public.admin
      ADD CONSTRAINT admin_one_identity CHECK (
        (clerk_user_id IS NOT NULL)::int + (supabase_user_id IS NOT NULL)::int = 1
      );
  END IF;
END $$;

-- ============================================================================
-- 4. Fix RLS policies that reference super_admin
-- ============================================================================

-- Drop and recreate profiles_select_admin without super_admin reference
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;

CREATE POLICY "profiles_select_admin"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_accounts
      WHERE admin_accounts.email = profiles.email
        AND admin_accounts.status = 'approved'
        AND admin_accounts.role = 'admin'
    )
  );

-- Fix login_activity RLS policy to remove super_admin reference
DROP POLICY IF EXISTS "Allow admins to read all login activity" ON public.login_activity;

CREATE POLICY "Allow admins to read all login activity"
  ON public.login_activity FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_accounts
      WHERE public.admin_accounts.supabase_user_id = auth.uid()
        AND public.admin_accounts.role = 'admin'
        AND public.admin_accounts.status = 'approved'
    )
  );

-- Fix admin_select_admin_all policy to remove super_admin reference
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'admin'
  ) THEN
    DROP POLICY IF EXISTS "admin_select_admin_all" ON public.admin;

    CREATE POLICY "admin_select_admin_all"
      ON public.admin FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.admin AS caller
          WHERE caller.supabase_user_id = auth.uid()
            AND caller.role = 'admin'
            AND caller.approval_status = 'approved'
        )
      );
  END IF;
END $$;

-- ============================================================================
-- 5. Fix any admin table role check constraints (if exists)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin'
    AND column_name = 'role'
    AND data_type = 'text'
  ) THEN
    ALTER TABLE public.admin
      DROP CONSTRAINT IF EXISTS admin_role_check;

    ALTER TABLE public.admin
      ADD CONSTRAINT admin_role_check CHECK (role IN ('user', 'admin'));
  END IF;
END $$;

-- ============================================================================
-- 6. Fix profiles dashboard sync migration references
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name = 'role'
  ) THEN
    UPDATE public.profiles
    SET role = 'user'
    WHERE role NOT IN ('user');
  END IF;
END $$;

-- ============================================================================
-- 7. Fix admin_accounts - ensure no super_admin roles remain
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin_accounts'
    AND column_name = 'role'
  ) THEN
    UPDATE public.admin_accounts
    SET role = 'admin'
    WHERE role NOT IN ('admin');
  END IF;
END $$;

-- ============================================================================
-- 8. Fix old admin table - ensure no forbidden roles remain (if exists)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin'
    AND column_name = 'role'
  ) THEN
    UPDATE public.admin
    SET role = 'admin'
    WHERE role IN ('super_admin', 'pending_admin');
  END IF;
END $$;

-- ============================================================================
-- 9. Enable Realtime on admin_accounts for dashboard updates
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'admin_accounts'
  ) THEN
    BEGIN
      alter publication supabase_realtime add table public.admin_accounts;
    EXCEPTION
      WHEN duplicate_object THEN
        NULL;
    END;
  END IF;
END $$;
