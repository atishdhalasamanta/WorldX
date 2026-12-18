"use client";

import { useState } from "react";
import { toast } from "sonner";

export type DownloadChoice = "audio" | "video";

export type DownloadTarget = {
  url: string;
  filename: string;
  kind: DownloadChoice;
};

export type DownloadOptions = {
  audio?: string | null | undefined;
  video?: string | null | undefined;
  title: string;
  artist: string;
};

function safeFilenamePart(value: string): string {
  return value
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function pickExtension(url: string, kind: DownloadChoice): string {
  try {
    const u = new URL(url);
    const pathname = u.pathname;
    const lastDot = pathname.lastIndexOf(".");
    if (lastDot !== -1) {
      const ext = pathname.substring(lastDot + 1).toLowerCase();
      if (ext.length >= 2 && ext.length <= 5) return ext;
    }
  } catch {
    // ignore
  }
  return kind === "video" ? "mp4" : "mp3";
}

function buildFilename(title: string, artist: string, kind: DownloadChoice, ext: string): string {
  const base = safeFilenamePart(`${title} - ${artist}`);
  return `${base || "tunex-track"}.${ext}`;
}

async function triggerBrowserDownload(target: DownloadTarget): Promise<void> {
  // Try fetch + blob for same-origin/CORS-friendly URLs first.
  try {
    const res = await fetch(target.url, { mode: "cors" });
    if (res.ok) {
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = target.filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return;
    }
  } catch {
    // Fall through to direct anchor click.
  }

  // Fallback: use a direct anchor (works for same-origin or when CORS is open).
  const a = document.createElement("a");
  a.href = target.url;
  a.download = target.filename;
  a.rel = "noopener";
  a.target = "_self";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function useSongDownloader() {
  const [isDownloading, setIsDownloading] = useState<"audio" | "video" | null>(null);

  const buildTarget = (options: DownloadOptions, kind: DownloadChoice): DownloadTarget | null => {
    const url = kind === "video" ? options.video : options.audio;
    if (!url) return null;
    const ext = pickExtension(url, kind);
    return {
      url,
      kind,
      filename: buildFilename(options.title, options.artist, kind, ext),
    };
  };

  const download = async (options: DownloadOptions, kind: DownloadChoice): Promise<boolean> => {
    const target = buildTarget(options, kind);
    if (!target) {
      toast.error(`No ${kind} available to download`);
      return false;
    }

    setIsDownloading(kind);
    try {
      await triggerBrowserDownload(target);
      toast.success(`Downloading ${kind}...`, {
        description: target.filename,
      });
      return true;
    } catch (err) {
      console.error("[tunex] download failed", err);
      toast.error("Download failed", {
        description: "Your browser blocked the download or the file is unavailable.",
      });
      return false;
    } finally {
      setIsDownloading(null);
    }
  };

  return { isDownloading, download, buildTarget };
}
