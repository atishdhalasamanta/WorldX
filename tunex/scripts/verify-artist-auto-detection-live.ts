import "./load-env";
import { createClient } from "@supabase/supabase-js";
import {
  extractSongArtistCredits,
  generateArtistSlug,
  normalizeArtistName,
} from "../src/lib/artists/normalization";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function assert(cond: boolean, name: string, detail?: string) {
  if (!cond) {
    throw new Error(`FAIL: ${name}${detail ? ` -> ${detail}` : ""}`);
  }
  console.log(`  ✓ PASS: ${name}`);
}

async function resolveArtistViaRpc(
  displayName: string,
  source = "live_test",
  duplicateWarning: Record<string, unknown> | null = null,
) {
  const { data, error } = await supabase.rpc("resolve_or_create_artist", {
    p_display_name: displayName,
    p_normalized_name: normalizeArtistName(displayName),
    p_base_slug: generateArtistSlug(displayName),
    p_aliases: [],
    p_external_ids: {},
    p_source: source,
    p_duplicate_warning: duplicateWarning,
  });
  if (error || !data || data.length === 0) {
    throw new Error(`RPC resolve_or_create_artist failed for "${displayName}": ${error?.message}`);
  }
  return data[0] as {
    artist_id: string;
    artist_name: string;
    artist_slug: string;
    created_new: boolean;
    match_method: string;
  };
}

async function main() {
  const suffix = Date.now().toString(36);
  const createdArtistIds: string[] = [];
  const createdSongIds: string[] = [];

  try {
    console.log("==================================================");
    console.log("▶ Live Supabase Integration Tests: Artist Auto-Detection");
    console.log("==================================================");

    // Case 1: Existing artist – reuse existing artist ID (including case/diacritic variation)
    const { data: sampleExisting } = await supabase
      .from("artists")
      .select("id, name")
      .is("deleted_at", null)
      .limit(1)
      .single();

    if (!sampleExisting) throw new Error("No existing artists in DB to test Case 1");

    const case1 = await resolveArtistViaRpc(`  ${sampleExisting.name.toUpperCase()}  `);
    assert(
      case1.artist_id === sampleExisting.id && !case1.created_new,
      "Case 1: Existing artist reuses exact artist ID regardless of case/spacing",
      `Expected ${sampleExisting.id}, got ${case1.artist_id} (${case1.match_method})`,
    );

    // Case 2: New artist – automatically create artist with pending status & unique slug
    const newArtistName = `Test AutoArtist ${suffix}`;
    const case2 = await resolveArtistViaRpc(newArtistName);
    createdArtistIds.push(case2.artist_id);
    assert(
      case2.created_new && Boolean(case2.artist_slug),
      "Case 2: New artist auto-created with SEO-friendly slug",
      JSON.stringify(case2),
    );

    const { data: newArtistRow } = await supabase
      .from("artists")
      .select("name, display_name, auto_created, verification_status, is_verified, bio, photo_url")
      .eq("id", case2.artist_id)
      .single();

    assert(
      Boolean(newArtistRow) &&
        newArtistRow!.auto_created === true &&
        newArtistRow!.verification_status === "pending" &&
        newArtistRow!.is_verified === false &&
        newArtistRow!.bio === null &&
        newArtistRow!.photo_url === null,
      "Case 2 & 6: Auto-created artist keeps missing bio/photo NULL, verification_status='pending', is_verified=false",
      JSON.stringify(newArtistRow),
    );

    // Case 3 & 4: Multiple artists + Featured artist + Composer/Producer on song_artists
    const collabName = `Test CollabArtist ${suffix}`;
    const featuredName = `Test FeaturedArtist ${suffix}`;
    const composerName = `Test ComposerArtist ${suffix}`;
    const credits = extractSongArtistCredits({
      artist: `${newArtistName}, ${collabName} feat. ${featuredName}`,
      composer: composerName,
    });

    const resolvedLinks: Array<{
      artist_id: string;
      position: number;
      role: string;
      roles: string[];
    }> = [];

    for (let i = 0; i < credits.length; i++) {
      const c = credits[i];
      const res = await resolveArtistViaRpc(c.rawName);
      if (res.created_new) createdArtistIds.push(res.artist_id);
      resolvedLinks.push({
        artist_id: res.artist_id,
        position: i,
        role: c.role,
        roles: c.roles,
      });
    }

    const { data: testSong, error: songErr } = await supabase
      .from("songs")
      .insert({
        title: `Test AutoDetect Song ${suffix}`,
        artist: newArtistName,
        artist_id: resolvedLinks[0].artist_id,
        featured_artists: featuredName,
        composer: composerName,
        genre: "Pop",
        language: "English",
        audio_url: "https://example.com/test-audio.mp3",
        published: false,
        status: "draft",
      })
      .select("id")
      .single();

    if (songErr || !testSong) throw new Error(`Failed to insert test song: ${songErr?.message}`);
    createdSongIds.push(testSong.id);

    const { error: syncErr } = await supabase.rpc("sync_song_artists_atomic", {
      p_song_id: testSong.id,
      p_links: resolvedLinks,
    });
    if (syncErr) throw new Error(`sync_song_artists_atomic failed: ${syncErr.message}`);

    const { data: linkedRows } = await supabase
      .from("song_artists")
      .select("artist_id, position, role, roles")
      .eq("song_id", testSong.id)
      .order("position", { ascending: true });

    assert(
      (linkedRows || []).length === 4 &&
        linkedRows!.some((r) => r.role === "primary") &&
        linkedRows!.some((r) => r.role === "collaborator") &&
        linkedRows!.some((r) => r.role === "featured") &&
        linkedRows!.some((r) => r.role === "composer"),
      "Case 3 & 4: Multi-artist & featured/composer relationships linked accurately in song_artists",
      JSON.stringify(linkedRows),
    );

    // Case 5: Duplicate / concurrent import protection
    const concurrentName = `Concurrent Artist ${suffix}`;
    const concurrentResults = await Promise.all([
      resolveArtistViaRpc(concurrentName),
      resolveArtistViaRpc(concurrentName),
      resolveArtistViaRpc(`  ${concurrentName.toUpperCase()}  `),
      resolveArtistViaRpc(concurrentName.toLowerCase()),
    ]);

    const uniqueIds = new Set(concurrentResults.map((r) => r.artist_id));
    for (const id of uniqueIds) createdArtistIds.push(id);
    const createdCount = concurrentResults.filter((r) => r.created_new).length;

    assert(
      uniqueIds.size === 1 && createdCount === 1,
      "Case 5: Concurrent duplicate imports produce exactly 1 artist record",
      `uniqueIds=${uniqueIds.size}, createdCount=${createdCount}`,
    );

    // Re-syncing duplicate song_artists links produces zero duplicates
    const { error: resyncErr } = await supabase.rpc("sync_song_artists_atomic", {
      p_song_id: testSong.id,
      p_links: resolvedLinks,
    });
    if (resyncErr) throw new Error(`Re-sync failed: ${resyncErr.message}`);

    const { count: linkCount } = await supabase
      .from("song_artists")
      .select("*", { count: "exact", head: true })
      .eq("song_id", testSong.id);

    assert(
      linkCount === 4,
      "Case 5: Idempotent song_artists re-sync prevents duplicate relationships",
      `Expected 4, got ${linkCount}`,
    );

    console.log("\nAll 6 live Supabase integration test cases passed! 🚀");
  } finally {
    // Clean up only the synthetic test records created in this run
    if (createdSongIds.length > 0) {
      await supabase.from("song_artists").delete().in("song_id", createdSongIds);
      await supabase.from("songs").delete().in("id", createdSongIds);
    }
    if (createdArtistIds.length > 0) {
      await supabase.from("artist_detection_logs").delete().in("artist_id", createdArtistIds);
      await supabase.from("artists").delete().in("id", Array.from(new Set(createdArtistIds)));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
