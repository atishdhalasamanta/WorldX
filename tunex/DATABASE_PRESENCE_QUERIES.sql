-- ============================================================================
-- Database Queries to Verify Admin Online/Offline Status
-- ============================================================================
-- Run these queries in Supabase SQL Editor to check presence status
-- ============================================================================

-- 1. Check admin_profiles for online status
-- This shows the current online status from admin_profiles table
SELECT 
  ap.admin_id,
  aa.email,
  aa.full_name,
  ap.is_online,
  ap.last_active,
  CASE 
    WHEN ap.is_online = true AND ap.last_active > NOW() - INTERVAL '90 seconds' THEN 'Online'
    ELSE 'Offline'
  END as calculated_status
FROM admin_profiles ap
JOIN admin_accounts aa ON ap.admin_id = aa.id
ORDER BY ap.last_active DESC;

-- 2. Check login_activity for active sessions
-- This shows all active login sessions with last_seen timestamps
SELECT 
  id,
  session_id,
  user_id,
  role,
  email,
  full_name,
  is_online,
  login_at,
  last_seen,
  CASE 
    WHEN is_online = true AND last_seen > NOW() - INTERVAL '90 seconds' THEN 'Active'
    ELSE 'Inactive'
  END as session_status,
  EXTRACT(EPOCH FROM (NOW() - last_seen))::integer as seconds_since_last_seen
FROM login_activity
WHERE role = 'admin'
  AND is_online = true
ORDER BY last_seen DESC;

-- 3. Check specific admin's presence
-- Replace 'your_admin_email@example.com' with actual admin email
SELECT 
  aa.email,
  aa.full_name,
  ap.is_online as profile_online,
  ap.last_active as profile_last_active,
  COUNT(DISTINCT la.id) as active_sessions,
  MAX(la.last_seen) as latest_session_last_seen,
  CASE 
    WHEN ap.is_online = true OR MAX(la.last_seen) > NOW() - INTERVAL '90 seconds' THEN 'Online'
    ELSE 'Offline'
  END as overall_status
FROM admin_accounts aa
LEFT JOIN admin_profiles ap ON aa.id = ap.admin_id
LEFT JOIN login_activity la ON aa.supabase_user_id = la.user_id AND la.role = 'admin' AND la.is_online = true
WHERE aa.email = 'your_admin_email@example.com'
GROUP BY aa.id, aa.email, aa.full_name, ap.is_online, ap.last_active;

-- 4. Real-time monitoring query
-- Shows admins who are currently online (within last 90 seconds)
SELECT 
  aa.email,
  aa.full_name,
  ap.last_active,
  la.session_id,
  la.last_seen,
  la.browser,
  la.device_type,
  la.ip_address
FROM admin_accounts aa
JOIN admin_profiles ap ON aa.id = ap.admin_id
LEFT JOIN login_activity la ON aa.supabase_user_id = la.user_id 
  AND la.role = 'admin' 
  AND la.is_online = true
  AND la.last_seen > NOW() - INTERVAL '90 seconds'
WHERE ap.is_online = true
  OR la.last_seen > NOW() - INTERVAL '90 seconds'
ORDER BY la.last_seen DESC;

-- 5. Check heartbeat updates over time
-- Shows recent heartbeat activity for a specific admin
-- Replace 'your_supabase_user_id' with actual UUID
SELECT 
  session_id,
  login_at,
  last_seen,
  is_online,
  EXTRACT(EPOCH FROM (last_seen - login_at))::integer as session_duration_seconds
FROM login_activity
WHERE user_id = 'your_supabase_user_id'
  AND role = 'admin'
ORDER BY last_seen DESC
LIMIT 10;

-- 6. Verify offline timeout is working
-- Shows sessions that should be marked offline (last_seen > 90 seconds ago)
SELECT 
  email,
  session_id,
  last_seen,
  is_online,
  EXTRACT(EPOCH FROM (NOW() - last_seen))::integer as seconds_ago,
  CASE 
    WHEN EXTRACT(EPOCH FROM (NOW() - last_seen))::integer > 90 THEN 'Should be Offline'
    ELSE 'Still Online'
  END as expected_status
FROM login_activity
WHERE role = 'admin'
  AND is_online = true
ORDER BY last_seen ASC;
