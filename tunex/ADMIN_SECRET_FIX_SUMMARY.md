# Admin Secret Code Storage and Verification Fix

## Root Cause Analysis

The error `[VERIFY] No login secret hash found for admin` occurred because the `login_secret_hash` column was NULL when the verification route tried to read it.

### Two Secret Code Systems

The codebase has **two separate secret code systems** that serve different purposes:

1. **`secret_code_hash`** (Permanent)
   - Generated during admin approval
   - Format: `WX-XXXX-XXXX-XXXX` (e.g., `WX-83KF-91PQ-7X2A`)
   - Stored in `admin_accounts.secret_code_hash`
   - Used for initial admin setup/verification
   - Set in: `src/app/api/admin/approve/route.ts` (lines 292-320)

2. **`login_secret_hash`** (Temporary)
   - Generated during each login attempt
   - Format: 6-digit numeric code (e.g., `123456`)
   - Stored in `admin_accounts.login_secret_hash`
   - Used for two-step login verification (password + OTP)
   - Set in: `src/app/api/admin/login/route.ts` (lines 232-269)
   - Expires after 10 minutes
   - Cleared after successful verification

### Why `login_secret_hash` Became NULL

The `login_secret_hash` is designed to be NULL by default. It should only be set when:
1. An admin successfully authenticates with their password
2. The login route generates a temporary 6-digit code
3. The code is hashed and stored in `login_secret_hash`
4. The code is sent to the admin's email
5. The admin enters the code to complete login

If `login_secret_hash` is NULL during verification, it means:
- The admin did not complete the password authentication step first
- The login flow failed to set the hash (database error, RLS policy, etc.)
- The code expired and was cleared
- The admin is trying to verify without going through the login flow

## Fixes Applied

### 1. Enhanced Login Route Logging (`src/app/api/admin/login/route.ts`)

**Changes:**
- Added detailed logging for secret code generation
- Added logging for bcrypt hashing
- Added verification read-back after storage to confirm the hash was actually written
- Added critical error logging if hash is NULL after successful update

**Purpose:** Diagnose whether the hash is being generated, hashed, stored, and retrieved correctly.

### 2. Enhanced Repository Function (`src/lib/admin-approval/repository.ts`)

**Changes to `setLoginSecret()`:**
- Added detailed logging for input parameters (hash length, expiry)
- Added `.select()` to return the updated data for verification
- Added logging for database update success/failure
- Added critical error check: if update succeeds but returned data has NULL hash, return error
- Added detailed error logging with Supabase error codes, details, and hints

**Purpose:** Ensure the database update actually writes the hash and detect silent failures.

### 3. Enhanced Verification Route (`src/app/api/admin/verify-login-secret/route.ts`)

**Changes:**
- Added specific error message when `login_secret_hash` is NULL
- Changed from generic "No verification code was sent" to "Admin secret code has not been initialized"
- Added detailed logging for bcrypt comparison (input code, stored hash, comparison result)
- Added explanatory log about why the hash might be NULL

**Purpose:** Provide clear feedback to admins and developers when the hash is missing.

### 4. RLS Policy Verification

**Finding:** The `admin_accounts` table has RLS enabled with a deny-all policy for `anon` and `authenticated` roles. This is correct because:
- All access goes through the SERVICE-ROLE client (`supabaseAdmin`)
- Server-only API routes use the service role key
- This prevents any leaked anon/auth keys from accessing admin data

**Conclusion:** RLS policies are NOT blocking the updates. The service role has full access.

### 5. Database Schema Verification

**Finding:** The `login_secret_hash` column exists in the database (migration `20260727000001_add_login_secret_fields.sql`).

**Schema:**
```sql
login_secret_hash text
login_secret_expires_at timestamptz
login_secret_attempts integer not null default 0
login_secret_locked_until timestamptz
```

**Conclusion:** The column exists and is properly configured.

## Repair Script

Created `scripts/repair-admin-login-secrets.ts` to repair existing admins with NULL `login_secret_hash` values.

**Usage:**
```bash
npx tsx scripts/repair-admin-login-secrets.ts
```

**What it does:**
1. Finds all approved admins with NULL `login_secret_hash`
2. For each admin, generates a new temporary 6-digit code
3. Hashes it with bcrypt and stores it in `login_secret_hash`
4. Sets expiry to 10 minutes from now
5. Logs the temporary code for testing (expires in 10 minutes)

**Note:** This is a REPAIR script for debugging purposes. In normal operation, admins should simply sign in again to generate a new code.

## Expected Behavior After Fix

### Normal Login Flow:

1. **Password Authentication** (`POST /api/admin/login`)
   - Admin enters email + password
   - Server verifies password
   - Server generates 6-digit code
   - Server hashes code with bcrypt
   - Server stores hash in `login_secret_hash`
   - Server sends plaintext code to admin's email
   - Server returns `needsSecretVerification: true`
   - **Logs:** Code generated, hashed, stored successfully

2. **OTP Verification** (`POST /api/admin/verify-login-secret`)
   - Admin enters the 6-digit code from email
   - Server retrieves `login_secret_hash` from database
   - Server compares entered code with stored hash using `bcrypt.compare()`
   - If match: clears hash, creates Supabase session, returns success
   - If no match: increments attempts, locks after 5 failed attempts
   - **Logs:** Hash found, bcrypt comparison result

### Error Scenarios:

**Scenario 1: Admin tries to verify without logging in first**
- `login_secret_hash` is NULL
- Error: "Admin secret code has not been initialized"
- Message: "No verification code was sent. Please sign in again to generate a new verification code."
- **Fix:** Admin must complete password authentication first

**Scenario 2: Database update fails silently**
- Login route generates and hashes code
- `setLoginSecret()` returns error
- Login route returns 500 error
- **Logs:** Detailed error with Supabase error code, details, hint
- **Fix:** Investigate database connection, permissions, or schema issues

**Scenario 3: Code expired**
- `login_secret_expires_at` is in the past
- Error: "OTP expired"
- Message: "Verification code has expired. Please sign in again."
- **Fix:** Admin must sign in again to generate a new code

## Files Modified

1. `src/app/api/admin/login/route.ts` - Enhanced logging for secret generation and storage
2. `src/lib/admin-approval/repository.ts` - Enhanced `setLoginSecret()` with detailed logging and verification
3. `src/app/api/admin/verify-login-secret/route.ts` - Enhanced error message and logging for verification
4. `scripts/repair-admin-login-secrets.ts` - New repair script for debugging

## Testing Recommendations

1. **Test normal login flow:**
   - Sign in with email + password
   - Check logs for: code generated, hashed, stored successfully
   - Enter OTP from email
   - Check logs for: hash found, bcrypt comparison result

2. **Test error scenarios:**
   - Try to verify without logging in first
   - Verify error message is clear
   - Wait for code to expire (10 minutes)
   - Verify expired error message

3. **Test repair script:**
   - Manually set `login_secret_hash` to NULL for a test admin
   - Run repair script
   - Verify hash is set correctly
   - Test login with the temporary code

## Why This Fix Works

The original issue was that the code lacked visibility into what was happening during secret code generation and storage. The fixes add:

1. **Comprehensive logging** at every step of the flow
2. **Verification read-back** to confirm database writes actually succeed
3. **Specific error messages** that explain exactly what went wrong
4. **Repair tool** for debugging existing data issues

With these changes, any future issues with `login_secret_hash` being NULL will be immediately visible in the logs, making debugging much easier.
