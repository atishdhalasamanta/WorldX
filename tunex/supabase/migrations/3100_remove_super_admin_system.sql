-- ============================================================================
-- TuneX — Remove Super Admin System
-- ============================================================================
-- Completely removes super_admin role, tables, functions, and policies.
-- Only 'user' and 'admin' roles remain.
-- Safe to re-run.
-- ============================================================================

-- ============================================================================
-- 1. Convert any super_admin roles to admin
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
    WHERE role = 'super_admin';
  END IF;
END $$;

-- ============================================================================
-- 2. Fix admin_accounts role check - only allow 'admin'
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin_accounts'
    AND column_name = 'role'
  ) THEN
    ALTER TABLE public.admin_accounts
      DROP CONSTRAINT IF EXISTS admin_accounts_role_check;

    ALTER TABLE public.admin_accounts
      ADD CONSTRAINT admin_accounts_role_check CHECK (role IN ('user', 'pending_admin', 'admin'));
  END IF;
END $$;

-- ============================================================================
-- 3. Remove super_admin from roles table
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'roles'
  ) THEN
    DELETE FROM public.roles WHERE name = 'super_admin';
  END IF;
END $$;

-- ============================================================================
-- 4. Drop super_admin-specific tables
-- ============================================================================
DROP TABLE IF EXISTS public.super_admin_activity_log CASCADE;
DROP TABLE IF EXISTS public.super_admin_permissions CASCADE;

-- ============================================================================
-- 5. Drop super_admin-specific functions
-- ============================================================================
DROP FUNCTION IF EXISTS public.is_super_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_super_admin_user() CASCADE;
DROP FUNCTION IF EXISTS public.get_admin_permissions(uuid) CASCADE;

-- ============================================================================
-- 6. Clean up super_admin references from admin_audit_log action check
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'admin_audit_log'
    AND column_name = 'action'
  ) THEN
    ALTER TABLE public.admin_audit_log
      DROP CONSTRAINT IF EXISTS admin_audit_log_action_check;

    ALTER TABLE public.admin_audit_log
      ADD CONSTRAINT admin_audit_log_action_check
      CHECK (action IN (
        'register_request',
        'existing_user_warning',
        'approval_notification',
        'approved',
        'rejected',
        'admin_login',
        'login_notification',
        'admin_approved_by_super_admin',
        'admin_rejected_by_super_admin',
        'admin_suspended_by_super_admin',
        'admin_reactivated_by_super_admin',
        'role_changed',
        'permission_granted',
        'permission_revoked',
        'security_event',
        'system_setting_changed',
        'content_flagged'
      ));
  END IF;
END $$;

-- ============================================================================
-- 7. Remove super_admin-specific RLS policies if they still exist
-- ============================================================================
DROP POLICY IF EXISTS "super_admins_can_delete_admin_accounts" ON public.admin_accounts;
DROP POLICY IF EXISTS "super_admins_can_insert_roles" ON public.roles;
DROP POLICY IF EXISTS "super_admins_can_update_roles" ON public.roles;
DROP POLICY IF EXISTS "super_admins_can_delete_roles" ON public.roles;
DROP POLICY IF EXISTS "super_admins_can_insert_role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS "super_admins_can_update_role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS "super_admins_can_delete_role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS "super_admins_can_insert_app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "super_admins_can_update_app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "super_admins_can_delete_app_settings" ON public.app_settings;
DROP POLICY IF EXISTS "super_admins_can_insert_backups" ON public.backups;
DROP POLICY IF EXISTS "super_admins_can_update_backups" ON public.backups;
DROP POLICY IF EXISTS "super_admins_can_delete_backups" ON public.backups;

-- ============================================================================
-- 8. Remove super_admin from any remaining role check constraints
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name = 'role'
  ) THEN
    ALTER TABLE public.profiles
      DROP CONSTRAINT IF EXISTS profiles_role_check;

    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role = 'user');
  END IF;
END $$;

-- ============================================================================
-- 9. Ensure no super_admin roles remain in any admin-like tables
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
