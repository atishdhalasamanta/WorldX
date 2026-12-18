"use client";

const OFFLINE_CACHE_NAME = "tunex-offline-audio-v1";
const MANIFEST_STORAGE_KEY = "tunex-offline-manifest-v1";

export interface OfflineTrackEntry {
  songId: string;
  title: string;
  artist: string;
  coverUrl?: string;
  cacheUrl: string;
  bytes: number;
  cachedAt: string;
}

export function isOfflineStorageSupported(): boolean {
  return typeof window !== "undefined" && "caches" in window;
}

export function readOfflineManifest(): Record<string, OfflineTrackEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MANIFEST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, OfflineTrackEntry>) : {};
  } catch {
    return {};
  }
}

function writeOfflineManifest(manifest: Record<string, OfflineTrackEntry>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MANIFEST_STORAGE_KEY, JSON.stringify(manifest));
  } catch {}
}

function getCacheKeyUrl(songId: string): string {
  return `/offline-audio/${encodeURIComponent(songId)}`;
}

/**
 * Authorizes a download via /api/downloads/authorize, streams bytes with progress,
 * and stores the audio securely in the browser Cache API for offline playback.
 */
export async function cacheTrackForOffline(params: {
  songId: string;
  title: string;
  artist: string;
  coverUrl?: string;
  onProgress?: (percent: number) => void;
}): Promise<{ ok: boolean; bytes?: number; error?: string }> {
  if (!isOfflineStorageSupported()) {
    return { ok: false, error: "Browser Cache API is unavailable in this environment." };
  }

  try {
    params.onProgress?.(5);
    const authRes = await fetch(
      `/api/downloads/authorize?song_id=${encodeURIComponent(params.songId)}&download_type=audio`,
      { credentials: "include" }
    );
    const authJson = await authRes.json().catch(() => ({}));
    if (!authRes.ok || !authJson.url) {
      return {
        ok: false,
        error: authJson.error || "This track is not authorized for offline download.",
      };
    }

    const mediaRes = await fetch(authJson.url, { credentials: "include" });
    if (!mediaRes.ok) {
      return { ok: false, error: `Failed to fetch audio (${mediaRes.status})` };
    }

    const contentLength = Number(mediaRes.headers.get("content-length") || 0);
    const contentType = mediaRes.headers.get("content-type") || "audio/mpeg";
    const reader = mediaRes.body?.getReader();

    let bytesReceived = 0;
    const chunks: BlobPart[] = [];

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          bytesReceived += value.byteLength;
          if (contentLength > 0) {
            const pct = Math.min(98, Math.max(10, Math.round((bytesReceived / contentLength) * 100)));
            params.onProgress?.(pct);
          } else {
            params.onProgress?.(60);
          }
        }
      }
    } else {
      const buf = await mediaRes.arrayBuffer();
      chunks.push(buf);
      bytesReceived = buf.byteLength;
    }

    const blob = new Blob(chunks, { type: contentType });
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const cacheUrl = getCacheKeyUrl(params.songId);
    await cache.put(
      cacheUrl,
      new Response(blob, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(blob.size),
        },
      })
    );

    const manifest = readOfflineManifest();
    manifest[params.songId] = {
      songId: params.songId,
      title: params.title,
      artist: params.artist,
      coverUrl: params.coverUrl,
      cacheUrl,
      bytes: blob.size,
      cachedAt: new Date().toISOString(),
    };
    writeOfflineManifest(manifest);
    params.onProgress?.(100);

    return { ok: true, bytes: blob.size };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Offline caching failed",
    };
  }
}

export async function getOfflinePlayableUrl(songId: string): Promise<string | null> {
  if (!isOfflineStorageSupported()) return null;
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const match = await cache.match(getCacheKeyUrl(songId));
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function removeOfflineCachedTrack(songId: string): Promise<void> {
  if (isOfflineStorageSupported()) {
    try {
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      await cache.delete(getCacheKeyUrl(songId));
    } catch {}
  }
  const manifest = readOfflineManifest();
  delete manifest[songId];
  writeOfflineManifest(manifest);
}

export async function getOfflineStorageStats(): Promise<{
  cachedBytes: number;
  cachedCount: number;
  quotaBytes: number | null;
}> {
  const manifest = readOfflineManifest();
  const entries = Object.values(manifest);
  const cachedBytes = entries.reduce((sum, e) => sum + (e.bytes || 0), 0);
  let quotaBytes: number | null = null;
  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = typeof est.quota === "number" ? est.quota : null;
    } catch {}
  }
  return { cachedBytes, cachedCount: entries.length, quotaBytes };
}
