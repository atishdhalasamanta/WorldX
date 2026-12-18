"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createAlbum } from "../../actions";
import { ArtistSelector } from "@/components/admin/ArtistSelector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, Upload, X, Loader2, Disc3 } from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";

export default function AdminAddAlbumPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const coverRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    artistId: "",
    artistName: "",
    releaseDate: "",
    description: "",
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

  const validateImage = (file: File): string | null => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      return `Invalid image format: ${file.type}`;
    }
    if (file.size > 10 * 1024 * 1024) {
      return `Image file too large: ${(file.size / 1024 / 1024).toFixed(1)}MB`;
    }
    return null;
  };

  const handleCoverChange = (file: File | null) => {
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      setErrors((prev) => ({ ...prev, cover: error }));
      return;
    }
    if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    setCoverFile(file);
    setCoverPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "Album name is required";
    if (!formData.artistName.trim()) newErrors.artistName = "Artist name is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const formDataPayload = new FormData();
      formDataPayload.append("name", formData.name.trim());
      if (formData.artistId) formDataPayload.append("artistId", formData.artistId);
      formDataPayload.append("artistName", formData.artistName.trim());
      if (formData.releaseDate) formDataPayload.append("releaseDate", formData.releaseDate);
      if (formData.description.trim()) formDataPayload.append("description", formData.description.trim());

      if (coverFile) {
        formDataPayload.append("coverFile", coverFile);
      } else if (coverUrl.trim()) {
        formDataPayload.append("coverUrl", coverUrl.trim());
      }

      const result = await createAlbum(formDataPayload);

      if (!result.success) {
        throw new Error(result.error || "Failed to create album");
      }

      toast({
        title: "Album Added!",
        description: "The album has been successfully added.",
      });

      router.push("/admin/albums");
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: "Error",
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
          <h1 className="text-3xl font-bold text-tx-heading">Add Album</h1>
          <p className="text-violet-300/70">Add a new album to the TuneX library</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500">
              <Disc3 className="size-5 text-tx-heading" />
            </div>
            <h2 className="text-xl font-semibold text-tx-heading">Album Information</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-violet-200/90">Album Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Enter album name"
                className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
              />
              {errors.name && <p className="text-xs text-cyan-400">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="artistId" className="text-violet-200/90">Artist *</Label>
              <ArtistSelector
                value={formData.artistId}
                onValueChange={(id, name) => {
                  updateField("artistId", id || "");
                  updateField("artistName", name);
                }}
                required
                placeholder="Select an artist"
                error={errors.artistName}
              />
              {errors.artistName && <p className="text-xs text-cyan-400">{errors.artistName}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="releaseDate" className="text-violet-200/90">Release Date</Label>
              <Input
                id="releaseDate"
                type="date"
                value={formData.releaseDate}
                onChange={(e) => updateField("releaseDate", e.target.value)}
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description" className="text-violet-200/90">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Album description..."
                rows={3}
                className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="cover" className="text-violet-200/90">Cover Image</Label>
              <div className="space-y-3">
                <div
                  onClick={() => !coverFile && coverRef.current?.click()}
                  className={`cursor-pointer rounded-xl border-2 border-dashed border-violet-500/20 bg-violet-950/40 p-4 transition-all hover:border-purple-500/50 ${coverPreviewUrl && !coverFile ? "border-transparent" : ""}`}
                >
                  <input
                    ref={coverRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      setCoverUrl("");
                      handleCoverChange(e.target.files?.[0] || null);
                    }}
                    className="hidden"
                  />

                  {coverFile ? (
                    <div className="flex items-center gap-4">
                      <div className="relative size-16 overflow-hidden rounded-xl">
                        <MediaImage src={coverPreviewUrl!} alt="Cover preview" aspectRatio="square" fallbackType="album" className="border-0" unoptimized={coverPreviewUrl?.startsWith('blob:')} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-tx-metadata">{coverFile.name}</p>
                        <p className="text-xs text-violet-300/70">{(coverFile.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCoverFile(null);
                          if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
                          setCoverPreviewUrl(null);
                        }}
                        className="text-violet-300/70 hover:text-tx-hover"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-3 text-center">
                      <Upload className="size-6 text-violet-300/70" />
                      <p className="text-sm text-violet-200/90">Click to upload cover image file</p>
                      <p className="text-xs text-violet-400/50">JPG, PNG, WEBP, GIF up to 5MB</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-px bg-violet-500/20" />
                  <span className="text-xs text-violet-400/50">OR ENTER IMAGE URL</span>
                  <div className="flex-1 h-px bg-violet-500/20" />
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="url"
                      value={coverUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCoverUrl(val);
                        if (val.trim()) {
                          if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
                            URL.revokeObjectURL(coverPreviewUrl);
                          }
                          setCoverFile(null);
                          setCoverPreviewUrl(val.trim());
                        } else if (!coverFile) {
                          setCoverPreviewUrl(null);
                        }
                      }}
                      placeholder="https://example.com/album-cover.jpg"
                      className="bg-violet-950/40 border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50 pr-9"
                    />
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setCoverUrl("");
                          if (!coverFile) setCoverPreviewUrl(null);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-violet-400 hover:text-violet-200"
                        title="Clear URL"
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </div>
                </div>

                {coverUrl && coverPreviewUrl && !coverFile && (
                  <div className="relative aspect-video max-w-xs mx-auto overflow-hidden rounded-xl border border-violet-500/20">
                    <MediaImage src={coverPreviewUrl} alt="Cover URL preview" aspectRatio="video" fallbackType="album" className="border-0" />
                  </div>
                )}
              </div>
              {errors.cover && <p className="mt-2 text-xs text-cyan-400">{errors.cover}</p>}
            </div>
          </div>
        </div>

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
                Adding...
              </>
            ) : (
              <>
                <Upload className="mr-2 size-4" />
                Add Album
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
