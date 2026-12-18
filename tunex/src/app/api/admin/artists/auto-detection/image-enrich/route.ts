import { NextRequest, NextResponse } from "next/server";
import { getServerAdmin } from "@/lib/server-admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createDetectionJob,
  getAutoDetectionOverviewData,
  reviewDetectionResultsWorkflow,
} from "@/lib/artists/auto-detection-service";
import {
  getCanonicalImageAssetKey,
  getRepairableImageFields,
  hasSameUnderlyingImageAsset,
  isFieldValueMissing,
  isValidImageCandidateUrl,
} from "@/lib/artists/enrichment-validators";
import {
  type ImageSlot,
  dHashHammingDistance,
  doesImageFitSlot,
  fetchAndProbeImage,
  isBlockedImageSourceUrl,
} from "@/lib/artists/image-audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type EnrichAction =
  | "scan_all"
  | "find_missing"
  | "preview_all"
  | "verify_images"
  | "apply_verified"
  | "retry_failed"
  | "generate_report";

export async function POST(req: NextRequest) {
  const admin = await getServerAdmin();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: EnrichAction;
      artistIds?: string[];
      missingField?: "photo_url" | "banner_url" | "cover_image_url";
      resultIds?: string[];
    };

    const action = body.action;
    if (
      !action ||
      ![
        "scan_all",
        "find_missing",
        "preview_all",
        "verify_images",
        "apply_verified",
        "retry_failed",
        "generate_report",
      ].includes(action)
    ) {
      return NextResponse.json({ success: false, error: "Invalid image-enrich action" }, { status: 400 });
    }

    if (action === "scan_all") {
      const overview = await getAutoDetectionOverviewData();
      const total = overview.artists.length;
      const missingProfile = overview.metrics.missingByField.photo_url;
      const missingBanner = overview.metrics.missingByField.banner_url;
      const missingCover = overview.metrics.missingByField.cover_image_url;
      const flagged = overview.imageIntegrityReports.length;
      return NextResponse.json({
        success: true,
        summary: {
          totalArtists: total,
          completeProfiles: total - flagged,
          missingProfile,
          missingBanner,
          missingCover,
          flaggedCount: flagged,
          selfReused: overview.metrics.imageIntegritySummary.selfReusedAsset,
          crossArtistDuplicate: overview.metrics.imageIntegritySummary.crossArtistDuplicate,
          invalidUrl: overview.metrics.imageIntegritySummary.invalidUrl,
        },
      });
    }

    if (action === "find_missing") {
      const overview = await getAutoDetectionOverviewData();
      let targetArtistIds = overview.imageIntegrityReports.map((r) => r.artist_id);
      if (body.missingField) {
        const field = body.missingField;
        targetArtistIds = overview.artists
          .filter((a) => getRepairableImageFields(a).includes(field))
          .map((a) => a.id);
      }
      if (Array.isArray(body.artistIds) && body.artistIds.length > 0) {
        const allow = new Set(body.artistIds);
        targetArtistIds = targetArtistIds.filter((id) => allow.has(id));
      }

      const jobRes = await createDetectionJob({
        mode: body.missingField ? "missing_field" : "selected",
        missingField: body.missingField,
        artistIds: targetArtistIds.length > 0 ? targetArtistIds : undefined,
        adminId: admin.supabase_user_id || null,
      });

      if (jobRes.conflict) {
        return NextResponse.json(
          { success: false, conflict: true, activeJob: jobRes.activeJob, error: jobRes.error },
          { status: 409 },
        );
      }
      if (!jobRes.success || !jobRes.job) {
        return NextResponse.json(
          { success: false, error: jobRes.error || "No eligible artists need image discovery" },
          { status: 400 },
        );
      }

      return NextResponse.json({ success: true, job: jobRes.job });
    }

    if (action === "preview_all") {
      const { data: stagedRows, error: stagedErr } = await supabaseAdmin
        .from("artist_detection_results")
        .select(
          "id, artist_id, field_name, status, detected_value, detected_payload, source, source_url, confidence, match_reason, detected_at",
        )
        .in("field_name", ["photo_url", "banner_url", "cover_image_url"])
        .in("status", ["found", "needs_review"])
        .order("confidence", { ascending: false })
        .limit(200);

      if (stagedErr) {
        return NextResponse.json({ success: false, error: stagedErr.message }, { status: 500 });
      }

      const artistIds = Array.from(new Set((stagedRows || []).map((r) => r.artist_id)));
      const artistMap = new Map<
        string,
        {
          id: string;
          name: string;
          slug: string | null;
          photo_url: string | null;
          banner_url: string | null;
          cover_image_url: string | null;
        }
      >();

      if (artistIds.length > 0) {
        const { data: artists } = await supabaseAdmin
          .from("artists")
          .select("id, name, slug, photo_url, banner_url, cover_image_url")
          .in("id", artistIds)
          .is("deleted_at", null);
        for (const a of artists || []) {
          artistMap.set(a.id, a);
        }
      }

      const previews = (stagedRows || []).map((row) => {
        const artist = artistMap.get(row.artist_id);
        const slot = row.field_name as ImageSlot;
        const payload = (row.detected_payload || {}) as Record<string, unknown>;
        const width = typeof payload.verified_width === "number" ? payload.verified_width : null;
        const height = typeof payload.verified_height === "number" ? payload.verified_height : null;
        const aspectRatio =
          width && height && height > 0 ? Number((width / height).toFixed(2)) : null;
        const fit = doesImageFitSlot(slot, width, height);
        const currentUrl = artist ? (artist[slot] as string | null) : null;
        const afterUrl = row.detected_value || null;
        const isCloudinary = Boolean(afterUrl?.includes("res.cloudinary.com"));

        return {
          resultId: row.id,
          artistId: row.artist_id,
          artistName: artist?.name || "Unknown",
          artistSlug: artist?.slug || null,
          slot,
          beforeUrl: currentUrl,
          afterUrl,
          source: row.source || "unknown",
          sourceUrl: row.source_url,
          confidence: Number(row.confidence ?? 0),
          matchReason: row.match_reason,
          width,
          height,
          aspectRatio,
          aspectRatioStatus: width && height ? (fit.valid ? "valid" : "mismatch") : "pending_probe",
          aspectRatioMessage: fit.reason || (width && height ? `${width}×${height}` : "Unprobed"),
          cloudinaryStatus: isCloudinary ? "uploaded" : "pending_upload",
          supabaseStatus: "staged",
        };
      });

      return NextResponse.json({ success: true, previews });
    }

    if (action === "verify_images") {
      const requested = Array.isArray(body.artistIds) ? body.artistIds.slice(0, 12) : [];
      if (requested.length === 0) {
        return NextResponse.json(
          { success: false, error: "Provide at least 1 artistId to verify" },
          { status: 400 },
        );
      }

      const { data: rows, error } = await supabaseAdmin
        .from("artists")
        .select(
          "id, name, photo_url, banner_url, cover_image_url, photo_public_id, banner_public_id, cover_image_public_id",
        )
        .in("id", requested)
        .is("deleted_at", null);

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      const verifications = [];
      for (const artist of rows || []) {
        const slots: Record<string, unknown> = {};
        const dhashes: Array<{ slot: ImageSlot; hash: string }> = [];
        for (const slot of ["photo_url", "banner_url", "cover_image_url"] as ImageSlot[]) {
          const url = (artist[slot] as string | null)?.trim() || null;
          const pidCol =
            slot === "photo_url"
              ? "photo_public_id"
              : slot === "banner_url"
                ? "banner_public_id"
                : "cover_image_public_id";
          const publicId = (artist[pidCol] as string | null) || null;
          if (!url) {
            slots[slot] = {
              status: "missing",
              ok: false,
              cloudinaryStatus: "missing",
              supabaseStatus: "blank",
            };
            continue;
          }
          if (isBlockedImageSourceUrl(url) || !isValidImageCandidateUrl(url)) {
            slots[slot] = {
              status: "invalid",
              url,
              ok: false,
              cloudinaryStatus: url.includes("res.cloudinary.com") ? "uploaded" : "external",
              supabaseStatus: "invalid",
            };
            continue;
          }
          const probe = await fetchAndProbeImage(url, { timeoutMs: 7000, includeDHash: true });
          const fit = doesImageFitSlot(slot, probe.width, probe.height);
          if (probe.dhash) dhashes.push({ slot, hash: probe.dhash });
          const aspectRatio =
            probe.width && probe.height && probe.height > 0
              ? Number((probe.width / probe.height).toFixed(2))
              : null;
          slots[slot] = {
            status: !probe.ok ? "broken" : !fit.valid ? "dimension_mismatch" : "verified",
            ok: probe.ok && fit.valid,
            url,
            publicId,
            canonicalKey: getCanonicalImageAssetKey(url),
            statusCode: probe.statusCode,
            mimeType: probe.mimeType,
            width: probe.width,
            height: probe.height,
            aspectRatio,
            cloudinaryStatus: url.includes("res.cloudinary.com") ? "uploaded" : "external",
            supabaseStatus: "saved",
            dhash: probe.dhash,
            error: probe.error || fit.reason,
          };
        }

        let perceptualDuplicate = false;
        for (let i = 0; i < dhashes.length; i++) {
          for (let j = i + 1; j < dhashes.length; j++) {
            if (dHashHammingDistance(dhashes[i].hash, dhashes[j].hash) <= 5) {
              perceptualDuplicate = true;
            }
          }
        }

        verifications.push({
          artistId: artist.id,
          artistName: artist.name,
          perceptualDuplicate,
          slots,
        });
      }

      return NextResponse.json({ success: true, verifications });
    }

    if (action === "apply_verified") {
      let targetIds = Array.isArray(body.resultIds) ? body.resultIds : [];
      if (targetIds.length === 0) {
        const { data: staged } = await supabaseAdmin
          .from("artist_detection_results")
          .select("id")
          .in("field_name", ["photo_url", "banner_url", "cover_image_url"])
          .in("status", ["found", "needs_review"])
          .limit(50);
        targetIds = (staged || []).map((r) => r.id);
      }

      if (targetIds.length === 0) {
        return NextResponse.json(
          { success: false, error: "No staged verified image candidates ready to apply" },
          { status: 400 },
        );
      }

      const outcome = await reviewDetectionResultsWorkflow({
        action: "approve",
        resultIds: targetIds,
        adminId: admin.supabase_user_id || null,
      });

      return NextResponse.json({
        ...outcome,
        appliedCount: outcome.approvedAppliedCount,
      });
    }

    if (action === "generate_report") {
      const overview = await getAutoDetectionOverviewData();
      const { data: rawArtistCols } = await supabaseAdmin
        .from("artists")
        .select(
          "id, photo_public_id, banner_public_id, cover_image_public_id, metadata",
        )
        .is("deleted_at", null)
        .eq("is_active", true);

      const extraMap = new Map<
        string,
        {
          photo_public_id: string | null;
          banner_public_id: string | null;
          cover_image_public_id: string | null;
          metadata: Record<string, unknown> | null;
        }
      >();
      for (const r of rawArtistCols || []) {
        extraMap.set(r.id, r);
      }

      const activeArtists = overview.artists;
      let missingProfiles = 0;
      let missingBanners = 0;
      let missingCovers = 0;
      let completeDistinct = 0;
      let duplicatesDetected = 0;
      let invalidUrls = 0;

      const reportById = new Map(overview.imageIntegrityReports.map((r) => [r.artist_id, r]));

      const artistRows = activeArtists.map((a) => {
        const extra = extraMap.get(a.id);
        const rep = reportById.get(a.id);
        const meta = (extra?.metadata || {}) as Record<string, unknown>;
        const imgEnrich = (meta.image_enrichment || {}) as Record<string, Record<string, unknown>>;

        const photoOk = !isFieldValueMissing("photo_url", a.photo_url) && isValidImageCandidateUrl(a.photo_url);
        const bannerOk = !isFieldValueMissing("banner_url", a.banner_url) && isValidImageCandidateUrl(a.banner_url);
        const coverOk = !isFieldValueMissing("cover_image_url", a.cover_image_url) && isValidImageCandidateUrl(a.cover_image_url);

        if (!photoOk) missingProfiles += 1;
        if (!bannerOk) missingBanners += 1;
        if (!coverOk) missingCovers += 1;
        if (rep?.issues.includes("self_reused_asset") || rep?.issues.includes("cross_artist_duplicate")) {
          duplicatesDetected += 1;
        }
        if (rep?.issues.includes("invalid_url")) {
          invalidUrls += 1;
        }
        if (!rep && photoOk && bannerOk && coverOk) {
          completeDistinct += 1;
        }

        const bannerReused =
          hasSameUnderlyingImageAsset(a.photo_url, a.banner_url) ||
          rep?.shared_with_artists.some((s) => s.field === "banner_url");
        const coverReused =
          hasSameUnderlyingImageAsset(a.photo_url, a.cover_image_url) ||
          hasSameUnderlyingImageAsset(a.banner_url, a.cover_image_url) ||
          rep?.shared_with_artists.some((s) => s.field === "cover_image_url");

        const bannerStatus = !a.banner_url
          ? "Blank"
          : bannerReused
            ? "Duplicate"
            : bannerOk
              ? a.banner_url.includes("res.cloudinary.com")
                ? "Verified (Cloudinary)"
                : "Valid (External)"
              : "Invalid";

        const coverStatus = !a.cover_image_url
          ? "Blank"
          : coverReused
            ? "Duplicate"
            : coverOk
              ? a.cover_image_url.includes("res.cloudinary.com")
                ? "Verified (Cloudinary)"
                : "Valid (External)"
              : "Invalid";

        const bannerSrc = String(imgEnrich.banner_url?.source || (a.banner_url ? "existing_catalogue" : "none"));
        const coverSrc = String(imgEnrich.cover_image_url?.source || (a.cover_image_url ? "existing_catalogue" : "none"));

        return {
          artistId: a.id,
          artistName: a.name,
          slug: a.slug,
          bannerStatus,
          coverStatus,
          bannerSource: bannerSrc,
          coverSource: coverSrc,
          bannerUrl: a.banner_url,
          coverUrl: a.cover_image_url,
          bannerPublicId: extra?.banner_public_id || null,
          coverPublicId: extra?.cover_image_public_id || null,
          verification:
            bannerStatus.startsWith("Verified") && coverStatus.startsWith("Verified")
              ? "Cloudinary + Supabase Verified"
              : bannerStatus === "Blank" || coverStatus === "Blank"
                ? "Partial / Left Blank"
                : "Needs Attention",
        };
      });

      const stagedReady = overview.results.filter(
        (r) =>
          ["photo_url", "banner_url", "cover_image_url"].includes(r.field_name) &&
          ["found", "needs_review"].includes(r.status),
      ).length;
      const failedCount = overview.results.filter(
        (r) =>
          ["photo_url", "banner_url", "cover_image_url"].includes(r.field_name) &&
          r.status === "failed",
      ).length;

      return NextResponse.json({
        success: true,
        report: {
          generatedAt: new Date().toISOString(),
          summary: {
            artistsAudited: activeArtists.length,
            completeDistinct,
            missingProfiles,
            missingBanners,
            missingCovers,
            duplicatesDetected,
            invalidUrls,
            stagedReady,
            failedCount,
          },
          rows: artistRows,
        },
      });
    }

    // retry_failed
    const { data: failedImageRows } = await supabaseAdmin
      .from("artist_detection_results")
      .select("artist_id")
      .in("field_name", ["photo_url", "banner_url", "cover_image_url"])
      .eq("status", "failed");

    const failedIds = Array.from(new Set((failedImageRows || []).map((r) => r.artist_id)));
    if (failedIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "No failed image tasks found to retry" },
        { status: 400 },
      );
    }

    const retryJob = await createDetectionJob({
      mode: "selected",
      artistIds: failedIds,
      adminId: admin.supabase_user_id || null,
    });
    if (!retryJob.success || !retryJob.job) {
      return NextResponse.json(
        { success: false, error: retryJob.error || "Unable to create retry job" },
        { status: 400 },
      );
    }
    return NextResponse.json({ success: true, job: retryJob.job });
  } catch (err) {
    console.error("[api/admin/artists/auto-detection/image-enrich] POST failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Image enrichment failed" },
      { status: 500 },
    );
  }
}
