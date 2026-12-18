/**
 * Single source of truth for remote image hosts.
 *
 * - `next.config.ts` imports REMOTE_IMAGE_HOSTS for `images.remotePatterns`
 *   so `next/image` accepts these hosts. Next caps the list at 50 entries,
 *   so patterns are consolidated with `*.` wildcards.
 * - App code imports `isAllowedImageSrc` to avoid rendering `next/image`
 *   with an unconfigured host, which throws at render time and crashes the
 *   whole page (seeded data references many external image CDNs).
 *
 * Hostname patterns match Next.js / picomatch semantics exactly:
 *   `*` matches any run of non-"/" characters (including dots), so
 *   `*.example.com` matches "a.example.com" and "a.b.example.com" but
 *   never the apex "example.com".
 */

export interface RemoteImageHost {
  protocol: "http" | "https";
  hostname: string;
}

export const REMOTE_IMAGE_HOSTS: readonly RemoteImageHost[] = [
  // ─────────────────────────────────────────────
  // Local development
  // ─────────────────────────────────────────────
  { protocol: "http", hostname: "localhost" },
  { protocol: "http", hostname: "127.0.0.1" },

  // ─────────────────────────────────────────────
  // Wikipedia / Wikimedia (commons, upload, …)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.wikipedia.org" },
  { protocol: "https", hostname: "*.wikimedia.org" },

  // ─────────────────────────────────────────────
  // Pinterest (.com, .co, .net — many seeded URLs use .co)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.pinimg.*" },

  // ─────────────────────────────────────────────
  // ui-avatars.com (generated avatar placeholders)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "ui-avatars.com" },

  // ─────────────────────────────────────────────
  // IMDb / Amazon (www, m, images)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.imdb.com" },
  { protocol: "https", hostname: "m.media-amazon.com" },
  { protocol: "https", hostname: "*.impawards.com" },

  // ─────────────────────────────────────────────
  // BookMyShow (in, assets-in)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.bmscdn.com" },

  // ─────────────────────────────────────────────
  // TMDB / TVDB / Fanart
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "image.tmdb.org" },
  { protocol: "https", hostname: "artworks.thetvdb.com" },
  { protocol: "https", hostname: "assets.fanart.tv" },

  // ─────────────────────────────────────────────
  // Apple Music (is1-ssl.mzstatic.com, is1.ssl.mzstatic.com, …)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.mzstatic.com" },

  // ─────────────────────────────────────────────
  // Spotify CDN
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "i.scdn.co" },

  // ─────────────────────────────────────────────
  // Twitter / X (pbs.twimg.com)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "pbs.twimg.com" },

  // ─────────────────────────────────────────────
  // YouTube thumbnails & channel images (i.ytimg.com, lh3.ggpht.com)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.youtube.com" },
  { protocol: "https", hostname: "*.ytimg.com" },
  { protocol: "https", hostname: "*.ggpht.com" },

  // ─────────────────────────────────────────────
  // Google (lh3/yt3.googleusercontent.com, …)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.googleusercontent.com" },

   // ─────────────────────────────────────────────
   // Cloudinary
   // ─────────────────────────────────────────────
   { protocol: "https", hostname: "*.cloudinary.com" },

// ─────────────────────────────────────────────
  // Metacritic (movie / album / game artwork)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.metacritic.com" },

  // ─────────────────────────────────────────────
  // Unsplash / Pexels / Pixabay / Freepik
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "images.unsplash.com" },
  { protocol: "https", hostname: "images.pexels.com" },
  { protocol: "https", hostname: "cdn.pixabay.com" },
  { protocol: "https", hostname: "img.freepik.com" },

  // ─────────────────────────────────────────────
  // Flickr / Last.fm
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "live.staticflickr.com" },

  // ─────────────────────────────────────────────
  // Steam (cdn.cloudflare / shared.cloudflare)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.steamstatic.com" },

  // ─────────────────────────────────────────────
  // IGDB / AniList / MyAnimeList
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "images.igdb.com" },
  { protocol: "https", hostname: "cdn.myanimelist.net" },

  // ─────────────────────────────────────────────
  // Instagram
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.instagram.com" },
  { protocol: "https", hostname: "*.scontent.cdninstagram.com" },

  // ─────────────────────────────────────────────
  // Supabase Storage
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.supabase.co" },

  // ─────────────────────────────────────────────
  // Clerk
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "img.clerk.com" },

  // ─────────────────────────────────────────────
  // Genius (t2.genius.com, images.genius.com, …)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.genius.com" },

  // ─────────────────────────────────────────────
  // CloudFront (seeded artist photos — arbitrary distribution IDs)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.cloudfront.net" },

  // ─────────────────────────────────────────────
  // Blogspot / Blogger (seeded artist photos)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.bp.blogspot.com" },

// ─────────────────────────────────────────────
  // Indian news & media (seeded artist photos)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.ndtvimg.com" },
  { protocol: "https", hostname: "*.hindustantimes.com" },
  { protocol: "https", hostname: "*.amarujala.com" },
  { protocol: "https", hostname: "*.moneycontrol.com" },
  { protocol: "https", hostname: "*.assettype.com" },
  { protocol: "https", hostname: "*.tellychakkar.com" },
  { protocol: "https", hostname: "*.awazthevoice.in" },
  { protocol: "https", hostname: "*.thestatesman.com" },
  { protocol: "https", hostname: "*.tosshub.com" },

  // ─────────────────────────────────────────────
  // Saavn / JioSaavn CDN (artist images)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "*.saavncdn.com" },

  // ─────────────────────────────────────────────
  // DryTickets (Australian & South Asian concert events / celebrity photos)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "drytickets.com.au" },
  { protocol: "https", hostname: "*.drytickets.com.au" },

  // ─────────────────────────────────────────────
  // Deezer CDN (verified artist portrait fallback)
  // ─────────────────────────────────────────────
  { protocol: "https", hostname: "cdn-images.dzcdn.net" },
  ] as const;

function matchesHostname(pattern: string, hostname: string): boolean {
  if (pattern === hostname) return true;

  // Mirrors picomatch, which Next.js uses for remotePatterns:
  // `*` matches any run of non-"/" characters (including dots in subdomains or TLDs).
  if (pattern.includes("*")) {
    const regexStr =
      "^" +
      pattern
        .replace(/[.+^$\/{}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, "[^/]*") +
      "$";
    return new RegExp(regexStr).test(hostname);
  }

  return false;
}

/**
 * Returns true when `src` is safe to render with `next/image` —
 * i.e. a local path or a URL whose protocol + hostname match
 * `images.remotePatterns` (see next.config.ts).
 */
export function isAllowedImageSrc(src: string | null | undefined): src is string {
  if (!src) return false;
  if (src.startsWith("/")) return true;

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return false;
  }

  const protocol = url.protocol.replace(/:$/, "");

  return REMOTE_IMAGE_HOSTS.some(
    (pattern) =>
      pattern.protocol === protocol && matchesHostname(pattern.hostname, url.hostname)
  );
}

