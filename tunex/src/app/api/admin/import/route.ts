import { NextRequest, NextResponse, after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAdminActivity } from "@/lib/admin-activity";
import { getServerAdmin } from "@/lib/server-admin";
import {
  loadArtistIndexSnapshot,
  resolveAndLinkSongArtists,
} from "@/lib/artists/auto-detect";
import { enrichArtistsSafely } from "@/lib/artists/enrichment";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const admin = await getServerAdmin();
    if (!admin) {
      return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
    }

    const body = await req.json();
    const { entityType, records, overwriteExisting = false } = body;

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ success: false, error: "No records provided for import" }, { status: 400 });
    }

    if (records.length > 500) {
      return NextResponse.json({ success: false, error: "Maximum 500 records per batch allowed" }, { status: 400 });
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors: { row: number; error: string }[] = [];
    const createdArtistIdsSet = new Set<string>();
    const createdArtistsSummary: Array<{ id: string; name: string; slug: string | null }> = [];
    const matchedArtistsCountRef = { count: 0 };
    const duplicateWarningsSummary: Array<{
      row: number;
      artistId: string;
      artistName: string;
      candidates: Array<{ artist_id: string; name: string; similarity: number }>;
    }> = [];

    if (entityType === "songs") {
      // Load one artist snapshot for the entire batch (fast & consistent)
      const indexSnapshot = await loadArtistIndexSnapshot();

      // Fetch existing song titles & artists to check duplicates
      const { data: existingSongs } = await supabaseAdmin
        .from("songs")
        .select("id, title, artist");

      const existingMap = new Map<string, string>();
      existingSongs?.forEach((s) => {
        const key = `${s.title?.toLowerCase().trim()}::${s.artist?.toLowerCase().trim()}`;
        existingMap.set(key, s.id);
      });

      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNum = i + 1;

        if (!row.title || typeof row.title !== "string" || !row.title.trim()) {
          errors.push({ row: rowNum, error: "Missing required 'title' field" });
          continue;
        }

        const title = row.title.trim();
        const artist = (row.artist || "Unknown Artist").trim();
        const featuredArtists =
          typeof row.featured_artists === "string" && row.featured_artists.trim()
            ? row.featured_artists.trim()
            : null;
        const composer =
          typeof row.composer === "string" && row.composer.trim()
            ? row.composer.trim()
            : null;
        const producer =
          typeof row.producer === "string" && row.producer.trim()
            ? row.producer.trim()
            : null;
        const lyricist =
          typeof row.lyricist === "string" && row.lyricist.trim()
            ? row.lyricist.trim()
            : null;
        const collaborators = Array.isArray(row.collaborators)
          ? (row.collaborators as string[])
          : typeof row.collaborators === "string" && row.collaborators.trim()
            ? [row.collaborators.trim()]
            : [];

        const key = `${title.toLowerCase()}::${artist.toLowerCase()}`;
        const existingId = existingMap.get(key);

        if (existingId) {
          if (!overwriteExisting) {
            skipped++;
            continue;
          }

          const detection = await resolveAndLinkSongArtists({
            songId: existingId,
            artist,
            featured_artists: featuredArtists,
            composer,
            producer,
            lyricist,
            manual_artists: collaborators,
            source: "bulk_import",
            adminId: admin.id,
            enrichInBackground: false,
            indexSnapshot,
          });

          for (const ca of detection.createdArtists) {
            if (!createdArtistIdsSet.has(ca.id)) {
              createdArtistIdsSet.add(ca.id);
              createdArtistsSummary.push(ca);
            }
          }
          matchedArtistsCountRef.count += detection.matchedArtists.length;
          for (const dw of detection.duplicateWarnings) {
            duplicateWarningsSummary.push({ row: rowNum, ...dw });
          }

          // Overwrite existing record
          const { error: updateErr } = await supabaseAdmin
            .from("songs")
            .update({
              artist_id: detection.primaryArtistId || undefined,
              featured_artists: featuredArtists,
              composer,
              lyricist,
              subtitle: row.subtitle || null,
              album: row.album || null,
              genre: row.genre || "Pop",
              language: row.language || "English",
              mood: row.mood || null,
              duration: Number(row.duration) || 0,
              audio_url: row.audio_url || null,
              cover_url: row.cover_url || null,
              metadata: producer ? { producer } : undefined,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingId);

          if (updateErr) {
            errors.push({ row: rowNum, error: `Update failed: ${updateErr.message}` });
          } else {
            updated++;
          }
        } else {
          const detection = await resolveAndLinkSongArtists({
            artist,
            featured_artists: featuredArtists,
            composer,
            producer,
            lyricist,
            manual_artists: collaborators,
            source: "bulk_import",
            adminId: admin.id,
            enrichInBackground: false,
            indexSnapshot,
          });

          // Insert new record (never blocked by missing artist info)
          const { data: inserted, error: insertErr } = await supabaseAdmin
            .from("songs")
            .insert({
              title,
              artist,
              artist_id: detection.primaryArtistId,
              featured_artists: featuredArtists,
              composer,
              lyricist,
              subtitle: row.subtitle || null,
              album: row.album || null,
              genre: row.genre || "Pop",
              language: row.language || "English",
              mood: row.mood || null,
              duration: Number(row.duration) || 0,
              audio_url: row.audio_url || null,
              cover_url: row.cover_url || null,
              metadata: producer ? { producer } : {},
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .select("id")
            .single();

          if (insertErr) {
            errors.push({ row: rowNum, error: `Insert failed: ${insertErr.message}` });
          } else {
            created++;
            if (inserted) {
              existingMap.set(key, inserted.id);
              // Link song_artists atomically for the newly inserted song
              if (detection.links.length > 0) {
                await supabaseAdmin.rpc("sync_song_artists_atomic", {
                  p_song_id: inserted.id,
                  p_links: detection.links.map((l) => ({
                    artist_id: l.artist_id,
                    position: l.position,
                    role: l.role,
                    roles: l.roles,
                  })),
                });
              }
            }
            for (const ca of detection.createdArtists) {
              if (!createdArtistIdsSet.has(ca.id)) {
                createdArtistIdsSet.add(ca.id);
                createdArtistsSummary.push(ca);
              }
            }
            matchedArtistsCountRef.count += detection.matchedArtists.length;
            for (const dw of detection.duplicateWarnings) {
              duplicateWarningsSummary.push({ row: rowNum, ...dw });
            }
          }
        }
      }

      // Schedule non-blocking background enrichment for all newly auto-created artists
      const idsToEnrich = Array.from(createdArtistIdsSet);
      if (idsToEnrich.length > 0) {
        const runEnrich = async () => {
          await enrichArtistsSafely(idsToEnrich, {
            adminId: admin.id,
            source: "bulk_import",
            maxCount: 25,
          });
        };
        try {
          after(runEnrich);
        } catch {
          void runEnrich().catch(() => {});
        }
      }
    } else if (entityType === "artists") {
      const indexSnapshot = await loadArtistIndexSnapshot();
      const { generateArtistSlug, normalizeArtistName } = await import("@/lib/artists/normalization");
      const createdArtistIds: string[] = [];

      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNum = i + 1;

        if (!row.name || typeof row.name !== "string" || !row.name.trim()) {
          errors.push({ row: rowNum, error: "Missing required 'name' field" });
          continue;
        }

        const name = row.name.trim();
        const normName = normalizeArtistName(name);
        const existingArtist = indexSnapshot.byNormalized.get(normName) || indexSnapshot.byAlias.get(normName);

        if (existingArtist) {
          if (!overwriteExisting) {
            skipped++;
            continue;
          }

          // Safe non-overwrite / selective update on valid columns only (never non-existent image_url)
          const { data: currentRow } = await supabaseAdmin
            .from("artists")
            .select("bio, genres, photo_url")
            .eq("id", existingArtist.id)
            .maybeSingle();

          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (!currentRow?.bio?.trim() && row.bio) patch.bio = String(row.bio).trim();
          if ((!Array.isArray(currentRow?.genres) || currentRow.genres.length === 0) && row.genres) {
            patch.genres = Array.isArray(row.genres) ? row.genres : [String(row.genres)];
          }
          if (!currentRow?.photo_url?.trim() && (row.photo_url || row.image_url)) {
            patch.photo_url = String(row.photo_url || row.image_url).trim();
          }

          const { error: updateErr } = await supabaseAdmin
            .from("artists")
            .update(patch)
            .eq("id", existingArtist.id);

          if (updateErr) {
            errors.push({ row: rowNum, error: `Update failed: ${updateErr.message}` });
          } else {
            updated++;
          }
        } else {
          const { data: rpcRows, error: rpcErr } = await supabaseAdmin.rpc("resolve_or_create_artist", {
            p_display_name: name,
            p_normalized_name: normName,
            p_base_slug: generateArtistSlug(name),
            p_aliases: [],
            p_external_ids: {},
            p_source: "bulk_import",
            p_duplicate_warning: null,
          });

          if (rpcErr || !rpcRows || rpcRows.length === 0) {
            errors.push({ row: rowNum, error: `Insert failed: ${rpcErr?.message || "RPC failed"}` });
          } else {
            const resolved = rpcRows[0] as { artist_id: string; artist_name: string; artist_slug: string | null; created_new: boolean };
            if (resolved.created_new) {
              created++;
              createdArtistIds.push(resolved.artist_id);
              const patch: Record<string, unknown> = {};
              if (row.bio) patch.bio = String(row.bio).trim();
              if (row.genres) patch.genres = Array.isArray(row.genres) ? row.genres : [String(row.genres)];
              if (row.photo_url || row.image_url) patch.photo_url = String(row.photo_url || row.image_url).trim();
              if (Object.keys(patch).length > 0) {
                await supabaseAdmin.from("artists").update(patch).eq("id", resolved.artist_id);
              }
            } else {
              skipped++;
            }
          }
        }
      }

      if (createdArtistIds.length > 0) {
        const runEnrich = async () => {
          await enrichArtistsSafely(createdArtistIds, {
            adminId: admin.id,
            source: "bulk_import",
            maxCount: 25,
          });
        };
        try {
          after(runEnrich);
        } catch {
          void runEnrich().catch(() => {});
        }
      }
    } else {
      return NextResponse.json({ success: false, error: "Unsupported entity type for import" }, { status: 400 });
    }

    // Log admin activity
    await logAdminActivity({
      adminId: admin.id,
      action: "imported",
      description: `Imported ${entityType} batch (${created} created, ${updated} updated, ${skipped} skipped)`,
      metadata: {
        entity: entityType,
        total: records.length,
        created,
        updated,
        skipped,
        errorsCount: errors.length,
        overwriteExisting,
      },
    });

    return NextResponse.json({
      success: true,
      processed: records.length,
      created,
      updated,
      skipped,
      errors,
      artistDetection:
        entityType === "songs"
          ? {
              artistsCreated: createdArtistsSummary.length,
              artistsMatched: matchedArtistsCountRef.count,
              duplicateWarningsCount: duplicateWarningsSummary.length,
              createdArtists: createdArtistsSummary,
              duplicateWarnings: duplicateWarningsSummary,
            }
          : undefined,
    });
  } catch (err) {
    console.error("[import action error]", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Internal import failure" },
      { status: 500 }
    );
  }
}
