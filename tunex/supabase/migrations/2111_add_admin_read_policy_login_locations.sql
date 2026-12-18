-- Add admin read policy for login_locations
-- Allows active approved admins to read all login locations for the WorldX dashboard
-- Uses SECURITY DEFINER function to bypass RLS on admin_accounts table

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_accounts
    WHERE clerk_user_id = auth.uid()::text
    AND status = 'approved'
    AND account_status = 'active'
  );
END;
$$;

-- Admin policy: active approved admins can read all login locations
CREATE POLICY "Admins can read all login locations"
    ON public.login_locations
    FOR SELECT
    TO authenticated
    USING (public.is_active_admin());