# Admin Profile Online/Offline Status Fix - Summary

## Problem
After successful admin login, the Admin Profile showed "Offline" even though the admin was authenticated and actively using the dashboard.

## Root Causes Identified

1. **Missing RLS Policy**: Authenticated admins could not update their own `login_activity` sessions for heartbeat (only service_role could update)
2. **No Client-Side Heartbeat**: AdminAuthGuard didn't send heartbeat updates to keep `last_seen` current
3. **Profile Page Loading State**: Fell back to stale `profile?.is_online` instead of showing "Checking..." during initial load
4. **Session Validation Gap**: Presence session was created during login but not re-established after session validation in AdminAuthGuard

## Changes Made

### 1. Database Migration (Manual Execution Required)
**File**: `supabase/migrations/2107_add_admin_login_activity_rls.sql`

This migration adds RLS policies to allow authenticated admins to update their own `login_activity` sessions:

```sql
-- Allow admins to update their own login_activity sessions (for heartbeat)
CREATE POLICY "Allow admins to update own login_activity"
  ON login_activity FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    AND role = 'admin'
  )
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'admin'
  );

-- Allow admins to insert their own login_activity sessions
CREATE POLICY "Allow admins to insert own login_activity"
  ON login_activity FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'admin'
  );
```

**IMPORTANT**: This migration must be executed manually in the Supabase SQL Editor because the automated migration tool failed due to database authentication issues.

### 2. AdminAuthGuard - Heartbeat Mechanism
**File**: `src/app/admin/components/AdminAuthGuard.tsx`

Added:
- Session ID generation and persistence (`sessionIdRef`)
- `startHeartbeat()` function that:
  - Generates a unique session ID using `randomUUID()`
  - Creates or updates `login_activity` record with current timestamp
  - Runs heartbeat every 30 seconds to update `last_seen`
- `stopHeartbeat()` function to clean up on logout/unmount
- Heartbeat starts immediately after successful session validation
- Heartbeat stops on logout and component unmount

### 3. Admin Profile Page - Loading State Fix
**File**: `src/app/admin/profile/page.tsx`

Changed:
- Removed fallback to stale `profile?.is_online` during loading
- Now shows "Checking..." while presence data is being loaded
- Only displays "Online" or "Offline" after actual presence data is available

**Before**:
```typescript
const displayIsOnline = presence.loading ? (profile?.is_online ?? false) : presence.isOnline;
const statusLabel = presence.loading ? (profile?.is_online ? "Online" : "Offline") : (presence.isOnline ? "Online" : "Offline");
```

**After**:
```typescript
const displayIsOnline = presence.loading ? false : presence.isOnline;
const statusLabel = presence.loading ? "Checking..." : (presence.isOnline ? "Online" : "Offline");
```

## How It Works Now

### Login Flow
1. Admin logs in via `/api/admin/login`
2. Server creates `login_activity` record with `is_online = true` and `last_seen = NOW()`
3. AdminAuthGuard validates session
4. **NEW**: AdminAuthGuard starts client-side heartbeat immediately
5. Heartbeat updates `last_seen` every 30 seconds
6. Profile page shows "Online" based on recent heartbeat

### Presence Calculation
The `useAdminPresence` hook:
- Queries `login_activity` table for active sessions
- Filters sessions where `last_seen` is within 90 seconds
- Admin is "Online" if at least one session has recent heartbeat
- Admin is "Offline" only when all sessions are stale

### Logout Flow
1. Admin clicks logout
2. AdminAuthGuard stops heartbeat
3. Logout API marks current session as `is_online = false`
4. If no other active sessions exist, `admin_profiles.is_online` is set to false

## Testing Instructions

### Prerequisite
Execute the migration in Supabase SQL Editor:
```sql
-- Copy contents from supabase/migrations/2107_add_admin_login_activity_rls.sql
```

### Test A: Login and Check Status
1. Open admin login page
2. Login successfully
3. Navigate to Profile page
4. **Expected**: Profile shows "● Online" with green indicator

### Test B: Refresh Profile
1. While logged in, refresh the Profile page
2. **Expected**: Profile shows "● Online" (may briefly show "Checking...")

### Test C: Navigate Between Pages
1. Navigate between different admin pages
2. Return to Profile
3. **Expected**: Profile shows "● Online"

### Test D: Wait Several Minutes
1. Stay on admin dashboard for several minutes
2. Check Profile page
3. **Expected**: Profile shows "● Online" (heartbeat continues)

### Test E: Logout
1. Click logout
2. **Expected**: Redirected to login, profile would show "● Offline" if checked

### Test F: Login Again
1. Login again after logout
2. **Expected**: Profile shows "● Online"

### Test G: Browser/Device Off
1. Close browser without logout
2. Wait 90+ seconds
3. **Expected**: Presence timeout marks admin as "● Offline"

### Test H: Multiple Tabs
1. Open admin dashboard in two tabs
2. Close one tab
3. **Expected**: Still "● Online" (other tab maintains heartbeat)

### Test I: Multiple Devices
1. Login on two devices
2. Logout from one
3. **Expected**: Still "● Online" (second device maintains heartbeat)

## Verification

After login, verify in Supabase:
```sql
SELECT 
  session_id,
  user_id,
  role,
  email,
  login_at,
  last_seen,
  is_online
FROM login_activity
WHERE role = 'admin'
  AND is_online = true
ORDER BY last_seen DESC;
```

Confirm that `last_seen` updates approximately every 30 seconds.

## Notes

- The heartbeat mechanism is separate from authentication - heartbeat failures do not log the admin out
- Multiple sessions are supported - admin is online if ANY session has recent heartbeat
- The 90-second timeout allows for network delays and temporary disconnections
- Session ID is persisted for the lifetime of the browser session to ensure consistent heartbeat updates
