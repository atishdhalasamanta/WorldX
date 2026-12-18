export function isYouTubeUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return (
    url.includes("youtube.com/watch") ||
    url.includes("youtu.be/") ||
    url.includes("youtube.com/shorts/") ||
    url.includes("youtube.com/embed/")
  );
}

export function getYouTubeId(url: string): string | null {
  if (!url) return null;

  const patterns = [
    /youtube\.com\/watch\?v=([^&]+)/,
    /youtu\.be\/([^?&]+)/,
    /youtube\.com\/embed\/([^?&]+)/,
    /youtube\.com\/shorts\/([^?&]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const videoId = getYouTubeId(url);
  if (!videoId) return null;
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1`;
}

export function getYouTubeThumbnailUrl(url: string): string | null {
  const videoId = getYouTubeId(url);
  if (!videoId) return null;
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeVideoId(url: string): string | null {
  return getYouTubeId(url);
}

export type VideoSourceType = "upload" | "youtube";

export function getVideoSourceType(videoUrl: string | undefined | null): VideoSourceType {
  if (!videoUrl) return "upload";
  return isYouTubeUrl(videoUrl) ? "youtube" : "upload";
}
