"use client";

import { useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import SafeImage from "@/components/ui/SafeImage";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Upload,
  Trash2,
  ImageIcon,
  Plus,
  AlertCircle,
  Link2,
  X,
  Loader2,
  Music2,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  createPlaylistWithFormData,
} from "@/app/admin/actions/playlists";
import { AdminPageHeader } from "@/app/admin/components/AdminPageHeader";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

interface FormErrors {
  [key: string]: string | undefined;
  title?: string;
  cover?: string;
  general?: string;
}

export default function CreatePlaylistPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    description: "",
    visibility: "public" as "public" | "private",
    published: false,
    is_active: true,
    is_official: true,
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [dragOver, setDragOver] = useState(false);

  const updateField = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateImage = (file: File | null): string | null => {
    if (!file) return null;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return `Invalid format: ${file.type}. Use JPG, PNG, WebP or GIF.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `Image too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max 10MB.`;
    }
    return null;
  };

  const handleFileSelect = useCallback((file: File | null) => {
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      setErrors((prev) => ({ ...prev, cover: error }));
      return;
    }
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setCoverUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
  }, [coverPreview]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = "";
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const removeCover = useCallback(() => {
    if (coverPreview && coverPreview.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(null);
    setCoverPreview(null);
    setCoverUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cover;
      return next;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [coverPreview]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.title.trim()) {
      newErrors.title = "Playlist title is required";
    } else if (form.title.trim().length < 2) {
      newErrors.title = "Title must be at least 2 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", form.title.trim());
      formData.append("slug", form.slug.trim());
      formData.append("description", form.description.trim());
      formData.append("visibility", form.visibility);
      formData.append("published", String(form.published));
      formData.append("is_active", String(form.is_active));
      formData.append("is_official", String(form.is_official));

      if (coverFile) {
        formData.append("coverFile", coverFile);
      } else if (coverUrl.trim()) {
        formData.append("coverUrl", coverUrl.trim());
      }

      const result = await createPlaylistWithFormData(formData);

      if (!result.success) {
        throw new Error(result.error || "Failed to create playlist");
      }

      toast.success("Playlist created successfully!");
      router.push("/admin/playlists");
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setErrors((prev) => ({ ...prev, general: message }));
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const coverDisplayUrl = coverPreview || coverUrl || undefined;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
        <AdminPageHeader
          title="PLAYLIST"
          description="Create New Playlist"
          breadcrumb={[
            { label: "Admin", href: "/admin/dashboard" },
            { label: "Playlists", href: "/admin/playlists" },
            { label: "Create Playlist" },
          ]}
          actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30"
            >
              <ArrowLeft className="mr-2 size-4" />
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-playlist-form"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700 shadow-lg shadow-violet-600/15"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="mr-2 size-4" />
                  Create Playlist
                </>
              )}
            </Button>
          </div>
        }
      />

      {errors.general && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          <AlertCircle className="size-4 shrink-0" />
          {errors.general}
        </motion.div>
      )}

      <form id="create-playlist-form" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start min-h-0">
          <div className="space-y-6 lg:sticky lg:top-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-violet-500/10">
                <h2 className="text-base font-semibold text-tx-heading">Live Preview</h2>
                <p className="text-xs text-violet-300/50 mt-0.5">How your playlist will appear</p>
              </div>
              <div className="p-4 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-hidden">
                <div className="rounded-xl border border-violet-500/10 bg-violet-950/20 overflow-hidden">
                  <div className="relative aspect-square overflow-hidden">
                    {coverDisplayUrl ? (
                      <SafeImage src={coverDisplayUrl} alt={form.title || "Playlist"} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-violet-900/40 to-cyan-900/20 flex items-center justify-center">
                        <Music2 className="size-16 text-violet-300/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-lg font-bold text-tx-heading truncate">{form.title || "Untitled Playlist"}</h3>
                      <p className="text-xs text-violet-200/70 mt-1 line-clamp-2">{form.description || "No description"}</p>
                      <div className="flex items-center gap-2 mt-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-tx-primary text-[10px]">
                          0 songs
                        </span>
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px]",
                          form.visibility === "public"
                            ? "bg-cyan-500/20 text-cyan-300"
                            : "bg-violet-500/20 text-violet-300"
                        )}>
                          {form.visibility === "public" ? "Public" : "Private"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-violet-500/10">
                <h2 className="text-base font-semibold text-tx-heading">Playlist Identity</h2>
                <p className="text-xs text-violet-300/50 mt-0.5">Cover image, name and description</p>
              </div>
              <div className="p-6 space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs text-violet-300/50 uppercase tracking-wider block">
                    Cover Image
                  </Label>
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => !coverPreview && fileInputRef.current?.click()}
                    className={cn(
                      "relative group cursor-pointer rounded-xl border-2 border-dashed transition-all duration-300 overflow-hidden",
                      dragOver ? "border-cyan-500/60 scale-[1.01]" : "border-violet-500/20 hover:border-violet-500/40",
                      errors.cover ? "border-red-500/50" : "",
                      coverPreview ? "border-transparent" : ""
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ALLOWED_IMAGE_TYPES.join(",")}
                      onChange={handleInputChange}
                      className="hidden"
                    />
                    {coverPreview ? (
                      <div className="relative aspect-video sm:aspect-[21/9]">
                        <SafeImage src={coverPreview} alt="Cover preview" fill className="object-cover" />
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2"
                          style={{ background: "rgba(5,3,5,0.6)" }}>
                          <Button type="button" variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                            <Upload className="size-3.5 mr-1.5" />
                            Change
                          </Button>
                          <Button type="button" variant="destructive" size="sm" onClick={(e) => { e.stopPropagation(); removeCover(); }}>
                            <Trash2 className="size-3.5 mr-1.5" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center p-8 text-center">
                        <div className="grid size-14 place-items-center rounded-2xl mb-3 bg-gradient-to-br from-violet-600/20 to-cyan-600/20 border border-violet-500/15">
                          <ImageIcon className="size-7 text-violet-400" />
                        </div>
                        <p className="text-sm font-medium text-violet-200 mb-1">Drop cover image here</p>
                        <p className="text-xs text-violet-400/60 mb-3">or click to browse</p>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-violet-500/10 text-violet-300 border border-violet-500/15">
                          <Plus className="size-3" />
                          Add Cover
                        </span>
                        <p className="text-[10px] text-violet-400/50 mt-2">JPG, PNG, WebP, GIF — Max 10MB</p>
                      </div>
                    )}
                  </div>
                  {errors.cover && (
                    <p className="flex items-center gap-1.5 text-xs text-red-400">
                      <AlertCircle className="size-3.5" />
                      {errors.cover}
                    </p>
                  )}
                  <div className="space-y-2">
                    <Label className="text-xs text-violet-300/50 uppercase tracking-wider block">Or use cover image URL</Label>
                    <div className="relative">
                      <Input
                        value={coverUrl}
                        onChange={(e) => {
                          setCoverUrl(e.target.value);
                          if (coverPreview && coverPreview.startsWith("blob:")) {
                            URL.revokeObjectURL(coverPreview);
                          }
                          setCoverFile(null);
                          setCoverPreview(e.target.value);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.cover;
                            return next;
                          });
                        }}
                        placeholder="https://example.com/cover-image.jpg"
                        className="h-10 pl-9 pr-4 rounded-lg border text-sm bg-violet-950/40 text-tx-primary border-violet-500/20 focus:border-cyan-500/50 focus:ring-cyan-500/10 placeholder:text-violet-300/50"
                      />
                      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-400" />
                    </div>
                    {coverUrl && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => {
                        setCoverUrl("");
                        if (coverPreview && coverPreview.startsWith("blob:")) {
                          URL.revokeObjectURL(coverPreview);
                        }
                        setCoverPreview(null);
                        setCoverFile(null);
                      }} className="text-xs text-violet-400 hover:text-cyan-400">
                        <X className="size-3 mr-1" />
                        Clear URL
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title" className="text-xs text-violet-300/50 uppercase tracking-wider block">
                    Playlist Title <span className="text-cyan-400">*</span>
                  </Label>
                  <Input
                    id="title"
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="My Awesome Playlist"
                    className={cn(
                      "bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500",
                      errors.title ? "border-red-500/50" : ""
                    )}
                  />
                  {errors.title && (
                    <p className="flex items-center gap-1.5 text-xs text-red-400">
                      <AlertCircle className="size-3.5" />
                      {errors.title}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug" className="text-xs text-violet-300/50 uppercase tracking-wider block">Slug</Label>
                  <Input
                    id="slug"
                    value={form.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="auto-generated-from-title"
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500 placeholder:text-violet-300/50"
                  />
                  <p className="text-xs text-violet-300/50">URL-friendly identifier. Leave blank to auto-generate.</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-xs text-violet-300/50 uppercase tracking-wider block">Description</Label>
                  <Textarea
                    id="description"
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Describe this playlist..."
                    rows={3}
                    className="bg-violet-950/40 border-violet-500/20 text-tx-primary focus-visible:ring-violet-500 resize-none placeholder:text-violet-300/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-violet-300/50 uppercase tracking-wider block">Visibility</Label>
                  <Select value={form.visibility} onValueChange={(v) => updateField("visibility", v as "public" | "private")}>
                    <SelectTrigger className="border-violet-500/20 bg-violet-950/40 text-tx-primary focus:ring-violet-500">
                      <SelectValue placeholder="Select visibility" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0d1117] border-violet-500/20 text-tx-primary">
                      <SelectItem value="public" className="focus:bg-violet-950/30 focus:text-tx-hover">Public</SelectItem>
                      <SelectItem value="private" className="focus:bg-violet-950/30 focus:text-tx-hover">Private</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <Checkbox
                      id="published"
                      checked={form.published}
                      onCheckedChange={(checked) => updateField("published", checked as boolean)}
                    />
                    <div>
                      <Label htmlFor="published" className="text-sm text-tx-primary cursor-pointer">Published</Label>
                      <p className="text-xs text-violet-300/50">Visible to public</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <Checkbox
                      id="is_active"
                      checked={form.is_active}
                      onCheckedChange={(checked) => updateField("is_active", checked as boolean)}
                    />
                    <div>
                      <Label htmlFor="is_active" className="text-sm text-tx-primary cursor-pointer">Active</Label>
                      <p className="text-xs text-violet-300/50">Enable playlist</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </form>
    </div>
  );
}
