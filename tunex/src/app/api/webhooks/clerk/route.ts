// cspell:ignore Svix svix Supabase Clerk

import "server-only";

import { Webhook } from "svix";
import { headers } from "next/headers";
import { clerkClient } from "@clerk/nextjs/server";
import type { WebhookEvent } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ClerkUserEventData {
  id: string;

  email_addresses?: Array<{
    id?: string;
    email_address: string;
  }>;

  first_name?: string | null;
  last_name?: string | null;
  image_url?: string | null;
}

interface ClerkDeletedEventData {
  id: string;
  deleted?: boolean;
}

interface ClerkSessionEventData {
  id?: string;
  user_id?: string;
}

/* -------------------------------------------------------------------------- */
/* Environment                                                                */
/* -------------------------------------------------------------------------- */

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

const DELETE_BEHAVIOR =
  process.env.CLERK_USER_DELETE_BEHAVIOR === "mark_inactive"
    ? "mark_inactive"
    : "delete";

if (!WEBHOOK_SECRET) {
  console.error("[Clerk Webhook] FATAL: CLERK_WEBHOOK_SECRET is missing.");
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function nowISO(): string {
  return new Date().toISOString();
}

function buildFullName(
  firstName?: string | null,
  lastName?: string | null
): string {
  const first = firstName?.trim() ?? "";
  const last = lastName?.trim() ?? "";

  const fullName = [first, last].filter(Boolean).join(" ");

  return fullName || "User";
}

function extractPrimaryEmail(
  emailAddresses?: ClerkUserEventData["email_addresses"]
): string | null {
  if (!Array.isArray(emailAddresses)) {
    return null;
  }

  for (const item of emailAddresses) {
    const email = item?.email_address?.trim();

    if (email) {
      return email;
    }
  }

  return null;
}

function successResponse(): NextResponse {
  return new NextResponse("Webhook processed successfully", {
    status: 200,
  });
}

function errorResponse(
  message: string,
  status = 500
): NextResponse {
  return new NextResponse(message, {
    status,
  });
}

/* -------------------------------------------------------------------------- */
/* Supabase profile helpers                                                   */
/* IMPORTANT: Only columns that actually exist in profiles are used.         */
/* -------------------------------------------------------------------------- */

async function findProfileByClerkId(clerkUserId: string) {
  return supabaseAdmin
    .from("profiles")
    .select(
      "id, full_name, email, role, avatar_url, is_verified, created_at, updated_at, clerk_user_id, status, is_online, last_seen, login_at"
    )
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();
}

async function findProfileByEmail(email: string) {
  return supabaseAdmin
    .from("profiles")
    .select(
      "id, full_name, email, role, avatar_url, is_verified, created_at, updated_at, clerk_user_id, status, is_online, last_seen, login_at"
    )
    .eq("email", email)
    .maybeSingle();
}

/* -------------------------------------------------------------------------- */
/* Public.admin sync helpers                                                  */
/* -------------------------------------------------------------------------- */

async function syncPublicAdmin(clerkUserId: string, email: string, fullName: string) {
  const normalizedEmail = email.toLowerCase();
  const { data: existingAdmin } = await supabaseAdmin
    .from("admin")
    .select("id, supabase_user_id, clerk_id, email, full_name, role, approval_status")
    .eq("clerk_id", clerkUserId)
    .maybeSingle();

  if (existingAdmin) {
    const { error } = await supabaseAdmin
      .from("admin")
      .update({
        email: normalizedEmail,
        full_name: fullName,
        updated_at: nowISO(),
      })
      .eq("id", existingAdmin.id);

    if (error) {
      console.error("[Clerk Webhook] public.admin update failed:", error);
    }
    return;
  }

  const { error } = await supabaseAdmin
    .from("admin")
    .insert({
      clerk_id: clerkUserId,
      clerk_user_id: clerkUserId,
      email: normalizedEmail,
      full_name: fullName,
      role: "user",
      approval_status: "none",
      is_online: false,
      last_seen: null,
      created_at: nowISO(),
      updated_at: nowISO(),
    });

  if (error) {
    console.error("[Clerk Webhook] public.admin insert failed:", error);
  }
}

/* -------------------------------------------------------------------------- */
/* user.created                                                               */
/* -------------------------------------------------------------------------- */

async function handleUserCreated(
  evt: WebhookEvent
): Promise<NextResponse> {
  const data = evt.data as ClerkUserEventData;

  const {
    id,
    email_addresses,
    first_name,
    last_name,
    image_url,
  } = data;

  if (!id) {
    console.error("[Clerk Webhook] user.created: Missing user ID.");
    return errorResponse("Missing Clerk user ID", 400);
  }

  const email = extractPrimaryEmail(email_addresses);

  if (!email) {
    console.error(
      `[Clerk Webhook] user.created: Missing email for ${id}`
    );

    return errorResponse("Missing email address", 400);
  }

  const fullName = buildFullName(first_name, last_name);
  const avatarUrl = image_url?.trim() || "";
  const timestamp = nowISO();

  console.log(
    `[Clerk Webhook] user.created → ${id} (${email})`
  );

  /* ---------------------------------------------------------------------- */
  /* 1. Existing profile by Clerk ID                                       */
  /* ---------------------------------------------------------------------- */

  const {
    data: existingByClerkId,
    error: clerkLookupError,
  } = await findProfileByClerkId(id);

  if (clerkLookupError) {
    console.error(
      "[Clerk Webhook] user.created: Clerk ID lookup failed",
      clerkLookupError
    );

    return errorResponse(
      `Supabase error: ${clerkLookupError.message}`
    );
  }

  if (existingByClerkId) {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        email,
        full_name: fullName,
        avatar_url: avatarUrl,
        updated_at: timestamp,
      })
      .eq("clerk_user_id", id);

    if (error) {
      console.error(
        "[Clerk Webhook] user.created: Existing profile update failed",
        error
      );

      return errorResponse(
        `Supabase error: ${error.message}`
      );
    }

    console.log(
      `[Clerk Webhook] user.created: Existing profile updated ✓ ${id}`
    );

    // Create user_presence record if it doesn't exist
    const { error: presenceInsertError } = await supabaseAdmin
      .from("user_presence")
      .insert({
        clerk_user_id: id,
        is_online: false,
        last_seen_at: timestamp,
        logged_in_at: null,
        logged_out_at: null,
        created_at: timestamp,
        updated_at: timestamp,
      });

    if (presenceInsertError && presenceInsertError.code !== "23505") {
      console.error(
        "[Clerk Webhook] user.created: User presence insert failed",
        presenceInsertError
      );
    }

    await syncPublicAdmin(id, email, fullName);

    // Check if this user is an approved admin and sync to admin_accounts
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, email, status")
      .eq("email", email)
      .maybeSingle();

    if (adminAccount && adminAccount.status === "approved") {
      console.log(`[Clerk Webhook] Syncing approved admin to admin_accounts: ${email}`);
      const { error: updateError } = await supabaseAdmin
        .from("admin_accounts")
        .update({
          supabase_user_id: id,
          full_name: fullName,
          updated_at: timestamp,
        })
        .eq("id", adminAccount.id);

      if (updateError) {
        console.error("[Clerk Webhook] Failed to sync admin_accounts:", updateError);
      }
    }

    return successResponse();
  }

  /* ---------------------------------------------------------------------- */
  /* 2. Existing profile by email                                          */
  /* ---------------------------------------------------------------------- */

  const {
    data: existingByEmail,
    error: emailLookupError,
  } = await findProfileByEmail(email);

  if (emailLookupError) {
    console.error(
      "[Clerk Webhook] user.created: Email lookup failed",
      emailLookupError
    );

    return errorResponse(
      `Supabase error: ${emailLookupError.message}`
    );
  }

  if (existingByEmail) {
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        clerk_user_id: id,
        full_name: fullName,
        avatar_url: avatarUrl,
        updated_at: timestamp,
      })
      .eq("id", existingByEmail.id);

    if (error) {
      console.error(
        "[Clerk Webhook] user.created: Email reconciliation failed",
        error
      );

      return errorResponse(
        `Supabase error: ${error.message}`
      );
    }

    console.log(
      `[Clerk Webhook] user.created: Email profile reconciled ✓ ${id}`
    );

    // Create user_presence record for the newly linked Clerk user
    const { error: presenceInsertError } = await supabaseAdmin
      .from("user_presence")
      .insert({
        clerk_user_id: id,
        is_online: false,
        last_seen_at: timestamp,
        logged_in_at: null,
        logged_out_at: null,
        created_at: timestamp,
        updated_at: timestamp,
      });

    if (presenceInsertError && presenceInsertError.code !== "23505") {
      console.error(
        "[Clerk Webhook] user.created: User presence insert failed",
        presenceInsertError
      );
    }

    await syncPublicAdmin(id, email, fullName);

    // Check if this user is an approved admin and sync to admin_accounts
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, email, status")
      .eq("email", email)
      .maybeSingle();

    if (adminAccount && adminAccount.status === "approved") {
      console.log(`[Clerk Webhook] Syncing approved admin to admin_accounts: ${email}`);
      const { error: updateError } = await supabaseAdmin
        .from("admin_accounts")
        .update({
          supabase_user_id: id,
          full_name: fullName,
          updated_at: timestamp,
        })
        .eq("id", adminAccount.id);

      if (updateError) {
        console.error("[Clerk Webhook] Failed to sync admin_accounts:", updateError);
      }
    }

    return successResponse();
  }

  /* ---------------------------------------------------------------------- */
  /* 3. Create completely new profile                                      */
  /* ---------------------------------------------------------------------- */

  const { error: insertError } = await supabaseAdmin
    .from("profiles")
    .insert({
      clerk_user_id: id,
      full_name: fullName,
      email,
      role: "user",
      avatar_url: avatarUrl,
      is_verified: false,
      status: "active",
      is_online: false,
      last_seen: null,
      login_at: null,
      created_at: timestamp,
      updated_at: timestamp,
    });

  // Also create user_presence record
  const { error: presenceInsertError } = await supabaseAdmin
    .from("user_presence")
    .insert({
      clerk_user_id: id,
      is_online: false,
      last_seen_at: timestamp,
      logged_in_at: null,
      logged_out_at: null,
      created_at: timestamp,
      updated_at: timestamp,
    });

  if (presenceInsertError && presenceInsertError.code !== "23505") {
    console.error(
      "[Clerk Webhook] user.created: User presence insert failed",
      presenceInsertError
    );
  }

  if (insertError) {
    console.error(
      `[Clerk Webhook] user.created: Insert failed for ${id}`,
      {
        code: insertError.code,
        message: insertError.message,
        details: insertError.details,
        hint: insertError.hint,
      }
    );

    /*
     * Duplicate webhook delivery is safe.
     */
    if (insertError.code === "23505") {
      console.warn(
        `[Clerk Webhook] user.created: Profile already exists for ${id}`
      );

      await syncPublicAdmin(id, email, fullName);

      return successResponse();
    }

    return errorResponse(
      `Supabase error: ${insertError.message}`
    );
  }

  console.log(
    `[Clerk Webhook] user.created: Profile created ✓ ${id}`
  );

  await syncPublicAdmin(id, email, fullName);

  // Check if this user is an approved admin and sync to admin_accounts
  const { data: adminAccount } = await supabaseAdmin
    .from("admin_accounts")
    .select("id, email, status")
    .eq("email", email)
    .maybeSingle();

  if (adminAccount && adminAccount.status === "approved") {
    console.log(`[Clerk Webhook] Syncing approved admin to admin_accounts: ${email}`);
    const { error: updateError } = await supabaseAdmin
      .from("admin_accounts")
      .update({
        supabase_user_id: id,
        full_name: fullName,
        updated_at: timestamp,
      })
      .eq("id", adminAccount.id);

    if (updateError) {
      console.error("[Clerk Webhook] Failed to sync admin_accounts:", updateError);
    }
  }

  return successResponse();
}

/* -------------------------------------------------------------------------- */
/* user.updated                                                               */
/* -------------------------------------------------------------------------- */

async function handleUserUpdated(
  evt: WebhookEvent
): Promise<NextResponse> {
  const data = evt.data as ClerkUserEventData;

  const {
    id,
    email_addresses,
    first_name,
    last_name,
    image_url,
  } = data;

  if (!id) {
    console.error("[Clerk Webhook] user.updated: Missing user ID.");
    return errorResponse("Missing Clerk user ID", 400);
  }

  const email = extractPrimaryEmail(email_addresses);
  const fullName = buildFullName(first_name, last_name);
  const timestamp = nowISO();

  console.log(
    `[Clerk Webhook] user.updated → ${id}`
  );

  const updateData: Record<string, unknown> = {
    updated_at: timestamp,
  };

  if (email) {
    updateData.email = email;
  }

  if (fullName) {
    updateData.full_name = fullName;
  }

  if (image_url !== undefined) {
    updateData.avatar_url = image_url?.trim() || "";
  }

  const {
    data: updatedRows,
    error,
  } = await supabaseAdmin
    .from("profiles")
    .update(updateData)
    .eq("clerk_user_id", id)
    .select("id");

  if (error) {
    console.error(
      `[Clerk Webhook] user.updated: Update failed for ${id}`,
      error
    );

    return errorResponse(
      `Supabase error: ${error.message}`
    );
  }

  await syncPublicAdmin(id, email || "", fullName);

  // Sync admin_accounts if this is an approved admin
  if (email) {
    const { data: adminAccount } = await supabaseAdmin
      .from("admin_accounts")
      .select("id, email, status")
      .eq("email", email)
      .maybeSingle();

    if (adminAccount && adminAccount.status === "approved") {
      console.log(`[Clerk Webhook] Syncing updated admin to admin_accounts: ${email}`);
      const updateData: Record<string, unknown> = {
        updated_at: timestamp,
      };

      if (fullName) {
        updateData.full_name = fullName;
      }

      const { error: updateError } = await supabaseAdmin
        .from("admin_accounts")
        .update(updateData)
        .eq("id", adminAccount.id);

      if (updateError) {
        console.error("[Clerk Webhook] Failed to sync admin_accounts:", updateError);
      }
    }
  }

  /*
   * If user.updated arrives before user.created,
   * create the real profile using Clerk data.
   */
  if (!updatedRows || updatedRows.length === 0) {
    console.warn(
      `[Clerk Webhook] user.updated: Profile missing — syncing as new user`
    );

    return handleUserCreated(evt);
  }

  console.log(
    `[Clerk Webhook] user.updated: Profile updated ✓ ${id}`
  );

  return successResponse();
}

/* -------------------------------------------------------------------------- */
/* user.deleted                                                               */
/* -------------------------------------------------------------------------- */

async function handleUserDeleted(
  evt: WebhookEvent
): Promise<NextResponse> {
  const data = evt.data as ClerkDeletedEventData;
  const { id } = data;

  if (!id) {
    console.error("[Clerk Webhook] user.deleted: Missing user ID.");
    return errorResponse("Missing Clerk user ID", 400);
  }

  console.log(
    `[Clerk Webhook] user.deleted → ${id} (${DELETE_BEHAVIOR})`
  );

  /* ---------------------------------------------------------------------- */
  /* Soft delete                                                            */
  /* ---------------------------------------------------------------------- */

  if (DELETE_BEHAVIOR === "mark_inactive") {
    const timestamp = nowISO();

    const { error: profilesError } = await supabaseAdmin
      .from("profiles")
      .update({
        status: "inactive",
        is_online: false,
        last_seen: timestamp,
        updated_at: timestamp,
      })
      .eq("clerk_user_id", id);

    if (profilesError) {
      console.error(
        "[Clerk Webhook] user.deleted: Soft delete failed",
        profilesError
      );
    }

    // Also mark user presence as offline
    const { error: presenceError } = await supabaseAdmin
      .from("user_presence")
      .update({
        is_online: false,
        logged_out_at: timestamp,
        updated_at: timestamp,
      })
      .eq("clerk_user_id", id);

    if (presenceError) {
      console.error(
        "[Clerk Webhook] user.deleted: User presence update failed",
        presenceError
      );
    }

    if (profilesError && presenceError) {
      return errorResponse(
        `Supabase error: ${profilesError.message}`
      );
    }

    console.log(
      `[Clerk Webhook] user.deleted: Marked inactive ✓ ${id}`
    );

    return successResponse();
  }

  /* ---------------------------------------------------------------------- */
  /* Hard delete                                                            */
  /* ---------------------------------------------------------------------- */

  const { error: profilesError } = await supabaseAdmin
    .from("profiles")
    .delete()
    .eq("clerk_user_id", id);

  if (profilesError) {
    console.error(
      "[Clerk Webhook] user.deleted: Delete failed",
      profilesError
    );
  }

  // Also delete user presence record
  const { error: presenceError } = await supabaseAdmin
    .from("user_presence")
    .delete()
    .eq("clerk_user_id", id);

  if (presenceError) {
    console.error(
      "[Clerk Webhook] user.deleted: User presence delete failed",
      presenceError
    );
  }

  if (profilesError && presenceError) {
    return errorResponse(
      `Supabase error: ${profilesError.message}`
    );
  }

  console.log(
    `[Clerk Webhook] user.deleted: Profile deleted ✓ ${id}`
  );

  return successResponse();
}

/* -------------------------------------------------------------------------- */
/* session.created                                                            */
/* -------------------------------------------------------------------------- */

async function handleSessionCreated(
  evt: WebhookEvent
): Promise<NextResponse> {
  const data = evt.data as ClerkSessionEventData;
  const { user_id } = data;

  if (!user_id) {
    console.warn(
      "[Clerk Webhook] session.created: Missing user_id"
    );

    return successResponse();
  }

  const timestamp = nowISO();

  console.log(
    `[PRESENCE] Session created (login) → ${user_id}`
  );

  /* ---------------------------------------------------------------------- */
  /* First try existing profile                                             */
  /* ---------------------------------------------------------------------- */

  const {
    data: profile,
    error: lookupError,
  } = await findProfileByClerkId(user_id);

  if (lookupError) {
    console.error(
      "[Clerk Webhook] session.created: Profile lookup failed",
      lookupError
    );

    return successResponse();
  }

  if (profile) {
    const { error: profilesError } = await supabaseAdmin
      .from("profiles")
      .update({
        is_online: true,
        status: "active",
        login_at: timestamp,
        last_seen: timestamp,
        updated_at: timestamp,
      })
      .eq("clerk_user_id", user_id);

    if (profilesError) {
      console.error(
        "[Clerk Webhook] session.created: Profiles presence update failed",
        profilesError
      );
    }

    // Update user_presence table (new presence tracking)
    const { error: presenceError } = await supabaseAdmin
      .from("user_presence")
      .upsert(
        {
          clerk_user_id: user_id,
          is_online: true,
          logged_in_at: timestamp,
          last_seen_at: timestamp,
          logged_out_at: null,
          updated_at: timestamp,
        },
        {
          onConflict: "clerk_user_id",
          ignoreDuplicates: false,
        }
      );

    if (presenceError) {
      console.error(
        "[Clerk Webhook] session.created: User presence update failed",
        presenceError
      );
    }

    // Insert lightweight login event
    try {
      await supabaseAdmin.from("login_events").insert({
        user_id: user_id,
        role: "user",
        country: null,
        country_code: null,
        region: null,
        city: null,
        latitude: null,
        longitude: null,
        timezone: null,
        created_at: timestamp,
      });
    } catch (loginEventError) {
      console.error(
        "[Clerk Webhook] session.created: login_events insert failed",
        loginEventError
      );
    }

    // Insert detailed login activity record
    try {
      await supabaseAdmin.from("login_activity").insert({
        user_id: user_id,
        role: "user",
        full_name: profile?.full_name || null,
        email: profile?.email || null,
        profile_image: profile?.avatar_url || null,
        login_at: timestamp,
        last_seen: timestamp,
        is_online: true,
        login_method: "oauth",
      });
    } catch (loginActivityError) {
      console.error(
        "[Clerk Webhook] session.created: login_activity insert failed",
        loginActivityError
      );
    }

    if (profilesError && presenceError) {
      console.error(
        "[Clerk Webhook] session.created: Both presence updates failed"
      );
      return successResponse();
    }

    console.log(
      `[PRESENCE] User online via session.created ✓ ${user_id}`
    );

    return successResponse();
  }

  /* ---------------------------------------------------------------------- */
  /* Profile doesn't exist yet.                                             */
  /* Get the REAL Clerk user instead of creating fake "User".              */
  /* ---------------------------------------------------------------------- */

  console.warn(
    `[Clerk Webhook] session.created: Profile missing for ${user_id}; fetching Clerk user`
  );

  try {
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(user_id);

    const email =
      clerkUser.primaryEmailAddress?.emailAddress?.trim() ||
      clerkUser.emailAddresses?.[0]?.emailAddress?.trim() ||
      null;

    if (!email) {
      console.error(
        `[Clerk Webhook] session.created: Clerk user has no email ${user_id}`
      );

      return successResponse();
    }

    const fullName = buildFullName(
      clerkUser.firstName,
      clerkUser.lastName
    );

    const avatarUrl = clerkUser.imageUrl?.trim() || "";

    const { data: createdProfile, error: insertError } =
      await supabaseAdmin
        .from("profiles")
        .insert({
          clerk_user_id: user_id,
          full_name: fullName,
          email,
          role: "user",
          avatar_url: avatarUrl,
          is_verified: false,
          status: "active",
          is_online: true,
          last_seen: timestamp,
          login_at: timestamp,
          created_at: timestamp,
          updated_at: timestamp,
        })
        .select("id")
        .single();

    // Also create user_presence record
    const { error: presenceInsertError } = await supabaseAdmin
      .from("user_presence")
      .insert({
        clerk_user_id: user_id,
        is_online: true,
        logged_in_at: timestamp,
        last_seen_at: timestamp,
        logged_out_at: null,
        created_at: timestamp,
        updated_at: timestamp,
      });

    if (presenceInsertError && presenceInsertError.code !== "23505") {
      console.error(
        "[Clerk Webhook] session.created: User presence insert failed",
        presenceInsertError
      );
    }

    // Insert lightweight login event for new profile
    try {
      await supabaseAdmin.from("login_events").insert({
        user_id: user_id,
        role: "user",
        country: null,
        country_code: null,
        region: null,
        city: null,
        latitude: null,
        longitude: null,
        timezone: null,
        created_at: timestamp,
      });
    } catch (loginEventError) {
      console.error(
        "[Clerk Webhook] session.created: login_events insert failed (new profile)",
        loginEventError
      );
    }

    // Insert detailed login activity record for new profile
    try {
      await supabaseAdmin.from("login_activity").insert({
        user_id: user_id,
        role: "user",
        full_name: fullName,
        email: email,
        profile_image: avatarUrl || null,
        login_at: timestamp,
        last_seen: timestamp,
        is_online: true,
        login_method: "oauth",
      });
    } catch (loginActivityError) {
      console.error(
        "[Clerk Webhook] session.created: login_activity insert failed (new profile)",
        loginActivityError
      );
    }

    if (insertError) {
      if (insertError.code === "23505") {
        /*
         * user.created may have inserted it concurrently.
         * Update presence now.
         */
        const { error: profilesError } = await supabaseAdmin
          .from("profiles")
          .update({
            is_online: true,
            status: "active",
            login_at: timestamp,
            last_seen: timestamp,
            updated_at: timestamp,
          })
          .eq("clerk_user_id", user_id);

        if (profilesError) {
          console.error(
            "[Clerk Webhook] session.created: Concurrent profiles presence update failed",
            profilesError
          );
        }

        // Also update user_presence
        const { error: presenceError } = await supabaseAdmin
          .from("user_presence")
          .upsert(
            {
              clerk_user_id: user_id,
              is_online: true,
              logged_in_at: timestamp,
              last_seen_at: timestamp,
              logged_out_at: null,
              updated_at: timestamp,
            },
            {
              onConflict: "clerk_user_id",
              ignoreDuplicates: false,
            }
          );

        if (presenceError) {
          console.error(
            "[Clerk Webhook] session.created: Concurrent user presence update failed",
            presenceError
          );
        }

        return successResponse();
      }

      console.error(
        "[Clerk Webhook] session.created: Real profile creation failed",
        {
          code: insertError.code,
          message: insertError.message,
          details: insertError.details,
          hint: insertError.hint,
        }
      );

      return successResponse();
    }

    console.log(
      `[Clerk Webhook] session.created: Real profile created + online ✓ ${createdProfile.id}`
    );

    return successResponse();
  } catch (error) {
    console.error(
      `[Clerk Webhook] session.created: Failed to fetch Clerk user ${user_id}`,
      error
    );

    return successResponse();
  }
}

/* -------------------------------------------------------------------------- */
/* session.ended / session.removed / session.revoked                           */
/* -------------------------------------------------------------------------- */

async function handleSessionEnded(
  evt: WebhookEvent
): Promise<NextResponse> {
  const data = evt.data as ClerkSessionEventData;
  const { user_id } = data;

  if (!user_id) {
    console.warn(
      `[Clerk Webhook] ${evt.type}: Missing user_id`
    );

    return successResponse();
  }

  const timestamp = nowISO();

  console.log(
    `[PRESENCE] Session ended (logout) → ${user_id} offline`
  );

  // Update profiles table (legacy)
  const { error: profilesError } = await supabaseAdmin
    .from("profiles")
    .update({
      is_online: false,
      last_seen: timestamp,
      updated_at: timestamp,
    })
    .eq("clerk_user_id", user_id);

  if (profilesError) {
    console.error(
      `[Clerk Webhook] ${evt.type}: Profiles presence update failed`,
      profilesError
    );
  }

  // Update user_presence table (new presence tracking)
  const { error: presenceError } = await supabaseAdmin
    .from("user_presence")
    .update({
      is_online: false,
      logged_out_at: timestamp,
      updated_at: timestamp,
    })
    .eq("clerk_user_id", user_id);

  if (presenceError) {
    console.error(
      `[Clerk Webhook] ${evt.type}: User presence update failed`,
      presenceError
    );
  }

  // Mark active login_activity sessions as offline
  try {
    await supabaseAdmin
      .from("login_activity")
      .update({
        is_online: false,
        logout_at: timestamp,
        last_seen: timestamp,
        updated_at: timestamp,
        session_duration: Math.floor((new Date(timestamp).getTime() - new Date(timestamp).getTime()) / 1000),
      })
      .eq("user_id", user_id)
      .eq("is_online", true);
  } catch (loginActivityError) {
    console.error(
      `"[Clerk Webhook] ${evt.type}: login_activity update failed"`,
      loginActivityError
    );
  }

  if (profilesError && presenceError) {
    console.error(
      `[Clerk Webhook] ${evt.type}: Both presence updates failed`
    );
    return successResponse();
  }

  console.log(
    `[PRESENCE] User offline via session.ended ✓ ${user_id}`
  );

  return successResponse();
}

/* -------------------------------------------------------------------------- */
/* POST                                                                       */
/* -------------------------------------------------------------------------- */

export async function POST(
  req: Request
): Promise<NextResponse> {
  if (!WEBHOOK_SECRET) {
    console.error(
      "[Clerk Webhook] CLERK_WEBHOOK_SECRET is missing."
    );

    return errorResponse(
      "Server configuration error: Missing CLERK_WEBHOOK_SECRET",
      500
    );
  }

  const headerStore = await headers();

  const svixId = headerStore.get("svix-id");
  const svixTimestamp = headerStore.get("svix-timestamp");
  const svixSignature = headerStore.get("svix-signature");

  if (
    !svixId ||
    !svixTimestamp ||
    !svixSignature
  ) {
    console.error(
      "[Clerk Webhook] Missing Svix headers."
    );

    return errorResponse(
      "Missing Svix signature headers",
      400
    );
  }

  let body: string;

  try {
    body = await req.text();
  } catch (error) {
    console.error(
      "[Clerk Webhook] Failed to read request body",
      error
    );

    return errorResponse(
      "Could not read request body",
      400
    );
  }

  console.log(
    `[Clerk Webhook] Received POST — ${svixId}, ${body.length} bytes`
  );

  let evt: WebhookEvent;

  try {
    const webhook = new Webhook(WEBHOOK_SECRET);

    evt = webhook.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : String(error);

    console.error(
      "[Clerk Webhook] Signature verification failed:",
      message
    );

    return errorResponse(
      "Svix signature verification failed",
      400
    );
  }

  console.log(
    `[Clerk Webhook] Verified ✓ ${evt.type}`
  );

  try {
    switch (evt.type) {
      case "user.created":
        return await handleUserCreated(evt);

      case "user.updated":
        return await handleUserUpdated(evt);

      case "user.deleted":
        return await handleUserDeleted(evt);

      case "session.created":
        return await handleSessionCreated(evt);

      case "session.ended":
      case "session.removed":
      case "session.revoked":
        return await handleSessionEnded(evt);

      default:
        console.log(
          `[Clerk Webhook] Ignored event: ${evt.type}`
        );

        return successResponse();
    }
  } catch (error) {
    console.error(
      `[Clerk Webhook] Unhandled error for ${evt.type}`,
      error
    );

    return errorResponse(
      "Internal Server Error",
      500
    );
  }
}