"use client";

import React, { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Tag,
  Palette,
  Sparkles,
  Music2,
  Eye,
  Hash,
  Compass,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  EditPageLayout,
  EditPageHeader,
  EditSection,
  FormActions,
  UnsavedChangesDialog,
  ModernImageEditor,
} from "@/components/admin/edit";
import {
  getGenreById,
  updateGenre,
  type Genre,
} from "@/app/admin/actions/genres";

const COLOR_PRESETS = [
  { name: "Neon Cyan", color: "#00f5ff", from: "#00f5ff", to: "#3b82f6" },
  { name: "Electric Blue", color: "#3b82f6", from: "#3b82f6", to: "#8b5cf6" },
  { name: "Cyber Violet", color: "#8b5cf6", from: "#8b5cf6", to: "#ec4899" },
  { name: "Emerald Pulse", color: "#10b981", from: "#10b981", to: "#06b6d4" },
  { name: "Neon Magenta", color: "#f43f5e", from: "#f43f5e", to: "#8b5cf6" },
  { name: "Solar Amber", color: "#f59e0b", from: "#f59e0b", to: "#ef4444" },
];

export default function EditGenrePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id: genreId } = use(params);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [genre, setGenre] = useState<Genre | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    icon: "🎵",
    color: "#00f5ff",
    gradient_from: "#00f5ff",
    gradient_to: "#8b5cf6",
    cover_url: "",
    is_featured: false,
    priority: 0,
    status: "active" as "active" | "inactive",
  });

  useEffect(() => {
    let cancelled = false;

    async function fetchGenre() {
      if (!genreId) return;
      setIsLoading(true);
      try {
        const data = await getGenreById(genreId);
        if (!cancelled && data) {
          setGenre(data);
          setFormData({
            name: data.name || "",
            slug: data.slug || "",
            description: data.description || "",
            icon: data.icon || "🎵",
            color: data.color || "#00f5ff",
            gradient_from: data.gradient_from || "#00f5ff",
            gradient_to: data.gradient_to || "#8b5cf6",
            cover_url: data.cover_url || "",
            is_featured: Boolean(data.is_featured),
            priority: data.priority || 0,
            status: data.status || "active",
          });
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to load genre from database";
          toast.error(message);
          router.push("/admin/genres");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchGenre();
    return () => {
      cancelled = true;
    };
  }, [genreId, router]);

  const updateField = (field: string, value: string | boolean | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleNameChange = (name: string) => {
    updateField("name", name);
    // Auto-generate slug if not explicitly edited or if previously synced
    const autoSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    updateField("slug", autoSlug);
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Genre name is required";
    if (!formData.slug.trim()) errs.slug = "Slug is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) {
      toast.error("Please resolve validation errors before saving");
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await updateGenre(genreId, {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim() || undefined,
        icon: formData.icon.trim() || undefined,
        color: formData.color,
        gradient_from: formData.gradient_from,
        gradient_to: formData.gradient_to,
        cover_url: formData.cover_url.trim() || undefined,
        is_featured: formData.is_featured,
        priority: Number(formData.priority) || 0,
        status: formData.status,
      });

      setGenre(updated);
      setHasUnsavedChanges(false);
      toast.success(`Genre "${updated.name}" updated successfully`);
      router.push("/admin/genres");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update genre in Supabase";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitRef = useRef(handleSubmit);
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  });

  // Keyboard shortcut Ctrl+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSubmitRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      setShowExitDialog(true);
    } else {
      router.push("/admin/genres");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050510]">
        <div className="relative flex flex-col items-center gap-3">
          <div className="size-12 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent shadow-lg shadow-cyan-500/20" />
          <p className="text-xs font-mono text-cyan-300 tracking-widest uppercase animate-pulse">
            Loading Genre Data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <EditPageLayout
        header={
          <EditPageHeader
            breadcrumbs={[
              { label: "Genres & Moods", href: "/admin/genres" },
              { label: formData.name || "Edit Genre" },
            ]}
            title={formData.name || "Edit Genre"}
            subtitle="Manage music style classifications, visual styles, and browse tags"
            entityId={genreId}
            entityType="Genre"
            status={formData.status}
            statusVariant={formData.status === "active" ? "active" : "inactive"}
            lastUpdated={genre?.updated_at}
            isSaving={isSubmitting}
            hasUnsavedChanges={hasUnsavedChanges}
            onSave={() => handleSubmit()}
            onCancel={handleCancel}
          />
        }
        sidebar={
          <div className="space-y-6">
            {/* Live Interactive Genre Preview Card */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl shadow-xl">
              <div className="flex items-center justify-between border-b border-violet-500/15 pb-3 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Eye className="size-3.5 text-cyan-400" />
                  Live Genre Tile Preview
                </span>
                <span className="rounded bg-cyan-950/40 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
                  {formData.status}
                </span>
              </div>

              {/* Browse Card Preview */}
              <div
                className="relative overflow-hidden rounded-2xl p-6 transition-all duration-300 border border-white/10 shadow-2xl min-h-[170px] flex flex-col justify-between"
                style={{
                  background: `linear-gradient(135deg, ${formData.gradient_from} 0%, ${formData.gradient_to} 100%)`,
                }}
              >
                <div className="flex items-start justify-between">
                  <span className="text-3xl filter drop-shadow-md">{formData.icon}</span>
                  {formData.is_featured && (
                    <Badge className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border-white/20 text-[10px]">
                      Featured
                    </Badge>
                  )}
                </div>

                <div className="mt-4">
                  <h4 className="text-xl font-black text-white tracking-tight drop-shadow-md">
                    {formData.name || "Genre Title"}
                  </h4>
                  <p className="text-xs text-white/80 line-clamp-2 mt-1">
                    {formData.description || "Discover songs, playlists and top charts in this genre."}
                  </p>
                </div>
              </div>

              {/* Tag / Badge Preview */}
              <div className="mt-4 pt-4 border-t border-violet-500/15 space-y-2">
                <span className="text-[11px] text-violet-300/50 block">Tag Badge Appearance:</span>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm border border-white/20"
                    style={{ backgroundColor: formData.color }}
                  >
                    <span>{formData.icon}</span>
                    <span>{formData.name || "Genre"}</span>
                  </span>
                  <span className="text-[11px] text-violet-300/60 font-mono">
                    /{formData.slug || "slug"}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Metadata Info */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3 flex items-center gap-1.5">
                <Music2 className="size-3.5 text-cyan-400" />
                Catalog Status
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Linked Songs</span>
                  <span className="font-mono text-cyan-300 font-bold">{genre?.song_count ?? 0} tracks</span>
                </div>
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Sort Priority</span>
                  <span className="font-mono text-slate-100">{formData.priority}</span>
                </div>
                <div className="flex justify-between py-1 text-violet-200/70">
                  <span>Featured Section</span>
                  <span className={formData.is_featured ? "text-emerald-400" : "text-violet-400/60"}>
                    {formData.is_featured ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        }
        actions={
          <FormActions
            isSaving={isSubmitting}
            hasUnsavedChanges={hasUnsavedChanges}
            onSave={() => handleSubmit()}
            onCancel={handleCancel}
            onReset={() => {
              if (genre) {
                setFormData({
                  name: genre.name,
                  slug: genre.slug,
                  description: genre.description || "",
                  icon: genre.icon || "🎵",
                  color: genre.color,
                  gradient_from: genre.gradient_from,
                  gradient_to: genre.gradient_to,
                  cover_url: genre.cover_url || "",
                  is_featured: Boolean(genre.is_featured),
                  priority: genre.priority,
                  status: genre.status,
                });
                setHasUnsavedChanges(false);
                toast.info("Form reset to saved state");
              }
            }}
          />
        }
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Identity Section */}
          <EditSection
            title="Genre Identity"
            description="Core naming, URL handle, and visual emoji identifier"
            icon={<Tag className="size-4 text-cyan-400" />}
            accent="cyan"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="genre-name" className="text-xs font-semibold text-violet-200">
                  Genre Name <span className="text-cyan-400">*</span>
                </Label>
                <Input
                  id="genre-name"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Synthwave / Cyberpunk"
                  className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                />
                {errors.name && (
                  <p className="text-xs font-medium text-red-400">{errors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="genre-slug" className="text-xs font-semibold text-violet-200">
                  Slug URL Handle <span className="text-cyan-400">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="genre-slug"
                    value={formData.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="synthwave"
                    className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 font-mono rounded-xl pl-8 focus:border-cyan-400 text-xs"
                  />
                  <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-violet-400/50" />
                </div>
                {errors.slug && (
                  <p className="text-xs font-medium text-red-400">{errors.slug}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="genre-icon" className="text-xs font-semibold text-violet-200">
                  Icon / Emoji
                </Label>
                <Input
                  id="genre-icon"
                  value={formData.icon}
                  onChange={(e) => updateField("icon", e.target.value)}
                  placeholder="🎵 or ⚡ or 🎧"
                  className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-base"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="genre-desc" className="text-xs font-semibold text-violet-200">
                  Description
                </Label>
                <Textarea
                  id="genre-desc"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Atmospheric electronic music inspired by 1980s synth scores and futuristic retro vibes..."
                  rows={3}
                  className="bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 resize-none text-xs"
                />
              </div>
            </div>
          </EditSection>

          {/* Color & Visual Styling */}
          <EditSection
            title="Futuristic Theme & Gradients"
            description="Customize the neon glowing backdrop and category tiles"
            icon={<Palette className="size-4 text-violet-400" />}
            accent="violet"
          >
            {/* Quick Presets */}
            <div className="space-y-2 mb-4">
              <span className="text-xs font-medium text-violet-300/70">Quick Neon Presets:</span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      updateField("color", p.color);
                      updateField("gradient_from", p.from);
                      updateField("gradient_to", p.to);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-violet-500/20 bg-violet-950/30 px-3 py-1.5 text-xs text-violet-200 hover:border-cyan-400/50 hover:bg-violet-900/40 transition-all cursor-pointer"
                  >
                    <span
                      className="size-3 rounded-full border border-white/20"
                      style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
                    />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="color" className="text-xs font-semibold text-violet-200">
                  Primary Accent Color
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="color"
                    value={formData.color}
                    onChange={(e) => updateField("color", e.target.value)}
                    className="size-10 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <Input
                    value={formData.color}
                    onChange={(e) => updateField("color", e.target.value)}
                    className="h-10 bg-violet-950/30 border-violet-500/25 text-slate-100 font-mono text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gradient-from" className="text-xs font-semibold text-violet-200">
                  Gradient Start
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="gradient-from"
                    value={formData.gradient_from}
                    onChange={(e) => updateField("gradient_from", e.target.value)}
                    className="size-10 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <Input
                    value={formData.gradient_from}
                    onChange={(e) => updateField("gradient_from", e.target.value)}
                    className="h-10 bg-violet-950/30 border-violet-500/25 text-slate-100 font-mono text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gradient-to" className="text-xs font-semibold text-violet-200">
                  Gradient End
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="gradient-to"
                    value={formData.gradient_to}
                    onChange={(e) => updateField("gradient_to", e.target.value)}
                    className="size-10 cursor-pointer rounded-lg border-0 bg-transparent"
                  />
                  <Input
                    value={formData.gradient_to}
                    onChange={(e) => updateField("gradient_to", e.target.value)}
                    className="h-10 bg-violet-950/30 border-violet-500/25 text-slate-100 font-mono text-xs rounded-xl"
                  />
                </div>
              </div>
            </div>
          </EditSection>

          {/* Cover Artwork */}
          <EditSection
            title="Artwork & Imagery"
            description="High-resolution banner artwork used in genre discovery screens"
            icon={<Sparkles className="size-4 text-cyan-400" />}
            accent="cyan"
          >
            <ModernImageEditor
              label="Genre Header Artwork"
              urlValue={formData.cover_url}
              onUrlChange={(url) => updateField("cover_url", url)}
              aspectRatio="video"
              helperText="Optional custom hero banner for the genre landing page"
            />
          </EditSection>

          {/* Publishing & Ordering */}
          <EditSection
            title="Visibility & Placement"
            description="Control discovery shelf ranking and user visibility"
            icon={<Compass className="size-4 text-emerald-400" />}
            accent="emerald"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Active Status</h4>
                  <p className="text-xs text-violet-300/60">
                    When active, users can browse and filter songs by this genre
                  </p>
                </div>
                <Switch
                  checked={formData.status === "active"}
                  onCheckedChange={(checked) =>
                    updateField("status", checked ? "active" : "inactive")
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Featured Genre</h4>
                  <p className="text-xs text-violet-300/60">
                    Pin this genre to the prominent explore carousel and home discovery
                  </p>
                </div>
                <Switch
                  checked={formData.is_featured}
                  onCheckedChange={(checked) => updateField("is_featured", checked)}
                />
              </div>

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="genre-priority" className="text-xs font-semibold text-violet-200">
                  Display Order Priority
                </Label>
                <Input
                  id="genre-priority"
                  type="number"
                  value={formData.priority}
                  onChange={(e) => updateField("priority", parseInt(e.target.value) || 0)}
                  className="h-10 max-w-xs bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl"
                />
                <p className="text-[11px] text-violet-300/50">
                  Lower numbers (0, 1, 2) appear first in catalog navigation lists.
                </p>
              </div>
            </div>
          </EditSection>
        </form>
      </EditPageLayout>

      <UnsavedChangesDialog
        open={showExitDialog}
        onOpenChange={setShowExitDialog}
        onConfirm={() => router.push("/admin/genres")}
      />
    </>
  );
}
