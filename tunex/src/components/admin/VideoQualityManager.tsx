"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Plus,
  Trash2,
  Play,
  CheckCircle2,
} from "lucide-react";
import type { SongVideoSource } from "@/lib/playerStore";

const QUALITY_OPTIONS = [
  { value: "144p", label: "144p" },
  { value: "240p", label: "240p" },
  { value: "360p", label: "360p" },
  { value: "480p", label: "480p" },
  { value: "720p", label: "720p HD" },
  { value: "1080p", label: "1080p Full HD" },
  { value: "1440p", label: "1440p 2K" },
  { value: "2160p", label: "2160p 4K" },
];

type VideoQualityManagerProps = {
  songId?: string | null;
  onQualitiesChange?: (qualities: SongVideoSource[]) => void;
  readonly?: boolean;
  value?: SongVideoSource[];
  onChange?: (qualities: SongVideoSource[]) => void;
};

export function VideoQualityManager({
  songId,
  onQualitiesChange,
  readonly = false,
  value,
  onChange,
}: VideoQualityManagerProps) {
  const [qualities, setQualities] = useState<SongVideoSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const { toast } = useToast();

  const isControlled = Array.isArray(value);
  const currentQualities = isControlled ? value : qualities;

  const updateQualities = useCallback((next: SongVideoSource[]) => {
    if (!isControlled) {
      setQualities(next);
    }
    onChange?.(next);
    onQualitiesChange?.(next);
  }, [isControlled, onChange, onQualitiesChange]);

  useEffect(() => {
    if (!songId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetch(`/api/admin/video-sources?songId=${encodeURIComponent(songId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success) {
          const mapped: SongVideoSource[] = (data.sources || []).map((s: Record<string, unknown>) => ({
            id: String(s.id),
            song_id: String(s.song_id),
            quality: String(s.quality),
            video_url: String(s.video_url),
            cloudinary_public_id: s.cloudinary_public_id || null,
            format: s.format || null,
            width: s.width || null,
            height: s.height || null,
            bitrate: s.bitrate || null,
            is_default: Boolean(s.is_default),
            created_at: String(s.created_at),
            updated_at: String(s.updated_at),
          }));
          updateQualities(mapped);
        }
      })
      .catch((err) => console.error("Failed to load video sources:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [songId, updateQualities]);

  const handleAdd = async () => {
    if (readonly) return;
    const quality = window.prompt("Enter quality (e.g., 720p, 1080p, 2160p):");
    if (!quality || !quality.trim()) return;

    const normalized = quality.trim();
    if (!QUALITY_OPTIONS.some((q) => q.value === normalized)) {
      toast({
        title: "Invalid quality",
        description: "Allowed: 144p, 240p, 360p, 480p, 720p, 1080p, 1440p, 2160p",
        variant: "destructive",
      });
      return;
    }

    if (currentQualities.some((q) => q.quality === normalized)) {
      toast({
        title: "Duplicate quality",
        description: `${normalized} has already been added.`,
        variant: "destructive",
      });
      return;
    }

    const videoUrl = window.prompt("Enter video URL or Cloudinary URL:");
    if (!videoUrl || !videoUrl.trim()) {
      toast({
        title: "Video URL required",
        description: "Please provide a video URL.",
        variant: "destructive",
      });
      return;
    }

    setAdding(true);
    try {
      const body: Record<string, unknown> = { quality: normalized, video_url: videoUrl.trim() };
      if (songId) body.songId = songId;

      const res = await fetch("/api/admin/video-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to add video source");
      }

      const newSource: SongVideoSource = {
        id: data.data.id,
        song_id: data.data.song_id,
        quality: data.data.quality,
        video_url: data.data.video_url,
        cloudinary_public_id: data.data.cloudinary_public_id || null,
        format: data.data.format || null,
        width: data.data.width || null,
        height: data.data.height || null,
        bitrate: data.data.bitrate || null,
        is_default: data.data.is_default,
        created_at: data.data.created_at,
        updated_at: data.data.updated_at,
      };

      updateQualities([...currentQualities, newSource]);
      toast({ title: "Quality added", description: `${normalized} added successfully.` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add video source";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (id: string) => {
    if (readonly) return;
    if (!confirm("Remove this video quality?")) return;

    try {
      const res = await fetch(`/api/admin/video-sources/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to remove video source");
      }
      updateQualities(currentQualities.filter((q) => q.id !== id));
      toast({ title: "Removed", description: "Video quality removed." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove video source";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const handleSetDefault = async (id: string) => {
    if (readonly) return;
    try {
      const res = await fetch(`/api/admin/video-sources/${id}/default`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setDefault" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to set default");
      }
      updateQualities(currentQualities.map((q) => ({ ...q, is_default: q.id === id })));
      toast({ title: "Default updated", description: "Default quality changed." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to set default";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const handlePreview = (url: string) => {
    if (typeof window !== "undefined") {
      window.open(url, "_blank");
    }
  };

  if (readonly && currentQualities.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4 rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
          <Play className="size-5 text-tx-heading" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-tx-heading">Video Quality</h2>
          <p className="text-xs text-violet-300/70">
            Add multiple video qualities. One must be default.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-violet-400/50">Loading video sources...</p>
      ) : (
        <div className="space-y-3">
          {currentQualities.map((q) => (
            <div
              key={q.id}
              className="flex flex-col gap-3 rounded-lg border border-violet-500/10 bg-violet-950/20 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-tx-primary">{q.quality}</p>
                  {q.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      <CheckCircle2 className="size-3" />
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-violet-400/70">{q.video_url}</p>
                {q.format && (
                  <p className="text-[10px] text-violet-400/50">
                    {q.format} {q.width && q.height && `${q.width}x${q.height}`}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePreview(q.video_url)}
                  className="text-violet-200/80 hover:text-tx-hover"
                >
                  <Play className="mr-1.5 size-3.5" />
                  Preview
                </Button>
                {!q.is_default && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSetDefault(q.id)}
                    className="text-violet-200/80 hover:text-tx-hover"
                  >
                    <CheckCircle2 className="mr-1.5 size-3.5" />
                    Default
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemove(q.id)}
                  className="text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}

          {!readonly && (
            <Button
              type="button"
              variant="outline"
              onClick={handleAdd}
              disabled={adding}
              className="w-full border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
            >
              <Plus className="mr-2 size-4" />
              {adding ? "Adding..." : "Add Video Quality"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
