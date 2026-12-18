"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createVideoSong } from "../../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Upload, X, Loader2, Video, ImageIcon } from "lucide-react";
import { ArtistSelector } from "@/components/admin/ArtistSelector";

const GENRES = [
  "Pop", "Rock", "Hip Hop", "Rap", "R&B", "Soul", "Jazz", "Blues",
  "Classical", "Country", "Folk", "Indie", "Alternative", "Metal", "Punk",
  "Reggae", "Ska", "Gospel", "Latin", "Electronic", "EDM", "House",
  "Deep House", "Tech House", "Progressive House", "Techno", "Trance",
  "Dubstep", "Drum & Bass", "Hardstyle", "Chillout", "Synthwave",
  "Vaporwave", "Electropop", "Dancehall", "Reggaeton", "Bachata", "Cumbia",
  "Afrobeats", "Amapiano", "Highlife", "Mandopop", "Cantopop", "Bhangra",
  "Ghazal", "Qawwali", "Bhajan", "Rabindra", "Sangeet", "Other",
];

export default function AdminAddVideoSongPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customGenre, setCustomGenre] = useState("");

  const videoRef = useRef<HTMLInputElement>(null);
  const thumbnailRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: "",
    artist: "",
    album: "",
    genre: "",
    duration: "",
    lyrics: "",
    status: "active",
  });

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateVideo = (file: File): string | null => {
    const allowed = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];
    if (!allowed.includes(file.type)) {
      return `Invalid video format: ${file.type}. Allowed: MP4, WEBM, OGG`;
    }
    if (file.size > 500 * 1024 * 1024) {
      return `Video file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 500MB`;
    }
    return null;
  };

  const validateImage = (file: File): string | null => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return `Invalid image format: ${file.type}. Allowed: JPG, PNG, WEBP, GIF`;
    }
    if (file.size > 10 * 1024 * 1024) {
      return `Image file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum: 10MB`;
    }
    return null;
  };

  const handleVideoChange = (file: File | null) => {
    if (!file) return;
    const error = validateVideo(file);
    if (error) {
      setErrors((prev) => ({ ...prev, video: error }));
      return;
    }
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.video;
      return next;
    });
  };

  const handleThumbnailChange = (file: File | null) => {
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      setErrors((prev) => ({ ...prev, thumbnail: error }));
      return;
    }
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnailFile(file);
    setThumbnailPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.thumbnail;
      return next;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.artist.trim()) newErrors.artist = "Artist is required";
    if (!formData.genre) {
      newErrors.genre = "Genre is required";
    } else if (formData.genre === "Other" && !customGenre.trim()) {
      newErrors.genre = "Please enter a custom genre";
    }
    if (!videoFile) newErrors.video = "Video file is required";
    if (!thumbnailFile) newErrors.thumbnail = "Thumbnail is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const formDataPayload = new FormData();
      formDataPayload.append("title", formData.title.trim());
      formDataPayload.append("artist", formData.artist.trim());
      if (formData.album.trim()) formDataPayload.append("album", formData.album.trim());
      formDataPayload.append("genre", formData.genre === "Other" ? customGenre.trim() : formData.genre);
      if (formData.duration) formDataPayload.append("duration", formData.duration);
      if (formData.lyrics.trim()) formDataPayload.append("lyrics", formData.lyrics.trim());
      formDataPayload.append("status", formData.status);

      if (thumbnailFile) formDataPayload.append("thumbnailFile", thumbnailFile);
      if (videoFile) formDataPayload.append("videoFile", videoFile);

      const result = await createVideoSong(formDataPayload);

      if (!result.success) {
        throw new Error(result.error || "Failed to create video song");
      }

      toast({
        title: "Video Song Published!",
        description: "The video song has been successfully published.",
      });

      router.push("/admin/video-music");
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: "Upload Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.back()}
          className="text-violet-300/70 hover:text-tx-hover"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-tx-heading">Add Video Song</h1>
          <p className="text-violet-300/70">Publish a new video song to the TuneX library</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
              <Video className="size-5 text-tx-heading" />
            </div>
            <h2 className="text-xl font-semibold text-tx-heading">Basic Information</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-violet-200/90">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Enter title"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
              {errors.title && <p className="text-xs text-cyan-400">{errors.title}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="artist" className="text-violet-200/90">Artist *</Label>
              <ArtistSelector
                value={formData.artist}
                onValueChange={(id, name) => updateField("artist", name)}
                required
                placeholder="Select an artist"
                error={errors.artist}
              />
              {errors.artist && <p className="text-xs text-cyan-400">{errors.artist}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="album" className="text-violet-200/90">Album</Label>
              <Input
                id="album"
                value={formData.album}
                onChange={(e) => updateField("album", e.target.value)}
                placeholder="Album name"
                className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="genre" className="text-[#06B6D4]">Genre *</Label>
              <Select
                value={formData.genre}
                onValueChange={(value) => {
                  updateField("genre", value);
                  if (value !== "Other") {
                    setCustomGenre("");
                  }
                }}
              >
                <SelectTrigger className="h-12 w-full border bg-[#111A32] text-[#B8C4D9] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 border-[#263451]/40">
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent className="bg-[#111A32] border-[#263451]/40 text-[#B8C4D9]">
                  {GENRES.map((g) => (
                    <SelectItem key={g} value={g} className="text-[#B8C4D9]">{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.genre === "Other" && (
                <div className="mt-3">
                  <Label htmlFor="custom-genre" className="text-[#06B6D4]">Enter your genre</Label>
                  <Input
                    id="custom-genre"
                    type="text"
                    value={customGenre}
                    onChange={(e) => setCustomGenre(e.target.value)}
                    placeholder="Type your genre..."
                    className={`h-12 rounded-xl border bg-[#111A32] px-4 text-sm text-[#B8C4D9] outline-none transition placeholder:text-[#8291AA] focus:border-[#06B6D4]/60 focus:ring-[#06B6D4]/10 ${
                      errors.genre ? "border-[#06B6D4]/50" : "border-[#263451]/40"
                    }`}
                  />
                </div>
              )}
              {errors.genre && <p className="text-xs text-[#06B6D4]">{errors.genre}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration" className="text-violet-200/90">Duration (seconds)</Label>
              <Input
                id="duration"
                type="number"
                value={formData.duration}
                onChange={(e) => updateField("duration", e.target.value)}
                placeholder="e.g. 240"
                className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status" className="text-violet-200/90">Status</Label>
              <Select value={formData.status} onValueChange={(value) => updateField("status", value)}>
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111A32] border-violet-500/20">
                  <SelectItem value="active" className="text-tx-primary">Active</SelectItem>
                  <SelectItem value="inactive" className="text-tx-primary">Inactive</SelectItem>
                  <SelectItem value="draft" className="text-tx-primary">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Lyrics */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
              <Video className="size-5 text-tx-heading" />
            </div>
            <h2 className="text-xl font-semibold text-tx-heading">Lyrics</h2>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lyrics" className="text-violet-200/90">Lyrics</Label>
            <Textarea
              id="lyrics"
              value={formData.lyrics}
              onChange={(e) => updateField("lyrics", e.target.value)}
              placeholder="Enter lyrics..."
              rows={6}
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
            />
          </div>
        </div>

        {/* Video Upload */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
              <Video className="size-5 text-tx-heading" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-tx-heading">Video File *</h2>
              <p className="text-xs text-violet-300/70">MP4, WEBM, OGG (Max 500MB)</p>
            </div>
          </div>

          <div
            onClick={() => videoRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-violet-500/20 bg-violet-950/40 p-6 transition-all hover:border-purple-500/50"
          >
            <input
              ref={videoRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime"
              onChange={(e) => handleVideoChange(e.target.files?.[0] || null)}
              className="hidden"
            />

            {videoFile ? (
              <div className="flex items-center gap-4">
                <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
                  <Video className="size-6 text-tx-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-tx-primary">{videoFile.name}</p>
                  <p className="text-xs text-violet-300/70">{(videoFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    setVideoFile(null);
                    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
                    setVideoPreviewUrl(null);
                  }}
                  className="text-violet-300/70 hover:text-tx-hover"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-4">
                <Upload className="size-8 text-violet-300/70" />
                <p className="text-sm text-violet-200/90">Click to upload video file</p>
              </div>
            )}
          </div>
          {errors.video && <p className="mt-2 text-xs text-cyan-400">{errors.video}</p>}
        </div>

        {/* Thumbnail Upload */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
              <ImageIcon className="size-5 text-tx-heading" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-tx-heading">Thumbnail *</h2>
              <p className="text-xs text-violet-300/70">JPG, PNG, WEBP, GIF (Max 10MB)</p>
            </div>
          </div>

          <div
            onClick={() => thumbnailRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-violet-500/20 bg-violet-950/40 p-6 transition-all hover:border-purple-500/50"
          >
            <input
              ref={thumbnailRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => handleThumbnailChange(e.target.files?.[0] || null)}
              className="hidden"
            />

            {thumbnailFile ? (
              <div className="flex items-center gap-4">
                <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
                  <ImageIcon className="size-6 text-tx-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-tx-primary">{thumbnailFile.name}</p>
                  <p className="text-xs text-violet-300/70">{(thumbnailFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    setThumbnailFile(null);
                    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
                    setThumbnailPreviewUrl(null);
                  }}
                  className="text-violet-300/70 hover:text-tx-hover"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-4">
                <Upload className="size-8 text-violet-300/70" />
                <p className="text-sm text-violet-200/90">Click to upload thumbnail</p>
              </div>
            )}
          </div>
          {errors.thumbnail && <p className="mt-2 text-xs text-cyan-400">{errors.thumbnail}</p>}
        </div>

        {/* Submit */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
          >
            <ArrowLeft className="mr-2 size-4" />
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Upload className="mr-2 size-4" />
                Publish Video Song
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
