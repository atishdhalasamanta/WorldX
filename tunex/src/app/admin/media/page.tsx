"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Music,
  ImageIcon,
  Play,
  Pause,
  Search,
  RefreshCw,
  Eye,
  ShieldCheck,
  UploadCloud,
  Copy,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { PageHeader } from "@/components/ui/page-header";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { SafeImage } from "@/components/ui/SafeImage";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MediaAsset {
  id: string;
  title: string;
  artist: string;
  entityType: "song" | "artist" | "album";
  audioUrl?: string | null;
  coverUrl?: string | null;
  videoUrl?: string | null;
  duration?: number | null;
  isCoverMissing: boolean;
  isAudioMissing: boolean;
  isBroken: boolean;
}

export default function MediaAssetManagerPage() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "audio" | "covers" | "missing_covers" | "broken">("all");
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [activeAudioElement, setActiveAudioElement] = useState<HTMLAudioElement | null>(null);

  // Replacement dialog state
  const [replaceDialogOpen, setReplaceDialogOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);
  const [replacementField, setReplacementField] = useState<"cover_url" | "audio_url">("cover_url");
  const [replacementUrl, setReplacementUrl] = useState("");
  const [replacing, setReplacing] = useState(false);

  // Image preview dialog
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/songs?limit=250");
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.songs || data.data || [];

      const mapped: MediaAsset[] = list.map((item: Record<string, unknown>) => {
        const audioUrl = typeof item.audio_url === "string" ? item.audio_url.trim() : null;
        const coverUrl = typeof item.cover_url === "string" ? item.cover_url.trim() : null;
        const videoUrl = typeof item.video_url === "string" ? item.video_url.trim() : null;
        const duration = typeof item.duration === "number" ? item.duration : null;

        const isCoverMissing = !coverUrl || coverUrl === "" || coverUrl.includes("placeholder");
        const isAudioMissing = !audioUrl || audioUrl === "";
        const isBroken = isAudioMissing || (Boolean(audioUrl) && !audioUrl?.startsWith("http"));

        return {
          id: String(item.id),
          title: String(item.title || "Untitled"),
          artist: String(item.artist || "Unknown Artist"),
          entityType: "song",
          audioUrl,
          coverUrl,
          videoUrl,
          duration,
          isCoverMissing,
          isAudioMissing,
          isBroken,
        };
      });

      setAssets(mapped);
    } catch {
      toast.error("Failed to load media assets from catalogue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAssets();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAssets]);

  useEffect(() => {
    return () => {
      if (activeAudioElement) {
        activeAudioElement.pause();
      }
    };
  }, [activeAudioElement]);

  const handleTogglePlay = (id: string, url: string) => {
    if (playingAudioId === id) {
      activeAudioElement?.pause();
      setPlayingAudioId(null);
    } else {
      if (activeAudioElement) activeAudioElement.pause();
      const audio = new Audio(url);
      audio.play().catch(() => toast.error("Could not play audio stream"));
      audio.onended = () => setPlayingAudioId(null);
      setActiveAudioElement(audio);
      setPlayingAudioId(id);
    }
  };

  const handleOpenReplace = (asset: MediaAsset, field: "cover_url" | "audio_url") => {
    setSelectedAsset(asset);
    setReplacementField(field);
    setReplacementUrl("");
    setReplaceDialogOpen(true);
  };

  const handleExecuteReplace = async () => {
    if (!selectedAsset || !replacementUrl.trim()) {
      toast.error("Please provide or upload a valid replacement URL");
      return;
    }

    setReplacing(true);
    try {
      const res = await fetch("/api/admin/media/replace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityId: selectedAsset.id,
          entityType: selectedAsset.entityType,
          field: replacementField,
          newUrl: replacementUrl.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("Media asset replaced safely without deleting Cloudinary history");
        setReplaceDialogOpen(false);
        fetchAssets();
      } else {
        toast.error(data.error || "Failed to replace media asset");
      }
    } catch {
      toast.error("Network error while replacing media asset");
    } finally {
      setReplacing(false);
    }
  };

  // Filtered list
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        asset.title.toLowerCase().includes(search.toLowerCase()) ||
        asset.artist.toLowerCase().includes(search.toLowerCase());

      if (!matchesSearch) return false;

      switch (filterType) {
        case "audio":
          return Boolean(asset.audioUrl);
        case "covers":
          return Boolean(asset.coverUrl) && !asset.isCoverMissing;
        case "missing_covers":
          return asset.isCoverMissing;
        case "broken":
          return asset.isBroken;
        default:
          return true;
      }
    });
  }, [assets, search, filterType]);

  const missingCoversCount = assets.filter((a) => a.isCoverMissing).length;
  const brokenCount = assets.filter((a) => a.isBroken).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Asset Manager"
        description="Inspect Cloudinary audio bitrates, artwork dimensions, and broken URL pipelines. Safely replace media files without deleting assets automatically."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Media Assets" },
        ]}
        badge="CLOUDINARY PIPELINE"
        badgeVariant="neon"
        actions={
          <Button
            onClick={fetchAssets}
            disabled={loading}
            size="sm"
            className="gap-2 border border-violet-500/30 bg-[#17152e] hover:bg-violet-500/15 text-slate-100 text-xs font-semibold rounded-xl"
          >
            <RefreshCw className={cn("size-3.5 text-cyan-400", loading && "animate-spin")} />
            <span>Scan Assets</span>
          </Button>
        }
      />

      {/* Safety Notice Banner */}
      <div className="p-4 rounded-2xl border border-cyan-500/20 bg-cyan-950/20 flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <ShieldCheck className="size-5 text-cyan-400 shrink-0" />
          <p className="text-violet-200/80 leading-relaxed">
            <strong className="text-cyan-300">Safe Replacement Policy:</strong> Cloudinary assets are never deleted automatically. Replacing an audio stream or artwork links the new verified CDN hash while preserving version audit trails.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {missingCoversCount > 0 && (
            <Badge variant="warning" className="font-mono text-[10px]">
              {missingCoversCount} MISSING COVERS
            </Badge>
          )}
          {brokenCount > 0 && (
            <Badge variant="destructive" className="font-mono text-[10px]">
              {brokenCount} BROKEN
            </Badge>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl">
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: "all", label: "All Assets" },
              { id: "audio", label: "Audio Streams" },
              { id: "covers", label: "Covers & Art" },
              { id: "missing_covers", label: `Missing Covers (${missingCoversCount})` },
              { id: "broken", label: `Broken Assets (${brokenCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all select-none",
                filterType === tab.id
                  ? "bg-gradient-to-r from-violet-600/80 to-indigo-600/80 text-white shadow-sm border border-cyan-400/30"
                  : "text-violet-300/70 hover:text-white hover:bg-violet-500/10"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-violet-400/60" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, artist..."
            className="pl-8 h-9 text-xs bg-[#090b18]/70 border-violet-500/25 text-violet-100 placeholder:text-violet-400/40"
          />
        </div>
      </div>

      {/* Assets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl bg-violet-500/10" />
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-violet-500/20 bg-[#111A32]/40 p-6 space-y-2">
          <Music className="size-8 text-violet-400/50 mx-auto" />
          <p className="text-sm font-semibold text-slate-200">No media assets match your filters</p>
          <p className="text-xs text-violet-300/50">Try switching your filter or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((asset) => (
            <Card
              key={asset.id}
              className={cn(
                "border-violet-500/20 bg-[#111A32]/85 backdrop-blur-xl transition-all duration-200 hover:border-violet-500/40",
                asset.isBroken && "border-rose-500/40 bg-rose-950/10",
                asset.isCoverMissing && !asset.isBroken && "border-amber-500/30 bg-amber-950/10"
              )}
            >
              <CardContent className="p-4 space-y-3.5">
                <div className="flex items-start gap-3">
                  {/* Cover Preview with Aspect Ratio */}
                  <div className="w-16 shrink-0 overflow-hidden rounded-xl border border-violet-500/25 bg-[#090b18]">
                    <AspectRatio ratio={1}>
                      {asset.coverUrl ? (
                        <SafeImage
                          src={asset.coverUrl}
                          alt={asset.title}
                          fill
                          className="size-full object-cover cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => setPreviewImage({ url: asset.coverUrl!, title: asset.title })}
                        />
                      ) : (
                        <div className="size-full grid place-items-center bg-violet-950/40 text-violet-400/50">
                          <ImageIcon className="size-6" />
                        </div>
                      )}
                    </AspectRatio>
                  </div>

                  {/* Title & Artist */}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-100 truncate">{asset.title}</h3>
                    <p className="text-xs text-violet-300/70 truncate">{asset.artist}</p>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {asset.isCoverMissing ? (
                        <Badge variant="warning" className="text-[9px] font-mono px-1.5 py-0">
                          MISSING ART
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[9px] font-mono px-1.5 py-0 text-cyan-300">
                          ARTWORK ✓
                        </Badge>
                      )}

                      {asset.isAudioMissing ? (
                        <Badge variant="destructive" className="text-[9px] font-mono px-1.5 py-0">
                          NO AUDIO
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[9px] font-mono px-1.5 py-0 text-emerald-300">
                          STREAM ✓
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-violet-500/10 text-xs">
                  <div className="flex items-center gap-1.5">
                    {asset.audioUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTogglePlay(asset.id, asset.audioUrl!)}
                        className="h-7 px-2 text-xs text-cyan-300 hover:text-cyan-100 hover:bg-violet-500/15"
                      >
                        {playingAudioId === asset.id ? (
                          <>
                            <Pause className="size-3 mr-1 text-cyan-400" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3 mr-1 text-cyan-400" />
                            <span>Preview</span>
                          </>
                        )}
                      </Button>
                    )}

                    {asset.coverUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPreviewImage({ url: asset.coverUrl!, title: asset.title })}
                        className="h-7 px-2 text-xs text-violet-300 hover:text-white hover:bg-violet-500/15"
                      >
                        <Eye className="size-3 mr-1" />
                        <span>Art</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenReplace(asset, "cover_url")}
                      className="h-7 px-2 text-[11px] border-violet-500/25 bg-[#090b18] text-violet-200 hover:bg-violet-500/15 hover:text-cyan-300"
                    >
                      <UploadCloud className="size-3 mr-1 text-cyan-400" />
                      <span>Replace Art</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Safe Media Replacement Dialog */}
      <Dialog open={replaceDialogOpen} onOpenChange={setReplaceDialogOpen}>
        <DialogContent className="border-violet-500/25 bg-[#111A32]/95 backdrop-blur-2xl text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <UploadCloud className="size-5 text-cyan-400" />
              <span>Safe Media Replacement</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-violet-300/70">
              Update {replacementField === "cover_url" ? "cover artwork" : "audio stream"} for{" "}
              <strong className="text-white">{selectedAsset?.title}</strong>. Cloudinary files are preserved.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-violet-200">New Media URL or CDN Hash</span>
              <Input
                value={replacementUrl}
                onChange={(e) => setReplacementUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/... or paste image URL"
                className="text-xs bg-[#090b18]/70 border-violet-500/25 text-violet-100"
              />
            </div>

            <p className="text-[11px] text-violet-300/60 leading-relaxed p-2.5 rounded-xl bg-[#090b18]/50 border border-violet-500/15">
              💡 Pasting a verified Cloudinary asset URL safely attaches the optimized media to this catalogue record and records an audit log.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              variant="ghost"
              onClick={() => setReplaceDialogOpen(false)}
              disabled={replacing}
              className="text-xs border-violet-500/20 text-violet-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleExecuteReplace}
              disabled={replacing || !replacementUrl.trim()}
              className="text-xs font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 text-white"
            >
              {replacing ? <Spinner size="sm" /> : "Apply Safe Replacement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Modal */}
      <Dialog open={Boolean(previewImage)} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="border-violet-500/25 bg-[#111A32]/95 backdrop-blur-2xl text-slate-100 max-w-lg p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-slate-100">{previewImage?.title}</DialogTitle>
            <DialogDescription className="text-xs text-cyan-400 font-mono truncate max-w-sm">
              {previewImage?.url}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl overflow-hidden border border-violet-500/25 bg-black my-2">
            {previewImage && (
              <AspectRatio ratio={1}>
                <SafeImage src={previewImage.url} alt={previewImage.title} fill className="size-full object-contain" />
              </AspectRatio>
            )}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => {
                if (previewImage) {
                  navigator.clipboard.writeText(previewImage.url);
                  toast.success("Image URL copied to clipboard");
                }
              }}
              className="text-xs gap-1.5 border border-violet-500/30 bg-[#17152e] text-cyan-300"
            >
              <Copy className="size-3.5" />
              <span>Copy URL</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
