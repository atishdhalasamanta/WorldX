import { NextRequest, NextResponse } from "next/server";

import { rateLimit } from "@/lib/rate-limit";
import {
  findAuthUserByEmail,
  findRequestByToken,
  findAdminIdByEmail,
  isExpired,
  invalidateRequestToken,
  updateRequestApproved,
  updateRequestFailed,
  ensureSchemaValidated,
  approvePublicAdmin,
} from "@/lib/admin-approval/repository";
import {
  decryptPassword,
  encryptPassword,
} from "@/lib/admin-approval/crypto";
import {
  sendAdminRegistrationApprovedEmail,
  sendSecretAdminCodeEmail,
} from "@/lib/email";
import {
  generateSecretCode,
  hashSecretCode,
} from "@/lib/admin-approval/secret-code";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ADMIN_APPROVAL_EMAILS } from "@/lib/admin-approval/config";
import { generateRequestNumber } from "@/lib/admin-approval/token";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const redirect = (path: string) =>
  NextResponse.redirect(
    new URL(
      path,
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    )
  );

/**
 * Find the Supabase Auth user for the admin email.
 *
 * IMPORTANT:
 * If the Auth user already exists, its password is UPDATED.
 *
 * This fixes the situation where:
 * - an admin registered previously
 * - the Auth user already existed
 * - the admin registered/approved again with a new password
 * - the old Auth password remained active
 *
 * The admin login uses this password through:
 * supabase.auth.signInWithPassword()
 */
async function findOrCreateAuthUser(
  email: string,
  password: string,
  fullName: string
) {
  const cleanEmail = email.trim().toLowerCase();

  console.log(
    "[admin/approve] Checking for existing Auth user:",
    cleanEmail
  );

  const existing = await findAuthUserByEmail(cleanEmail);

  if (existing) {
    console.log(
      "[admin/approve] Existing Auth user found. Synchronizing password:",
      {
        email: cleanEmail,
        userId: existing.id,
      }
    );

    const { data, error } =
      await supabaseAdmin.auth.admin.updateUserById(
        existing.id,
        {
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
          },
          app_metadata: {
            admin_candidate: true,
          },
        }
      );

    if (error) {
      console.error(
        "[admin/approve] Failed to synchronize existing Auth user:",
        {
          email: cleanEmail,
          userId: existing.id,
          message: error.message,
          code: error.code,
          status: error.status,
        }
      );

      throw error;
    }

    if (!data?.user) {
      throw new Error(
        "Supabase Auth password synchronization returned no user."
      );
    }

    console.log(
      "[admin/approve] Existing Auth user password synchronized successfully:",
      {
        email: cleanEmail,
        userId: data.user.id,
      }
    );

    return {
      authUserId: data.user.id,
      reused: true,
    };
  }

  console.log(
    "[admin/approve] No existing Auth user found. Creating new one:",
    cleanEmail
  );

  let authUserId: string | null = null;
  let retries = 0;

  while (retries < 3) {
    const { data, error } =
      await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
        },
        app_metadata: {
          admin_candidate: true,
        },
      });

    if (error) {
      if (error.code === "email_exists") {
        console.log(
          "[admin/approve] createUser returned email_exists. Finding existing user:",
          cleanEmail
        );

        const reused =
          await findAuthUserByEmail(cleanEmail);

        if (reused) {
          console.log(
            "[admin/approve] Existing Auth user found after email_exists. Synchronizing password:",
            {
              email: cleanEmail,
              userId: reused.id,
            }
          );

          const {
            data: updated,
            error: updateError,
          } =
            await supabaseAdmin.auth.admin.updateUserById(
              reused.id,
              {
                password,
                email_confirm: true,
                user_metadata: {
                  full_name: fullName,
                },
                app_metadata: {
                  admin_candidate: true,
                },
              }
            );

          if (updateError) {
            console.error(
              "[admin/approve] Failed to synchronize Auth user after email_exists:",
              {
                email: cleanEmail,
                userId: reused.id,
                message: updateError.message,
                code: updateError.code,
                status: updateError.status,
              }
            );

            throw updateError;
          }

          if (!updated?.user) {
            throw new Error(
              "Auth user update returned no user after email_exists."
            );
          }

          return {
            authUserId: updated.user.id,
            reused: true,
          };
        }

        throw new Error(
          "Auth user exists but could not be retrieved."
        );
      }

      console.error(
        "[admin/approve] createUser failed:",
        {
          email: cleanEmail,
          message: error.message,
          code: error.code,
          status: error.status,
        }
      );

      throw error;
    }

    if (!data?.user) {
      console.error(
        "[admin/approve] createUser returned no user:",
        cleanEmail
      );

      retries++;
      continue;
    }

    authUserId = data.user.id;

    console.log(
      "[admin/approve] Created new Auth user:",
      {
        email: cleanEmail,
        userId: authUserId,
      }
    );

    break;
  }

  if (!authUserId) {
    throw new Error(
      "Failed to create Auth user after retries."
    );
  }

  return {
    authUserId,
    reused: false,
  };
}

export async function GET(req: NextRequest) {
  const ip =
    req.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      .trim() ?? "unknown";

  if (
    !rateLimit(
      "admin-approve:ip:" + ip,
      30,
      60 * 60
    ).allowed
  ) {
    return redirect("/admin/login");
  }

  const token =
    req.nextUrl.searchParams.get("token");

  if (!token) {
    console.error(
      "[admin/approve] Token missing from URL"
    );

    return redirect("/admin/login");
  }

  try {
    await ensureSchemaValidated();
  } catch (error) {
    console.error(
      "[admin/approve] Schema validation failed:",
      error
    );

    return redirect("/admin/login");
  }

  console.log(
    "[admin/approve] Processing approval token:",
    {
      token: token.slice(0, 8) + "...",
    }
  );

  const request =
    await findRequestByToken(token);

  if (!request) {
    console.error(
      "[admin/approve] Invalid token - request not found"
    );

    return redirect("/admin/login");
  }

  if (
    isExpired(
      request.approval_token_expires_at
    )
  ) {
    console.error(
      "[admin/approve] Token expired:",
      request.approval_token_expires_at
    );

    return redirect("/admin/login");
  }

  if (request.status === "approved") {
    console.log(
      "[admin/approve] Request already approved:",
      {
        requestId: request.id,
      }
    );

    return redirect("/admin/login");
  }

  if (request.status !== "pending") {
    console.error(
      "[admin/approve] Request not pending:",
      request.status
    );

    return redirect("/admin/login");
  }

  if (!request.password_encrypted) {
    console.error(
      "[admin/approve] Password unavailable for request:",
      {
        requestId: request.id,
      }
    );

    await updateRequestFailed(
      request.id,
      "Email Approval"
    );

    return redirect("/admin/login");
  }

  const approverEmail =
    ADMIN_APPROVAL_EMAILS[0] ??
    "Email Approval";

  const approverId =
    await findAdminIdByEmail(
      approverEmail
    );

  let authUserId: string;
  let adminAccountId = "";
  let adminAccountCreated = false;

  try {
    /*
     * ==========================================================
     * DECRYPT REGISTRATION PASSWORD
     * ==========================================================
     */
    const password =
      decryptPassword(
        request.password_encrypted
      );

    /*
     * ==========================================================
     * CREATE / UPDATE SUPABASE AUTH USER
     * ==========================================================
     */
    const {
      authUserId: userId,
      reused,
    } =
      await findOrCreateAuthUser(
        request.email,
        password,
        request.full_name
      );

    authUserId = userId;

    console.log(
      "[admin/approve] Auth user prepared:",
      {
        requestId: request.id,
        requestEmail: request.email,
        authUserId,
        reusedAuthUser: reused,
      }
    );

    const now =
      new Date().toISOString();

    /*
     * ==========================================================
     * FIND EXISTING ADMIN ACCOUNT
     * ==========================================================
     */
    const {
      data: existingAdmin,
      error: fetchErr,
    } =
      await supabaseAdmin
        .from("admin_accounts")
        .select("id, admin_code")
        .eq("email", request.email)
        .maybeSingle();

    if (fetchErr) {
      console.error(
        "[admin/approve] Error checking existing admin:",
        {
          email: request.email,
          error: fetchErr.message,
        }
      );

      throw fetchErr;
    }

    const adminCode =
      existingAdmin?.admin_code ??
      generateRequestNumber();

    /*
     * ==========================================================
     * UPDATE EXISTING ADMIN
     * ==========================================================
     */
    if (existingAdmin) {
      console.log(
        "[admin/approve] Updating existing admin account:",
        {
          adminId: existingAdmin.id,
        }
      );

      const {
        error: updErr,
      } =
        await supabaseAdmin
          .from("admin_accounts")
          .update({
            status: "approved",
            account_status: "active",
            approved_at: now,
            approved_by: approverId,
            supabase_user_id: authUserId,
            password_encrypted: null,
            failed_attempts: 0,
            failed_secret_attempts: 0,
            updated_at: now,
          })
          .eq(
            "id",
            existingAdmin.id
          );

      if (updErr) {
        console.error(
          "[admin/approve] Update admin account failed:",
          {
            error: updErr.message,
            code: updErr.code,
          }
        );

        await updateRequestFailed(
          request.id,
          approverId
        );

        return redirect("/admin/login");
      }

      adminAccountId =
        existingAdmin.id;
    } else {
      /*
       * ========================================================
       * CREATE NEW ADMIN ACCOUNT
       * ========================================================
       */
      console.log(
        "[admin/approve] Creating new admin account:",
        request.email
      );

      const {
        data: inserted,
        error: insErr,
      } =
        await supabaseAdmin
          .from("admin_accounts")
          .insert({
            id: randomUUID(),
            admin_id: request.id,
            supabase_user_id: authUserId,
            full_name: request.full_name,
            email: request.email,
            password_encrypted: null,
            role:
              request.role_requested,
            admin_code: adminCode,

            secret_code_hash: null,
            secret_code_encrypted: null,
            secret_code_expiry: null,
            secret_code_generated: false,
            secret_code_sent: false,
            secret_code_generated_at: null,
            secret_code_verified_at: null,
            secret_verified: false,

            failed_attempts: 0,
            failed_secret_attempts: 0,
            first_login_completed: false,
            login_count: 0,

            account_status: "active",
            status: "approved",

            approved_at: now,
            approved_by: approverId,

            approval_token: null,
            token_expiry: null,

            phone:
              request.phone ?? null,

            created_at: now,
            updated_at: now,
          })
          .select("*")
          .single();

      if (insErr) {
        console.error(
          "[admin/approve] Insert admin account failed:",
          {
            email: request.email,
            error: insErr.message,
            code: insErr.code,
          }
        );

        await updateRequestFailed(
          request.id,
          approverId
        );

        return redirect("/admin/login");
      }

      console.log(
        "[admin/approve] New admin account created:",
        {
          adminId: inserted.id,
        }
      );

      adminAccountId =
        inserted.id;

      adminAccountCreated = true;
    }

    /*
     * ==========================================================
     * INVALIDATE APPROVAL TOKEN
     * ==========================================================
     */
    const {
      error: tokenErr,
    } =
      await invalidateRequestToken(
        request.id
      );

    if (tokenErr) {
      console.error(
        "[admin/approve] Token invalidation failed:",
        tokenErr
      );
    }

    /*
     * ==========================================================
     * MARK REQUEST APPROVED
     * ==========================================================
     */
    const {
      error: reqErr,
    } =
      await updateRequestApproved(
        request.id,
        approverId
      );

    if (reqErr) {
      console.error(
        "[admin/approve] updateRequestApproved failed:",
        reqErr
      );
    }

    console.log(
      "[admin/approve] Request approved:",
      {
        requestId: request.id,
      }
    );

    /*
     * ==========================================================
     * GENERATE SECRET CODE
     *
     * IMPORTANT:
     * This code belongs to the registration/approval process.
     * It is NOT required by /api/admin/login.
     * ==========================================================
     */
    console.log(
      "[admin/approve] Generating secret code..."
    );

    const plainSecretCode =
      generateSecretCode();

    const secretCodeHash =
      await hashSecretCode(
        plainSecretCode
      );

    const secretCodeEncrypted =
      encryptPassword(
        plainSecretCode
      );

    const secretCodeExpiry =
      new Date(
        Date.now() +
          30 *
            24 *
            60 *
            60 *
            1000
      ).toISOString();

    /*
     * ==========================================================
     * GENERATE LOGIN SECRET HASH
     *
     * Kept for compatibility with the existing database.
     * It is NOT used by the normal admin password login.
     * ==========================================================
     */
    const plainLoginSecret =
      generateSecretCode();

    const loginSecretHash =
      await hashSecretCode(
        plainLoginSecret
      );

    const loginSecretExpiry =
      new Date(
        Date.now() +
          365 *
            24 *
            60 *
            60 *
            1000
      ).toISOString();

    /*
     * ==========================================================
     * STORE SECRET CODE DATA
     * ==========================================================
     */
    const {
      error: secretErr,
      data: updateData,
    } =
      await supabaseAdmin
        .from("admin_accounts")
        .update({
          secret_code_hash:
            secretCodeHash,

          secret_code_encrypted:
            secretCodeEncrypted,

          secret_code_expiry:
            secretCodeExpiry,

          secret_code_expires_at:
            secretCodeExpiry,

          secret_code_generated:
            true,

          secret_code_sent:
            true,

          secret_code_generated_at:
            now,

          secret_verified:
            false,

          login_secret_hash:
            loginSecretHash,

          login_secret_expires_at:
            loginSecretExpiry,

          login_secret_attempts:
            0,

          login_secret_locked_until:
            null,

          updated_at: now,
        })
        .eq(
          "id",
          adminAccountId
        )
        .select(
          "login_secret_hash, secret_code_hash"
        )
        .maybeSingle();

    if (secretErr) {
      console.error(
        "[admin/approve] Secret code update FAILED:",
        {
          error: secretErr.message,
          code: secretErr.code,
          details: secretErr.details,
          hint: secretErr.hint,
          adminAccountId,
        }
      );

      await updateRequestFailed(
        request.id,
        approverId
      );

      return redirect("/admin/login");
    }

    if (
      !updateData?.login_secret_hash ||
      !updateData?.secret_code_hash
    ) {
      console.error(
        "[admin/approve] CRITICAL: Secret hashes were not stored."
      );

      await updateRequestFailed(
        request.id,
        approverId
      );

      return redirect("/admin/login");
    }

    console.log(
      "[admin/approve] Secret hashes stored successfully:",
      {
        adminAccountId,
        hasLoginSecretHash:
          !!updateData.login_secret_hash,
        hasSecretCodeHash:
          !!updateData.secret_code_hash,
      }
    );

    /*
     * ==========================================================
     * SYNC public.admin
     * ==========================================================
     */
    console.log(
      "[admin/approve] Syncing public.admin:",
      request.email
    );

    const {
      error: publicAdminError,
    } =
      await approvePublicAdmin({
        supabase_user_id:
          authUserId,
        email:
          request.email,
        full_name:
          request.full_name,
        role:
          "admin" as const,
        approved_by:
          approverId,
      });

    if (publicAdminError) {
      console.error(
        "[admin/approve] public.admin sync failed:",
        publicAdminError
      );

      if (adminAccountCreated) {
        await supabaseAdmin
          .from("admin_accounts")
          .delete()
          .eq(
            "id",
            adminAccountId
          );

        await updateRequestFailed(
          request.id,
          approverId
        );

        return redirect("/admin/login");
      }
    }

    /*
     * ==========================================================
     * STORE SECRET CODE RECORD
     * ==========================================================
     */
    const {
      error: secretCodeInsertError,
    } =
      await supabaseAdmin
        .from("secret_codes")
        .insert({
          code:
            plainSecretCode,
          admin_id:
            adminAccountId,
          admin_email:
            request.email,
          expires_at:
            secretCodeExpiry,
          is_used:
            false,
        });

    if (secretCodeInsertError) {
      console.error(
        "[admin/approve] secret_codes insert failed:",
        secretCodeInsertError
      );

      await supabaseAdmin
        .from("admin_accounts")
        .update({
          status: "rejected",
          rejected_at: now,
          rejected_by: approverId,
          updated_at: now,
        })
        .eq(
          "id",
          adminAccountId
        );

      await updateRequestFailed(
        request.id,
        approverId
      );

      return redirect("/admin/login");
    }

    /*
     * ==========================================================
     * ADMIN ACTIVITY LOG
     * ==========================================================
     */
    const {
      error: adminActivityError,
    } =
      await supabaseAdmin
        .from("admin_activity_log")
        .insert({
          admin_id:
            adminAccountId,
          activity_type:
            "account_approved",
          activity_description:
            `Admin account approved for ${request.email}`,
          metadata: {
            request_id:
              request.id,
            supabase_user_id:
              authUserId,
            admin_code:
              adminCode,
            approved_by:
              approverId,
          },
          ip_address:
            req.headers
              .get("x-forwarded-for")
              ?.split(",")[0]
              .trim() ||
            null,
          user_agent:
            req.headers.get(
              "user-agent"
            ) || null,
        });

    if (adminActivityError) {
      console.error(
        "[admin/approve] admin_activity_log insert failed:",
        adminActivityError
      );
    }

    /*
     * ==========================================================
     * GENERIC ACTIVITY LOG
     * ==========================================================
     */
    const {
      error: activityError,
    } =
      await supabaseAdmin
        .from("activity_logs")
        .insert({
          action:
            "admin_approved",
          entity:
            "admin_accounts",
          entity_id:
            adminAccountId,
          admin_email:
            request.email,
          details: {
            request_id:
              request.id,
            supabase_user_id:
              authUserId,
            admin_code:
              adminCode,
          },
        });

    if (activityError) {
      console.error(
        "[admin/approve] activity_logs insert failed:",
        activityError
      );
    }

    /*
     * ==========================================================
     * ADMIN PROFILE
     * ==========================================================
     */
    const {
      error: adminProfileError,
    } =
      await supabaseAdmin
        .from("admin_profiles")
        .insert({
          admin_id:
            adminAccountId,
          username:
            request.email.split("@")[0],
          phone:
            request.phone || null,
          country:
            request.country || null,
          language:
            "en",
          timezone:
            "UTC",
          profile_completion:
            25,
          preferences: {},
          notification_settings: {},
          two_factor_enabled:
            false,
          secret_code_enabled:
            true,
          login_count:
            0,
          verified:
            false,
          email_verified:
            true,
          phone_verified:
            false,
          is_online:
            false,
        });

    if (adminProfileError) {
      console.error(
        "[admin/approve] admin_profiles insert failed:",
        adminProfileError
      );
    }

    /*
     * ==========================================================
     * PERFORMANCE STATS
     * ==========================================================
     */
    const {
      error: performanceStatsError,
    } =
      await supabaseAdmin
        .from(
          "admin_performance_stats"
        )
        .insert({
          admin_id:
            adminAccountId,
          total_approvals:
            0,
          total_rejections:
            0,
          songs_uploaded:
            0,
          videos_uploaded:
            0,
          albums_created:
            0,
          playlists_created:
            0,
          reports_solved:
            0,
          average_response_time:
            0,
          daily_activity: {},
          weekly_activity: {},
          monthly_activity: {},
          storage_used:
            0,
        });

    if (performanceStatsError) {
      console.error(
        "[admin/approve] admin_performance_stats insert failed:",
        performanceStatsError
      );
    }

    /*
     * ==========================================================
     * SECURITY LOG
     * ==========================================================
     */
    const {
      error: securityLogError,
    } =
      await supabaseAdmin
        .from(
          "admin_security_log"
        )
        .insert({
          admin_id:
            adminAccountId,
          event_type:
            "login_attempt",
          event_description:
            "Admin account created and approved",
          metadata: {
            approval_method:
              "email_token",
            approved_by:
              approverId,
          },
          ip_address:
            req.headers
              .get("x-forwarded-for")
              ?.split(",")[0]
              .trim() ||
            null,
          user_agent:
            req.headers.get(
              "user-agent"
            ) || null,
        });

    if (securityLogError) {
      console.error(
        "[admin/approve] admin_security_log insert failed:",
        securityLogError
      );
    }

    /*
     * ==========================================================
     * WELCOME NOTIFICATION
     * ==========================================================
     */
    const {
      error: notificationError,
    } =
      await supabaseAdmin
        .from(
          "admin_notifications"
        )
        .insert({
          admin_id:
            adminAccountId,
          notification_type:
            "admin_message",
          title:
            "Welcome to WorldX Admin",
          message:
            `Your admin account has been approved. Your admin code is ${adminCode}.`,
          metadata: {
            admin_code:
              adminCode,
            approval_date:
              now,
          },
          is_read:
            false,
          priority:
            "high",
        });

    if (notificationError) {
      console.error(
        "[admin/approve] admin_notifications insert failed:",
        notificationError
      );
    }

    /*
     * ==========================================================
     * SEND APPROVAL EMAIL
     * ==========================================================
     */
    console.log(
      "[admin/approve] Sending approval email:",
      request.email
    );

    const sent =
      await sendAdminRegistrationApprovedEmail(
        request.email,
        request.full_name,
        {
          adminId:
            adminAccountId,
          adminCode,
          approvalTime:
            new Date().toLocaleString(),
        }
      );

    /*
     * ==========================================================
     * SEND SECRET CODE EMAIL
     *
     * This is registration/approval only.
     * It is NOT used by admin login.
     * ==========================================================
     */
    console.log(
      "[admin/approve] Sending secret code email:",
      request.email
    );

    await sendSecretAdminCodeEmail(
      request.email,
      request.full_name,
      plainSecretCode
    ).catch((error) => {
      console.error(
        "[admin/approve] Secret code email failed:",
        error
      );
    });

    /*
     * ==========================================================
     * EMAIL HISTORY
     * ==========================================================
     */
    await supabaseAdmin
      .from("email_history")
      .insert({
        to_email:
          request.email,
        subject:
          "WorldX — Administrator Access Approved",
        body:
          "Administrator access approval notification",
        status:
          sent
            ? "sent"
            : "failed",
        error_message:
          sent
            ? null
            : "SMTP delivery failed",
      });

    console.log(
      "[admin/approve] Approval completed successfully:",
      {
        requestId:
          request.id,
        email:
          request.email,
        authUserId,
        adminAccountId,
      }
    );

    return redirect("/admin/login");
  } catch (error) {
    console.error(
      "[admin/approve] Unexpected error:",
      error,
      {
        requestId:
          request.id,
        email:
          request.email,
      }
    );

    await updateRequestFailed(
      request.id,
      approverId
    ).catch((updateError) => {
      console.error(
        "[admin/approve] updateRequestFailed failed:",
        updateError
      );
    });

    return redirect("/admin/login");
  }
}