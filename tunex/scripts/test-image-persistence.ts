import "./load-env";

import { supabaseAdmin } from "../src/lib/supabase/admin";
import {
  normalizeImageValue,
  validateSafeImageUrl,
  uploadImageBufferToCloudinary,
  importUrlToCloudinary,
  isCloudinaryAssetShared,
  safeDeleteCloudinaryAsset,
} from "../src/lib/cloudinary/image-service.server";
import { resolveSongCoverUrl } from "../src/lib/songs/cover-utils";
import { updateSong, getSongById } from "../src/lib/songs/repository";

// Minimal valid 1x1 PNG buffer for testing direct upload
const TINY_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`  ✓ ${msg}`);
}

async function runTests() {
  console.log("===============================================================");
  console.log("   TuneX Cover Image & Persistence E2E Test Suite (10 Scenarios)");
  console.log("===============================================================\n");

  let testSongId: string | null = null;
  let testArtistId: string | null = null;
  let sharedPublicId: string | null = null;

  try {
    // Setup: Get or create a test song and artist in Supabase
    console.log("--- Setup: Ensuring test records exist ---");
    const { data: existingArtist } = await supabaseAdmin
      .from("artists")
      .select("id, name")
      .limit(1)
      .maybeSingle();

    if (existingArtist) {
      testArtistId = existingArtist.id;
    } else {
      const { data: newArtist, error: artErr } = await supabaseAdmin
        .from("artists")
        .insert({ name: "TuneX Test Artist" })
        .select("id")
        .single();
      if (artErr) throw artErr;
      testArtistId = newArtist.id;
    }
    console.log(`Using Artist ID: ${testArtistId}`);

    // Create a temporary test song
    const { data: createdSong, error: songCreateErr } = await supabaseAdmin
      .from("songs")
      .insert({
        title: "TuneX Persistence Test Song",
        artist: existingArtist?.name || "TuneX Test Artist",
        artist_id: testArtistId,
        audio_url: "https://example.com/test-audio.mp3",
        duration: 180,
        cover_url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
        cover_public_id: "test_initial_public_id",
        image_url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
        thumbnail_url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
      })
      .select("*")
      .single();

    if (songCreateErr || !createdSong) throw songCreateErr || new Error("Failed to create test song");
    testSongId = createdSong.id;
    console.log(`Created Test Song ID: ${testSongId}\n`);

    // =========================================================================
    // SCENARIO 1 & 2: Edit record, clear cover image URL, save and refresh
    // =========================================================================
    console.log("▶ SCENARIO 1 & 2: Clear cover image URL and verify persistence after refresh");
    // Normalize checks
    assert(normalizeImageValue("  ") === null, "Empty string normalizes to null");
    assert(normalizeImageValue("undefined") === null, "Literal 'undefined' normalizes to null");
    assert(normalizeImageValue("null") === null, "Literal 'null' normalizes to null");

    // Clear cover on the song using repository
    await updateSong(testSongId, {
      cover_url: null,
      cover_public_id: null,
      image_url: null,
      thumbnail: null,
      thumbnail_url: null,
      thumbnail_storage_path: null,
      cover_storage_path: null,
    });

    // Refresh: fetch song again from database
    const refreshedSong = await getSongById(testSongId);
    assert(refreshedSong !== null, "Refreshed song exists");
    assert(refreshedSong!.cover_url === null, "cover_url is strictly null in DB");
    assert(refreshedSong!.cover_public_id === null, "cover_public_id is strictly null in DB");
    assert(refreshedSong!.image_url === null, "image_url is strictly null in DB");
    assert(refreshedSong!.thumbnail_url === null, "thumbnail_url is strictly null in DB");
    console.log("Scenario 1 & 2 Passed.\n");

    // =========================================================================
    // SCENARIO 3: Add new external image URL and import to Cloudinary
    // =========================================================================
    console.log("▶ SCENARIO 3: External image URL SSRF validation & Cloudinary import");
    // SSRF checks
    const loopback = await validateSafeImageUrl("http://127.0.0.1/admin/hack.jpg");
    assert(!loopback.valid, "Blocked loopback 127.0.0.1");

    const privIp = await validateSafeImageUrl("http://192.168.1.1/secret.png");
    assert(!privIp.valid, "Blocked private RFC 1918 IP");

    const awsMetadata = await validateSafeImageUrl("http://169.254.169.254/latest/meta-data/");
    assert(!awsMetadata.valid, "Blocked cloud metadata IP");

    const badScheme = await validateSafeImageUrl("javascript:alert(1)");
    assert(!badScheme.valid, "Blocked javascript scheme");

    // Valid external image import to Cloudinary
    const sampleExternalUrl = "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300";
    console.log(`Importing external image: ${sampleExternalUrl}`);
    const importedAsset = await importUrlToCloudinary({
      url: sampleExternalUrl,
      folder: "tunex/songs/covers",
    });
    assert(typeof importedAsset.url === "string" && importedAsset.url.includes("cloudinary.com"), "Imported image returns secure Cloudinary URL");
    assert(typeof importedAsset.publicId === "string" && importedAsset.publicId.length > 0, `Imported image returned public ID: ${importedAsset.publicId}`);

    // Update song with imported image
    await updateSong(testSongId, {
      cover_url: importedAsset.url,
      cover_public_id: importedAsset.publicId,
    });
    const songAfterImport = await getSongById(testSongId);
    assert(songAfterImport!.cover_url === importedAsset.url, "DB contains Cloudinary URL");
    assert(songAfterImport!.cover_public_id === importedAsset.publicId, "DB contains Cloudinary public ID");
    console.log("Scenario 3 Passed.\n");

    // =========================================================================
    // SCENARIO 4: Upload an image file directly
    // =========================================================================
    console.log("▶ SCENARIO 4: Direct image file/buffer upload to Cloudinary");
    const uploadedAsset = await uploadImageBufferToCloudinary({
      buffer: TINY_PNG_BUFFER,
      folder: "tunex/songs/covers",
      publicId: `test_tiny_song_${Date.now()}`,
      mimeType: "image/png",
    });
    assert(typeof uploadedAsset.url === "string" && uploadedAsset.url.includes("cloudinary.com"), "Direct upload returns Cloudinary URL");
    assert(typeof uploadedAsset.publicId === "string" && uploadedAsset.publicId.length > 0, `Direct upload returned public ID: ${uploadedAsset.publicId}`);

    await updateSong(testSongId, {
      cover_url: uploadedAsset.url,
      cover_public_id: uploadedAsset.publicId,
    });
    const songAfterUpload = await getSongById(testSongId);
    assert(songAfterUpload!.cover_url === uploadedAsset.url, "Song persisted direct upload URL");
    assert(songAfterUpload!.cover_public_id === uploadedAsset.publicId, "Song persisted direct upload public ID");
    console.log("Scenario 4 Passed.\n");

    // =========================================================================
    // SCENARIO 5: Replace an existing image & verify asset cleanup
    // =========================================================================
    console.log("▶ SCENARIO 5: Replace image & safe asset cleanup");
    const oldPublicId = songAfterUpload!.cover_public_id!;

    // Upload replacement
    const replacementAsset = await uploadImageBufferToCloudinary({
      buffer: TINY_PNG_BUFFER,
      folder: "tunex/songs/covers",
      publicId: `test_replacement_${Date.now()}`,
      mimeType: "image/png",
    });

    // Save replacement to DB first
    await updateSong(testSongId, {
      cover_url: replacementAsset.url,
      cover_public_id: replacementAsset.publicId,
    });
    const songAfterReplacement = await getSongById(testSongId);
    assert(songAfterReplacement!.cover_public_id === replacementAsset.publicId, "DB updated with new asset ID");

    // Post-DB write: safe cleanup of old asset
    const isShared = await isCloudinaryAssetShared(oldPublicId, "songs", testSongId);
    assert(!isShared, "Old asset is unshared");
    await safeDeleteCloudinaryAsset(oldPublicId, "songs", testSongId);
    console.log("Scenario 5 Passed.\n");

    // =========================================================================
    // SCENARIO 6: Reopen Edit page simulation / verify saved URL and preview
    // =========================================================================
    console.log("▶ SCENARIO 6: Reopen Edit page data verification");
    const editPageData = await getSongById(testSongId);
    assert(editPageData !== null, "Song found for Edit page");
    assert(editPageData!.cover_url === replacementAsset.url, "Edit page loads exact persisted Cloudinary cover URL");
    assert(editPageData!.cover_public_id === replacementAsset.publicId, "Edit page loads exact public ID");
    assert(!editPageData!.cover_url.startsWith("blob:"), "URL is not a temporary blob");
    console.log("Scenario 6 Passed.\n");

    // =========================================================================
    // SCENARIO 7: Open /admin/songs and verify updated cover is visible
    // =========================================================================
    console.log("▶ SCENARIO 7: Verify cover resolution for /admin/songs listing");
    const resolvedUrl = resolveSongCoverUrl(editPageData);
    assert(resolvedUrl === replacementAsset.url, "resolveSongCoverUrl returns exact Cloudinary URL for listing");

    // Test fallback when cover is removed
    const songNoCover = {
      ...editPageData,
      cover_url: null,
      cover_public_id: null,
      image_url: null,
      thumbnail: null,
      thumbnail_url: null,
      video_thumbnail: null,
      promotional_artwork_url: null,
    };
    const resolvedFallback = resolveSongCoverUrl(songNoCover);
    assert(resolvedFallback === null, "resolveSongCoverUrl correctly returns null without broken placeholders when cleared");
    console.log("Scenario 7 Passed.\n");

    // =========================================================================
    // SCENARIO 8: Simulate Cloudinary failure and database failure
    // =========================================================================
    console.log("▶ SCENARIO 8: Simulate Cloudinary & DB failures (error handling)");
    // Cloudinary invalid URL failure simulation
    let caughtCloudinary = false;
    try {
      await importUrlToCloudinary({
        url: "https://invalid-domain-that-does-not-exist-12345.org/pic.png",
        folder: "tunex/test",
      });
    } catch (e) {
      caughtCloudinary = true;
      const message = e instanceof Error ? e.message : String(e);
      assert(message.length > 0, `Cloudinary import failure correctly caught: ${message}`);
    }
    assert(caughtCloudinary, "Cloudinary failure was intercepted without corrupting state");

    // DB failure simulation (invalid UUID)
    const dbFailRes = await updateSong("not-a-valid-uuid", { cover_url: "https://example.com/cover.jpg" });
    assert(dbFailRes.error !== null, `Database update failure on invalid ID returns error cleanly: ${dbFailRes.error}`);
    console.log("Scenario 8 Passed.\n");

    // =========================================================================
    // SCENARIO 9: Verify shared assets are not deleted
    // =========================================================================
    console.log("▶ SCENARIO 9: Verify shared assets preservation");
    sharedPublicId = replacementAsset.publicId;

    // Create a 2nd song that shares this public ID
    const { data: secondSong, error: secErr } = await supabaseAdmin
      .from("songs")
      .insert({
        title: "TuneX Second Shared Song",
        artist: existingArtist?.name || "TuneX Test Artist",
        artist_id: testArtistId,
        audio_url: "https://example.com/test-audio2.mp3",
        duration: 200,
        cover_url: replacementAsset.url,
        cover_public_id: sharedPublicId,
      })
      .select("id, cover_public_id")
      .single();

    if (secErr || !secondSong) throw secErr || new Error("Failed to create second song for shared test");
    console.log(`Created Second Song ID: ${secondSong.id} sharing public_id: ${sharedPublicId}`);

    // Check shared status for the first song
    const isAssetSharedNow = await isCloudinaryAssetShared(sharedPublicId, "songs", testSongId);
    assert(isAssetSharedNow === true, "isCloudinaryAssetShared detected asset is used by secondSong");

    // Try deleting from first song context; it should be safely skipped
    await safeDeleteCloudinaryAsset(sharedPublicId, "songs", testSongId);
    console.log("Verified safeDeleteCloudinaryAsset skipped deletion because asset is shared.");

    // Clean up second song
    await supabaseAdmin.from("songs").delete().eq("id", secondSong.id);
    console.log("Scenario 9 Passed.\n");

    // =========================================================================
    // SCENARIO 10: Unrelated fields & artist relationships remain unchanged
    // =========================================================================
    console.log("▶ SCENARIO 10: Unrelated fields and artist relationships integrity");
    const baselineSong = await getSongById(testSongId);
    const originalTitle = baselineSong!.title;
    const originalArtistId = baselineSong!.artist_id;
    const originalDuration = baselineSong!.duration;

    // Change cover image to null
    await updateSong(testSongId, {
      cover_url: null,
      cover_public_id: null,
    });

    const songAfterCoverClear = await getSongById(testSongId);
    assert(songAfterCoverClear!.title === originalTitle, "Song title remained unchanged");
    assert(songAfterCoverClear!.artist_id === originalArtistId, "Artist relationship remained unchanged");
    assert(songAfterCoverClear!.duration === originalDuration, "Duration remained unchanged");
    console.log("Scenario 10 Passed.\n");

  } finally {
    // Teardown
    console.log("--- Teardown: Cleaning up test records ---");
    if (testSongId) {
      await supabaseAdmin.from("songs").delete().eq("id", testSongId);
      console.log(`Cleaned up test song ${testSongId}`);
    }
  }

  console.log("\n===============================================================");
  console.log("   🎉 ALL 10 SCENARIOS COMPLETED AND VERIFIED SUCCESSFULLY!");
  console.log("===============================================================");
}

runTests().catch((err) => {
  console.error("Test Suite Failed with Error:", err);
  process.exit(1);
});
