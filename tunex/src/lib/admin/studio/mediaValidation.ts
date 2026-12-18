export interface MediaValidationResult {
  valid: boolean;
  duration?: number;
  error?: string;
}

export async function validateAudioUrl(url: string): Promise<MediaValidationResult> {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false, error: "URL is empty" };

  try {
    new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return { valid: false, error: "URL must start with http:// or https://" };
  }

  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";

    let settled = false;
    const cleanup = () => {
      if (!settled) {
        settled = true;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
    };

    const timeout = setTimeout(() => {
      cleanup();
      resolve({ valid: false, error: "Audio validation timed out" });
    }, 20000);

    const handleLoadedMetadata = () => {
      clearTimeout(timeout);
      settled = true;
      const dur = audio.duration;
      if (Number.isFinite(dur) && dur > 0) {
        resolve({ valid: true, duration: Math.floor(dur) });
      } else {
        resolve({ valid: false, error: "Duration could not be detected" });
      }
      cleanup();
    };

    const handleError = () => {
      clearTimeout(timeout);
      settled = true;
      let msg = "This audio URL could not be loaded.";
      if (audio.error) {
        switch (audio.error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            msg = "Audio loading was aborted.";
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            msg = "Network error while loading audio.";
            break;
          case MediaError.MEDIA_ERR_DECODE:
            msg = "Audio decoding failed. Unsupported format or corrupt file.";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            msg = "The server does not allow browser playback, or the format is not supported.";
            break;
        }
      }
      cleanup();
      resolve({ valid: false, error: msg });
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata, { once: true });
    audio.addEventListener("error", handleError, { once: true });
    audio.src = trimmed;
    audio.load();
  });
}

export async function validateImageUrl(url: string): Promise<{ valid: boolean; error?: string }> {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false, error: "URL is empty" };

  try {
    new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return { valid: false, error: "URL must start with http:// or https://" };
  }

  return new Promise((resolve) => {
    const img = new window.Image();

    const timeout = setTimeout(() => {
      resolve({ valid: false, error: "Image loading timed out" });
    }, 20000);

    img.onload = () => {
      clearTimeout(timeout);
      resolve({ valid: true });
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve({ valid: false, error: "Unable to load this image URL" });
    };

    img.src = trimmed;
  });
}

export async function validateVideoUrl(url: string): Promise<MediaValidationResult> {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false, error: "URL is empty" };

  try {
    new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return { valid: false, error: "URL must start with http:// or https://" };
  }

  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.crossOrigin = "anonymous";

    let settled = false;
    const cleanup = () => {
      if (!settled) {
        settled = true;
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };

    const timeout = setTimeout(() => {
      cleanup();
      resolve({ valid: false, error: "Video validation timed out" });
    }, 20000);

    const handleLoadedMetadata = () => {
      clearTimeout(timeout);
      settled = true;
      resolve({ valid: true });
      cleanup();
    };

    const handleError = () => {
      clearTimeout(timeout);
      settled = true;
      let msg = "This video URL could not be loaded.";
      if (video.error) {
        switch (video.error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            msg = "Video loading was aborted.";
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            msg = "Network error while loading video.";
            break;
          case MediaError.MEDIA_ERR_DECODE:
            msg = "Video decoding failed. Unsupported format or corrupt file.";
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            msg = "The server does not allow browser playback, or the format is not supported.";
            break;
        }
      }
      cleanup();
      resolve({ valid: false, error: msg });
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata, { once: true });
    video.addEventListener("error", handleError, { once: true });
    video.src = trimmed;
    video.load();
  });
}
