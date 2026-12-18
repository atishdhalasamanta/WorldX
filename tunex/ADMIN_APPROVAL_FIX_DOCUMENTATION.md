# Admin Approval Workflow Fix - Root Cause Analysis

## Problem Summary

Admin account `atishdhalsamanta@gmail.com` existed in the database but had `login_secret_hash: NULL`, causing verification to fail with:
```
[VERIFY] No login secret hash found for admin
```

## Root Cause

The Admin Approval workflow had a critical design flaw: it generated and stored `secret_code_hash` (permanent secret for first-time login) but **never generated or stored `login_secret_hash`** (used for verification during login).

### Two Secret Systems Exist

1. **`secret_code_hash`** - Permanent secret code (e.g., "WX-83KF-91PQ")
   - Generated during approval
   - Sent via email to admin
   - Used for first-time login verification
   - Stored in `admin_accounts.secret_code_hash`

2. **`login_secret_hash`** - Temporary/permanent verification code
   - Should be generated during approval
   - Used for verification during login
   - Stored in `admin_accounts.login_secret_hash`

### Original Approval Flow (BROKEN)

```typescript
// src/app/api/admin/approve/route.ts (lines 292-320)
const plainSecretCode = generateSecretCode();
const secretCodeHash = await hashSecretCode(plainSecretCode);
const secretCodeEncrypted = encryptPassword(plainSecretCode);
const secretCodeExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

const { error: secretErr } = await supabaseAdmin
  .from("admin_accounts")
  .update({
    secret_code_hash: secretCodeHash,           // ✓ Set
    secret_code_encrypted: secretCodeEncrypted,  // ✓ Set
    secret_code_expiry: secretCodeExpiry,        // ✓ Set
    secret_code_expires_at: secretCodeExpiry,    // ✓ Set
    secret_code_generated: true,                 // ✓ Set
    secret_code_sent: true,                       // ✓ Set
    secret_code_generated_at: now,               // ✓ Set
    secret_verified: false,                       // ✓ Set
    // ❌ login_secret_hash NOT SET
    // ❌ login_secret_expires_at NOT SET
  })
  .eq("id", adminAccountId);
```

### Why This Caused NULL login_secret_hash

1. Admin account created via approval
2. `secret_code_hash` set correctly ✓
3. `login_secret_hash` never set ✗
4. Admin attempts to verify
5. Verification checks `admin.login_secret_hash`
6. Returns NULL → verification fails

### Login Flow (Correct but Insufficient)

The login endpoint (`/api/admin/login`) correctly generates `login_secret_hash`, but this only happens when an admin attempts password login:

```typescript
// src/app/api/admin/login/route.ts (lines 232-254)
const plainCode = generateSixDigitSecretCode();
const codeHash = await hashSecretCode(plainCode);
const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

const { error: secretError } = await setLoginSecret(admin.id, codeHash, expiresAt);
```

**Problem:** If admin never completes password login (e.g., goes directly to verification), `login_secret_hash` remains NULL.

## The Fix

### Updated Approval Flow

Modified `/api/admin/approve/route.ts` to generate and store BOTH hashes:

```typescript
// Step 1: Generate permanent secret code (for first-time login)
const plainSecretCode = generateSecretCode();
const secretCodeHash = await hashSecretCode(plainSecretCode);
const secretCodeEncrypted = encryptPassword(plainSecretCode);
const secretCodeExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

// Step 2: Generate permanent login secret hash (for verification)
const plainLoginSecret = generateSecretCode();
const loginSecretHash = await hashSecretCode(plainLoginSecret);
const loginSecretExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

// Step 3: Store both hashes in database
const { error: secretErr, data: updateData } = await supabaseAdmin
  .from("admin_accounts")
  .update({
    secret_code_hash: secretCodeHash,           // ✓ Permanent secret
    secret_code_encrypted: secretCodeEncrypted,
    secret_code_expiry: secretCodeExpiry,
    secret_code_expires_at: secretCodeExpiry,
    secret_code_generated: true,
    secret_code_sent: true,
    secret_code_generated_at: now,
    secret_verified: false,
    login_secret_hash: loginSecretHash,         // ✓ NEW: Login secret
    login_secret_expires_at: loginSecretExpiry, // ✓ NEW: Expiry
    login_secret_attempts: 0,
    login_secret_locked_until: null,
    updated_at: now,
  })
  .eq("id", adminAccountId)
  .select("login_secret_hash, secret_code_hash")
  .maybeSingle();

// Step 4: Verify storage before sending email
if (!updateData?.login_secret_hash || !updateData?.secret_code_hash) {
  console.error("[admin/approve] CRITICAL: Hashes not stored despite successful update!");
  await updateRequestFailed(request.id, approverId);
  return redirect("/admin/approval/invalid?reason=error");
}

// Step 5: Send emails (only after successful database update)
await sendAdminRegistrationApprovedEmail(...);
await sendSecretAdminCodeEmail(...);
```

### Key Improvements

1. **Generate both hashes** during approval
2. **Verify storage** with `.select()` before proceeding
3. **Fail-fast** if hashes not stored (don't send email)
4. **Comprehensive logging** at each step
5. **Transaction-like behavior** (email only sent after successful DB update)

## RLS Check

Row Level Security (RLS) on `admin_accounts`:
- **Policy:** `admin_accounts_no_access` denies all access to `anon` and `authenticated`
- **Service role:** Bypasses RLS (used in all API routes)
- **Conclusion:** RLS is NOT blocking the UPDATE. The issue was missing code, not permissions.

## Verification Endpoint Improvements

Updated `/api/admin/verify-login-secret/route.ts` to return descriptive errors:

```typescript
if (!loginSecretHash) {
  return NextResponse.json(
    { 
      success: false, 
      reason: "login_secret_hash_not_set",
      message: "Your admin account was approved before the login secret was properly initialized. Please contact support or try signing in again.",
      errorDetails: {
        adminId: admin.id,
        email: admin.email,
        issue: "login_secret_hash is NULL in database"
      }
    },
    { status: 401 }
  );
}
```

## Repair Script

Updated `scripts/repair-admin-login-secrets.ts` to fix existing admins with NULL `login_secret_hash`:

```typescript
// Uses permanent secret codes (matching fixed approval workflow)
const plainCode = generateSecretCode();
const codeHash = await hashSecretCode(plainCode);
const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

await supabaseAdmin
  .from("admin_accounts")
  .update({
    login_secret_hash: codeHash,
    login_secret_expires_at: expiresAt,
    login_secret_attempts: 0,
    login_secret_locked_until: null,
    updated_at: new Date().toISOString(),
  })
  .eq("id", admin.id);
```

**Usage:**
```bash
npx tsx scripts/repair-admin-login-secrets.ts
```

## Summary

| Issue | Root Cause | Fix |
|-------|-----------|-----|
| `login_secret_hash` NULL | Approval never set it | Generate and store during approval |
| Email sent despite DB error | No verification before email | Verify storage with `.select()` |
| Generic 401 error | No descriptive error details | Add `reason` and `errorDetails` fields |
| Existing admins broken | Historical data | Run repair script |

## Files Modified

1. `src/app/api/admin/approve/route.ts` - Generate and store `login_secret_hash` during approval
2. `src/app/api/admin/verify-login-secret/route.ts` - Add descriptive error for NULL hash
3. `scripts/repair-admin-login-secrets.ts` - Use permanent secret codes

## Testing

1. **New approval:** Should set both `secret_code_hash` and `login_secret_hash`
2. **Existing admin:** Run repair script to set `login_secret_hash`
3. **Verification:** Should succeed with descriptive errors if issues persist
