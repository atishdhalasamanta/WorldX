-- ============================================================
-- 0039_rls_policies.sql
-- TuneX RLS - corrected (no recursive admin_accounts policies)
-- ============================================================

-- ============================================================
-- SECURITY DEFINER HELPER FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin
    WHERE supabase_user_id = auth.uid()
      AND role IN ('admin', 'super_admin')
      AND approval_status = 'approved'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin_user() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_super_admin_user()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin
    WHERE supabase_user_id = auth.uid()
      AND role = 'super_admin'
      AND approval_status = 'approved'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin_user() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin_user() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  result boolean;
BEGIN
  BEGIN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.admin_accounts WHERE supabase_user_id = auth.uid() AND role = ''super_admin'' AND status = ''approved'')'
    INTO result;
    RETURN result;
  EXCEPTION WHEN undefined_column THEN
    RETURN false;
  END;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;


-- ============================================================
-- ADMIN TABLE RLS
-- ============================================================

ALTER TABLE public.admin ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_admin" ON public.admin;

CREATE POLICY "admins_can_view_admin"
ON public.admin
FOR SELECT
TO authenticated
USING (
  supabase_user_id = auth.uid()
);


-- ============================================================
-- ADMIN ACCOUNTS
-- ============================================================

ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_all_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_view_all_admin_accounts"
  ON public.admin_accounts
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "admins_can_insert_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_insert_admin_accounts"
  ON public.admin_accounts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "admins_can_update_admin_accounts" ON public.admin_accounts;
CREATE POLICY "admins_can_update_admin_accounts"
  ON public.admin_accounts
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user()
  );

DROP POLICY IF EXISTS "super_admins_can_delete_admin_accounts" ON public.admin_accounts;
CREATE POLICY "super_admins_can_delete_admin_accounts"
  ON public.admin_accounts
  FOR DELETE
  TO authenticated
  USING (
    (SELECT public.is_super_admin())
  );


-- ============================================================
-- SONG SUBMISSIONS RLS Policies
-- ============================================================

ALTER TABLE song_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_all_submissions" ON song_submissions;
CREATE POLICY "admins_can_view_all_submissions"
ON song_submissions FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_submissions" ON song_submissions;
CREATE POLICY "admins_can_insert_submissions"
ON song_submissions FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_submissions" ON song_submissions;
CREATE POLICY "admins_can_update_submissions"
ON song_submissions FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_submissions" ON song_submissions;
CREATE POLICY "admins_can_delete_submissions"
ON song_submissions FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- EXPLORE SECTIONS RLS Policies
-- ============================================================

ALTER TABLE explore_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_explore_sections" ON explore_sections;
CREATE POLICY "admins_can_view_explore_sections"
ON explore_sections FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_explore_sections" ON explore_sections;
CREATE POLICY "admins_can_insert_explore_sections"
ON explore_sections FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_explore_sections" ON explore_sections;
CREATE POLICY "admins_can_update_explore_sections"
ON explore_sections FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_explore_sections" ON explore_sections;
CREATE POLICY "admins_can_delete_explore_sections"
ON explore_sections FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- EXPLORE SECTION SONGS RLS Policies
-- ============================================================

ALTER TABLE explore_section_songs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_explore_section_songs" ON explore_section_songs;
CREATE POLICY "admins_can_view_explore_section_songs"
ON explore_section_songs FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_explore_section_songs" ON explore_section_songs;
CREATE POLICY "admins_can_insert_explore_section_songs"
ON explore_section_songs FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_explore_section_songs" ON explore_section_songs;
CREATE POLICY "admins_can_update_explore_section_songs"
ON explore_section_songs FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_explore_section_songs" ON explore_section_songs;
CREATE POLICY "admins_can_delete_explore_section_songs"
ON explore_section_songs FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- BANNERS RLS Policies
-- ============================================================

ALTER TABLE banners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_banners" ON banners;
CREATE POLICY "admins_can_view_banners"
ON banners FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_banners" ON banners;
CREATE POLICY "admins_can_insert_banners"
ON banners FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_banners" ON banners;
CREATE POLICY "admins_can_update_banners"
ON banners FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_banners" ON banners;
CREATE POLICY "admins_can_delete_banners"
ON banners FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- REPORTS RLS Policies
-- ============================================================

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_reports" ON reports;
CREATE POLICY "admins_can_view_reports"
ON reports FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_reports" ON reports;
CREATE POLICY "admins_can_insert_reports"
ON reports FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_reports" ON reports;
CREATE POLICY "admins_can_update_reports"
ON reports FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_reports" ON reports;
CREATE POLICY "admins_can_delete_reports"
ON reports FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- ADMIN LOGS RLS Policies
-- ============================================================

ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_admin_logs" ON admin_logs;
CREATE POLICY "admins_can_view_admin_logs"
ON admin_logs FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "system_can_insert_admin_logs" ON admin_logs;
CREATE POLICY "system_can_insert_admin_logs"
ON admin_logs FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "no_update_admin_logs" ON admin_logs;
CREATE POLICY "no_update_admin_logs"
ON admin_logs FOR UPDATE
USING (false);

DROP POLICY IF EXISTS "no_delete_admin_logs" ON admin_logs;
CREATE POLICY "no_delete_admin_logs"
ON admin_logs FOR DELETE
USING (false);


-- ============================================================
-- ROLES RLS Policies
-- ============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'roles' AND table_schema = 'public'
  ) THEN
    ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "admins_can_view_roles" ON roles;
    CREATE POLICY "admins_can_view_roles"
    ON roles FOR SELECT
    USING (auth.uid() IS NOT NULL);

    DROP POLICY IF EXISTS "super_admins_can_insert_roles" ON roles;
    CREATE POLICY "super_admins_can_insert_roles"
    ON roles FOR INSERT
    WITH CHECK (
      (SELECT public.is_super_admin_user())
    );

    DROP POLICY IF EXISTS "super_admins_can_update_roles" ON roles;
    CREATE POLICY "super_admins_can_update_roles"
    ON roles FOR UPDATE
    USING (
      (SELECT public.is_super_admin_user())
    );

    DROP POLICY IF EXISTS "super_admins_can_delete_roles" ON roles;
    CREATE POLICY "super_admins_can_delete_roles"
    ON roles FOR DELETE
    USING (
      (SELECT public.is_super_admin_user())
    );
  END IF;
END $$;


-- ============================================================
-- ROLE PERMISSIONS RLS Policies
-- ============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'role_permissions' AND table_schema = 'public'
  ) THEN
    ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "admins_can_view_role_permissions" ON role_permissions;
    CREATE POLICY "admins_can_view_role_permissions"
    ON role_permissions FOR SELECT
    USING (auth.uid() IS NOT NULL);

    DROP POLICY IF EXISTS "super_admins_can_insert_role_permissions" ON role_permissions;
    CREATE POLICY "super_admins_can_insert_role_permissions"
    ON role_permissions FOR INSERT
    WITH CHECK (
      (SELECT public.is_super_admin_user())
    );

    DROP POLICY IF EXISTS "super_admins_can_update_role_permissions" ON role_permissions;
    CREATE POLICY "super_admins_can_update_role_permissions"
    ON role_permissions FOR UPDATE
    USING (
      (SELECT public.is_super_admin_user())
    );

    DROP POLICY IF EXISTS "super_admins_can_delete_role_permissions" ON role_permissions;
    CREATE POLICY "super_admins_can_delete_role_permissions"
    ON role_permissions FOR DELETE
    USING (
      (SELECT public.is_super_admin_user())
    );
  END IF;
END $$;


-- ============================================================
-- HOMEPAGE SECTIONS RLS Policies
-- ============================================================

ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_homepage_sections" ON homepage_sections;
CREATE POLICY "admins_can_view_homepage_sections"
ON homepage_sections FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_homepage_sections" ON homepage_sections;
CREATE POLICY "admins_can_insert_homepage_sections"
ON homepage_sections FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_homepage_sections" ON homepage_sections;
CREATE POLICY "admins_can_update_homepage_sections"
ON homepage_sections FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_homepage_sections" ON homepage_sections;
CREATE POLICY "admins_can_delete_homepage_sections"
ON homepage_sections FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- NOTIFICATIONS RLS Policies
-- ============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'notifications' AND table_schema = 'public'
  ) THEN
    ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "users_can_view_own_notifications" ON notifications;
    DROP POLICY IF EXISTS "users_can_update_own_notifications" ON notifications;
    DROP POLICY IF EXISTS "users_can_delete_own_notifications" ON notifications;
    DROP POLICY IF EXISTS "admins_can_view_all_notifications" ON notifications;
    DROP POLICY IF EXISTS "system_can_insert_notifications" ON notifications;

    CREATE POLICY "admins_can_view_all_notifications"
      ON notifications FOR SELECT
      USING (
        (SELECT public.is_admin_user())
      );

    CREATE POLICY "system_can_insert_notifications"
      ON notifications FOR INSERT
      WITH CHECK (true);
  END IF;
END $$;


-- ============================================================
-- BLOCKED IPS RLS Policies
-- ============================================================

ALTER TABLE blocked_ips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_blocked_ips" ON blocked_ips;
CREATE POLICY "admins_can_view_blocked_ips"
ON blocked_ips FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_insert_blocked_ips" ON blocked_ips;
CREATE POLICY "admins_can_insert_blocked_ips"
ON blocked_ips FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_update_blocked_ips" ON blocked_ips;
CREATE POLICY "admins_can_update_blocked_ips"
ON blocked_ips FOR UPDATE
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "admins_can_delete_blocked_ips" ON blocked_ips;
CREATE POLICY "admins_can_delete_blocked_ips"
ON blocked_ips FOR DELETE
USING (auth.uid() IS NOT NULL);


-- ============================================================
-- USER SESSIONS RLS Policies
-- ============================================================

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_sessions" ON user_sessions;
CREATE POLICY "users_can_view_own_sessions"
ON user_sessions FOR SELECT
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "admins_can_view_all_sessions" ON user_sessions;
CREATE POLICY "admins_can_view_all_sessions"
ON user_sessions FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "system_can_insert_sessions" ON user_sessions;
CREATE POLICY "system_can_insert_sessions"
ON user_sessions FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "users_can_delete_own_sessions" ON user_sessions;
CREATE POLICY "users_can_delete_own_sessions"
ON user_sessions FOR DELETE
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "admins_can_delete_sessions" ON user_sessions;
CREATE POLICY "admins_can_delete_sessions"
ON user_sessions FOR DELETE
USING (
  (SELECT public.is_admin_user())
);


-- ============================================================
-- APP SETTINGS RLS Policies
-- ============================================================

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_app_settings" ON app_settings;
CREATE POLICY "admins_can_view_app_settings"
ON app_settings FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "super_admins_can_insert_app_settings" ON app_settings;
CREATE POLICY "super_admins_can_insert_app_settings"
ON app_settings FOR INSERT
WITH CHECK (
  (SELECT public.is_super_admin_user())
);

DROP POLICY IF EXISTS "super_admins_can_update_app_settings" ON app_settings;
CREATE POLICY "super_admins_can_update_app_settings"
ON app_settings FOR UPDATE
USING (
  (SELECT public.is_super_admin_user())
);

DROP POLICY IF EXISTS "super_admins_can_delete_app_settings" ON app_settings;
CREATE POLICY "super_admins_can_delete_app_settings"
ON app_settings FOR DELETE
USING (
  (SELECT public.is_super_admin_user())
);


-- ============================================================
-- BACKUPS RLS Policies
-- ============================================================

ALTER TABLE backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_backups" ON backups;
CREATE POLICY "admins_can_view_backups"
ON backups FOR SELECT
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "super_admins_can_insert_backups" ON backups;
CREATE POLICY "super_admins_can_insert_backups"
ON backups FOR INSERT
WITH CHECK (
  (SELECT public.is_super_admin_user())
);

DROP POLICY IF EXISTS "super_admins_can_update_backups" ON backups;
CREATE POLICY "super_admins_can_update_backups"
ON backups FOR UPDATE
USING (
  (SELECT public.is_super_admin_user())
);

DROP POLICY IF EXISTS "super_admins_can_delete_backups" ON backups;
CREATE POLICY "super_admins_can_delete_backups"
ON backups FOR DELETE
USING (
  (SELECT public.is_super_admin_user())
);


-- ============================================================
-- SONGS RLS Policies (Enhanced)
-- ============================================================

ALTER TABLE songs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_all_songs" ON songs;
CREATE POLICY "admins_can_view_all_songs"
ON songs FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "users_can_view_active_songs" ON songs;
CREATE POLICY "users_can_view_active_songs"
ON songs FOR SELECT
USING (status = 'active');

DROP POLICY IF EXISTS "admins_can_insert_songs" ON songs;
CREATE POLICY "admins_can_insert_songs"
ON songs FOR INSERT
WITH CHECK (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "admins_can_update_songs" ON songs;
CREATE POLICY "admins_can_update_songs"
ON songs FOR UPDATE
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "admins_can_delete_songs" ON songs;
CREATE POLICY "admins_can_delete_songs"
ON songs FOR DELETE
USING (
  (SELECT public.is_admin_user())
);


-- ============================================================
-- PROFILES RLS Policies (Enhanced)
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_own_profile" ON profiles;
CREATE POLICY "users_can_view_own_profile"
ON profiles FOR SELECT
USING (id = auth.uid());

DROP POLICY IF EXISTS "admins_can_view_all_profiles" ON profiles;
CREATE POLICY "admins_can_view_all_profiles"
ON profiles FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "users_can_update_own_profile" ON profiles;
CREATE POLICY "users_can_update_own_profile"
ON profiles FOR UPDATE
USING (id = auth.uid());

DROP POLICY IF EXISTS "admins_can_update_profiles" ON profiles;
CREATE POLICY "admins_can_update_profiles"
ON profiles FOR UPDATE
USING (
  (SELECT public.is_admin_user())
);


-- ============================================================
-- ARTISTS RLS Policies (Enhanced)
-- ============================================================

ALTER TABLE artists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_can_view_all_artists" ON artists;
CREATE POLICY "admins_can_view_all_artists"
ON artists FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "users_can_view_verified_artists" ON artists;
CREATE POLICY "users_can_view_verified_artists"
ON artists FOR SELECT
USING (verification_status = 'verified');

DROP POLICY IF EXISTS "admins_can_insert_artists" ON artists;
CREATE POLICY "admins_can_insert_artists"
ON artists FOR INSERT
WITH CHECK (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "admins_can_update_artists" ON artists;
CREATE POLICY "admins_can_update_artists"
ON artists FOR UPDATE
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "admins_can_delete_artists" ON artists;
CREATE POLICY "admins_can_delete_artists"
ON artists FOR DELETE
USING (
  (SELECT public.is_admin_user())
);


-- ============================================================
-- PLAYLISTS RLS Policies (Enhanced)
-- ============================================================

ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_can_view_playlists" ON playlists;
CREATE POLICY "users_can_view_playlists"
ON playlists FOR SELECT
USING (
  user_id = auth.uid() OR visibility = 'public'
);

DROP POLICY IF EXISTS "admins_can_view_all_playlists" ON playlists;
CREATE POLICY "admins_can_view_all_playlists"
ON playlists FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "users_can_insert_playlists" ON playlists;
CREATE POLICY "users_can_insert_playlists"
ON playlists FOR INSERT
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "users_can_update_own_playlists" ON playlists;
CREATE POLICY "users_can_update_own_playlists"
ON playlists FOR UPDATE
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "admins_can_update_playlists" ON playlists;
CREATE POLICY "admins_can_update_playlists"
ON playlists FOR UPDATE
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "users_can_delete_own_playlists" ON playlists;
CREATE POLICY "users_can_delete_own_playlists"
ON playlists FOR DELETE
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "admins_can_delete_playlists" ON playlists;
CREATE POLICY "admins_can_delete_playlists"
ON playlists FOR DELETE
USING (
  (SELECT public.is_admin_user())
);


-- ============================================================
-- ACTIVITY LOGS RLS Policies (Enhanced)
-- ============================================================

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'activity_logs'
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) THEN
    DROP POLICY IF EXISTS "users_can_view_own_activity_logs" ON activity_logs;
    CREATE POLICY "users_can_view_own_activity_logs"
    ON activity_logs FOR SELECT
    USING (user_id = auth.uid());
  END IF;
END $$;

DROP POLICY IF EXISTS "admins_can_view_all_activity_logs" ON activity_logs;
CREATE POLICY "admins_can_view_all_activity_logs"
ON activity_logs FOR SELECT
USING (
  (SELECT public.is_admin_user())
);

DROP POLICY IF EXISTS "system_can_insert_activity_logs" ON activity_logs;
CREATE POLICY "system_can_insert_activity_logs"
ON activity_logs FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "no_update_activity_logs" ON activity_logs;
CREATE POLICY "no_update_activity_logs"
ON activity_logs FOR UPDATE
USING (false);

DROP POLICY IF EXISTS "no_delete_activity_logs" ON activity_logs;
CREATE POLICY "no_delete_activity_logs"
ON activity_logs FOR DELETE
USING (false);


-- ============================================================
-- FUNCTION GRANTS
-- ============================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'log_admin_action') THEN
    GRANT EXECUTE ON FUNCTION log_admin_action TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'increment_explore_section_song_count') THEN
    GRANT EXECUTE ON FUNCTION increment_explore_section_song_count TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'decrement_explore_section_song_count') THEN
    GRANT EXECUTE ON FUNCTION decrement_explore_section_song_count TO authenticated;
  END IF;
END $$;
