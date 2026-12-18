"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getServerAdmin } from "@/lib/server-admin";
import { logAdminActivity } from "@/lib/admin-activity";
import {
  generateArtistSlug,
  normalizeArtistName,
} from "@/lib/artists/normalization";
import {
  areArtistImagesDistinct,
  isLikelyFanOrUnofficialUrl,
  normalizeAndValidatePlatformUrl,
} from "@/lib/artists/enrichment-validators";
import {
  detectArtistMissingFieldCandidates,
  type ArtistDetectionOutcome,
} from "@/lib/artists/enrichment";
import {
  type ArtistAutoDetectionOverview,
  getAutoDetectionOverviewData,
  reviewDetectionResultsWorkflow,
} from "@/lib/artists/auto-detection-service";

export async function getArtistAutoDetectionOverview(): Promise<{
  success: boolean;
  data?: ArtistAutoDetectionOverview;
  error?: string;
}> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized admin access" };
  }

  try {
    const data = await getAutoDetectionOverviewData();
    return { success: true, data };
  } catch (err) {
    console.error("[artist-auto-detection] Failed to load overview:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load overview",
    };
  }
}

export async function reviewAutoDetectedArtist(input: {
  artistId: string;
  decision: "approve_verify" | "approve_unverified" | "reject" | "dismiss_duplicate";
  reason?: string;
  reviewNotes?: string;
}): Promise<{ success: boolean; error?: string }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized admin access" };
  }

  try {
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from("artists")
      .select("id, name, slug, verification_status, is_verified")
      .eq("id", input.artistId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { success: false, error: "Artist not found" };
    }

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { updated_at: now };
    let logAction = "approved";

    if (input.decision === "approve_verify") {
      patch.verification_status = "verified";
      patch.is_verified = true;
      patch.verified_at = now;
      patch.verified_by = admin.supabase_user_id || null;
      patch.rejection_reason = null;
      patch.duplicate_warning = null;
      if (input.reviewNotes !== undefined) patch.review_notes = input.reviewNotes;
      logAction = "approved";
    } else if (input.decision === "approve_unverified") {
      patch.verification_status = "unverified";
      patch.is_verified = false;
      patch.rejection_reason = null;
      patch.duplicate_warning = null;
      if (input.reviewNotes !== undefined) patch.review_notes = input.reviewNotes;
      logAction = "approved";
    } else if (input.decision === "reject") {
      patch.verification_status = "rejected";
      patch.is_verified = false;
      patch.verified_at = null;
      patch.verified_by = null;
      patch.rejection_reason = input.reason?.trim() || "Rejected during admin review";
      if (input.reviewNotes !== undefined) patch.review_notes = input.reviewNotes;
      logAction = "rejected";
    } else if (input.decision === "dismiss_duplicate") {
      patch.duplicate_warning = null;
      if (input.reviewNotes !== undefined) patch.review_notes = input.reviewNotes;
      logAction = "duplicate_dismissed";
    }

    const { error: updateErr } = await supabaseAdmin
      .from("artists")
      .update(patch)
      .eq("id", input.artistId);

    if (updateErr) throw updateErr;

    await Promise.allSettled([
      supabaseAdmin.from("artist_detection_logs").insert({
        artist_id: existing.id,
        raw_name: existing.name,
        normalized_name: normalizeArtistName(existing.name),
        role: "primary",
        action: logAction,
        source: "admin_review",
        details: {
          decision: input.decision,
          reason: input.reason || null,
          review_notes: input.reviewNotes || null,
        },
        created_by: admin.supabase_user_id || null,
      }),
      logAdminActivity({
        adminId: admin.id,
        action: `artist_review_${input.decision}`,
        description: `Reviewed artist "${existing.name}": ${input.decision}`,
        metadata: { artist_id: existing.id, decision: input.decision, reason: input.reason },
      }),
    ]);

    revalidatePath("/admin/artists");
    revalidatePath("/admin/artists/auto-detection");
    if (existing.slug) revalidatePath(`/artists/${existing.slug}`);
    revalidatePath("/");

    return { success: true };
  } catch (err) {
    console.error("[artist-auto-detection] Review failed:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Review failed",
    };
  }
}

export async function updateAutoDetectedArtistProfile(
  artistId: string,
  payload: {
    name: string;
    display_name?: string | null;
    bio?: string | null;
    country?: string | null;
    genres?: string[];
    aliases?: string[];
    photo_url?: string | null;
    banner_url?: string | null;
    cover_image_url?: string | null;
    instagram_url?: string | null;
    facebook_url?: string | null;
    twitter_url?: string | null;
    youtube_url?: string | null;
    threads_url?: string | null;
    website_url?: string | null;
    review_notes?: string | null;
  },
): Promise<{ success: boolean; error?: string }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized admin access" };
  }

  try {
    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      return { success: false, error: "Artist name is required" };
    }

    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from("artists")
      .select(
        "id, name, slug, photo_url, banner_url, cover_image_url, bio, country, genres, instagram_url, facebook_url, twitter_url, youtube_url, threads_url, website_url, social_links, metadata",
      )
      .eq("id", artistId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return { success: false, error: "Artist not found" };
    }

    const photoUrl = payload.photo_url?.trim() || null;
    const bannerUrl = payload.banner_url?.trim() || null;
    const coverUrl = payload.cover_image_url?.trim() || null;

    const imagesChanged =
      photoUrl !== (existing.photo_url?.trim() || null) ||
      bannerUrl !== (existing.banner_url?.trim() || null) ||
      coverUrl !== (existing.cover_image_url?.trim() || null);

    if (
      imagesChanged &&
      !areArtistImagesDistinct({ photo_url: photoUrl, banner_url: bannerUrl, cover_image_url: coverUrl })
    ) {
      return {
        success: false,
        error: "Profile photo, banner image, and cover image must be distinct assets",
      };
    }

    // Check cross-artist image reuse only for newly set/changed image fields
    for (const [col, val, existingVal, label] of [
      ["photo_url", photoUrl, existing.photo_url?.trim() || null, "Profile photo"],
      ["banner_url", bannerUrl, existing.banner_url?.trim() || null, "Banner image"],
      ["cover_image_url", coverUrl, existing.cover_image_url?.trim() || null, "Cover image"],
    ] as const) {
      if (!val || val === existingVal) continue;
      const { data: other } = await supabaseAdmin
        .from("artists")
        .select("id, name")
        .eq(col, val)
        .neq("id", artistId)
        .is("deleted_at", null)
        .limit(1);
      if (other && other.length > 0) {
        return {
          success: false,
          error: `${label} is already used by another artist (${other[0].name})`,
        };
      }
    }

    const socialChecks: Array<{
      key: "instagram_url" | "facebook_url" | "twitter_url" | "youtube_url" | "threads_url" | "website_url";
      label: string;
      raw: string | null | undefined;
    }> = [
      { key: "instagram_url", label: "Instagram", raw: payload.instagram_url },
      { key: "facebook_url", label: "Facebook", raw: payload.facebook_url },
      { key: "twitter_url", label: "X / Twitter", raw: payload.twitter_url },
      { key: "youtube_url", label: "YouTube", raw: payload.youtube_url },
      { key: "threads_url", label: "Threads", raw: payload.threads_url },
      { key: "website_url", label: "Website", raw: payload.website_url },
    ];

    const normalizedSocials: Record<string, string | null> = {};
    for (const item of socialChecks) {
      const raw = item.raw?.trim() || null;
      if (!raw) {
        normalizedSocials[item.key] = null;
        continue;
      }
      if (isLikelyFanOrUnofficialUrl(raw)) {
        return {
          success: false,
          error: `${item.label} URL looks like a fan page or unofficial account and cannot be saved as official`,
        };
      }
      const validated = normalizeAndValidatePlatformUrl(item.key, raw);
      if (!validated) {
        return {
          success: false,
          error: `Invalid ${item.label} URL format`,
        };
      }
      normalizedSocials[item.key] = validated;
    }

    let finalSlug = existing.slug;
    if (trimmedName !== existing.name || !finalSlug) {
      const baseSlug = generateArtistSlug(trimmedName);
      let candidate = baseSlug;
      let counter = 1;
      while (true) {
        const { data: slugCollision } = await supabaseAdmin
          .from("artists")
          .select("id")
          .eq("slug", candidate)
          .neq("id", artistId)
          .maybeSingle();
        if (!slugCollision) {
          finalSlug = candidate;
          break;
        }
        counter += 1;
        candidate = `${baseSlug}-${counter}`;
      }
    }

    const cleanGenres = Array.from(
      new Set((payload.genres || []).map((g) => g.trim()).filter(Boolean)),
    );
    const cleanAliases = Array.from(
      new Set((payload.aliases || []).map((a) => a.trim()).filter(Boolean)),
    );

    const now = new Date().toISOString();
    const existingMeta =
      existing.metadata && typeof existing.metadata === "object"
        ? { ...(existing.metadata as Record<string, unknown>) }
        : {};
    const existingSocialVerif =
      existingMeta.social_verification && typeof existingMeta.social_verification === "object"
        ? { ...(existingMeta.social_verification as Record<string, unknown>) }
        : {};
    const existingSocialLinks =
      existing.social_links && typeof existing.social_links === "object"
        ? { ...(existing.social_links as Record<string, unknown>) }
        : {};

    const platformMap: Array<{
      col: "instagram_url" | "facebook_url" | "twitter_url" | "youtube_url" | "threads_url" | "website_url";
      metaKey: string;
      jsonKeys: string[];
    }> = [
      { col: "instagram_url", metaKey: "instagram", jsonKeys: ["instagram"] },
      { col: "facebook_url", metaKey: "facebook", jsonKeys: ["facebook"] },
      { col: "twitter_url", metaKey: "twitter", jsonKeys: ["twitter", "x"] },
      { col: "youtube_url", metaKey: "youtube", jsonKeys: ["youtube"] },
      { col: "threads_url", metaKey: "threads", jsonKeys: ["threads"] },
      { col: "website_url", metaKey: "website", jsonKeys: ["website"] },
    ];

    const auditLogRows: Array<{
      artist_id: string;
      platform: string;
      previous_value: string | null;
      new_value: string | null;
      verification_status: string;
      source: string;
      checked_at: string;
      details: Record<string, unknown>;
    }> = [];

    for (const pm of platformMap) {
      const prevVal = (existing[pm.col] as string | null) ?? null;
      const nextVal = normalizedSocials[pm.col] ?? null;
      const prevNorm = prevVal ? normalizeAndValidatePlatformUrl(pm.col, prevVal) || prevVal : null;
      if (nextVal) {
        for (const jk of pm.jsonKeys) existingSocialLinks[jk] = nextVal;
        if (prevNorm !== nextVal) {
          existingSocialVerif[pm.metaKey] = {
            url: nextVal,
            status: "unverified",
            source: "manual_admin_edit",
            checked_at: now,
          };
          auditLogRows.push({
            artist_id: artistId,
            platform: pm.metaKey,
            previous_value: prevVal,
            new_value: nextVal,
            verification_status: "unverified",
            source: "admin_manual_edit",
            checked_at: now,
            details: { admin_id: admin.id },
          });
        }
      } else {
        for (const jk of pm.jsonKeys) delete existingSocialLinks[jk];
        delete existingSocialVerif[pm.metaKey];
        if (prevVal) {
          auditLogRows.push({
            artist_id: artistId,
            platform: pm.metaKey,
            previous_value: prevVal,
            new_value: null,
            verification_status: "rejected",
            source: "admin_manual_edit",
            checked_at: now,
            details: { admin_id: admin.id },
          });
        }
      }
    }

    existingMeta.social_verification = existingSocialVerif;

    const { error: updateErr } = await supabaseAdmin
      .from("artists")
      .update({
        name: trimmedName,
        display_name: payload.display_name?.trim() || trimmedName,
        normalized_name: normalizeArtistName(trimmedName),
        slug: finalSlug,
        bio: payload.bio?.trim() || null,
        country: payload.country?.trim() || null,
        genres: cleanGenres,
        aliases: cleanAliases,
        photo_url: photoUrl,
        banner_url: bannerUrl,
        cover_image_url: coverUrl,
        instagram_url: normalizedSocials.instagram_url,
        facebook_url: normalizedSocials.facebook_url,
        twitter_url: normalizedSocials.twitter_url,
        youtube_url: normalizedSocials.youtube_url,
        threads_url: normalizedSocials.threads_url,
        website_url: normalizedSocials.website_url,
        social_links: existingSocialLinks,
        metadata: existingMeta,
        review_notes: payload.review_notes?.trim() || null,
        updated_at: now,
      })
      .eq("id", artistId);

    if (updateErr) throw updateErr;

    if (auditLogRows.length > 0) {
      await supabaseAdmin.from("artist_enrichment_audit_log").insert(auditLogRows);
    }

    await logAdminActivity({
      adminId: admin.id,
      action: "artist_profile_reviewed_edited",
      description: `Updated artist profile: ${trimmedName}`,
      metadata: { artist_id: artistId },
    });

    revalidatePath("/admin/artists");
    revalidatePath("/admin/artists/auto-detection");
    if (finalSlug) revalidatePath(`/artists/${finalSlug}`);

    return { success: true };
  } catch (err) {
    console.error("[artist-auto-detection] Update failed:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update artist",
    };
  }
}

export async function triggerSingleArtistDetection(
  artistId: string,
): Promise<{ success: boolean; outcome?: ArtistDetectionOutcome; error?: string }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized admin access" };
  }

  try {
    const outcome = await detectArtistMissingFieldCandidates(artistId, {
      adminId: admin.supabase_user_id || null,
    });

    revalidatePath("/admin/artists");
    revalidatePath("/admin/artists/auto-detection");

    return {
      success: outcome.status !== "failed",
      outcome,
      error: outcome.error,
    };
  } catch (err) {
    console.error("[artist-auto-detection] Single detection failed:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Detection failed",
    };
  }
}

export async function bulkReviewAutoDetectedArtists(input: {
  artistIds: string[];
  decision: "approve_verify" | "approve_unverified" | "reject" | "dismiss_duplicate";
  reason?: string;
}): Promise<{ success: boolean; processedCount: number; errors: string[] }> {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, processedCount: 0, errors: ["Unauthorized admin access"] };
  }

  const uniqueIds = Array.from(new Set(input.artistIds)).filter(Boolean);
  let processedCount = 0;
  const errors: string[] = [];

  for (const artistId of uniqueIds) {
    const res = await reviewAutoDetectedArtist({
      artistId,
      decision: input.decision,
      reason: input.reason,
    });
    if (res.success) {
      processedCount += 1;
    } else if (res.error) {
      errors.push(`${artistId}: ${res.error}`);
    }
  }

  return {
    success: errors.length === 0 || processedCount > 0,
    processedCount,
    errors,
  };
}

export async function reviewStagedDetectionResults(input: {
  action: "approve" | "reject" | "approve_artist_all";
  resultIds?: string[];
  artistId?: string;
  reason?: string;
}) {
  const admin = await getServerAdmin();
  if (!admin) {
    return { success: false, error: "Unauthorized admin access" };
  }

  try {
    return await reviewDetectionResultsWorkflow({
      ...input,
      adminId: admin.supabase_user_id || null,
    });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Review failed",
    };
  }
}
