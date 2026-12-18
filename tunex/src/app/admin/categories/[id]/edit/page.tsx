"use client";

import React, { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Folder,
  Palette,
  Sparkles,
  Eye,
  Hash,
  Network,
  Compass,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EditPageLayout,
  EditPageHeader,
  EditSection,
  FormActions,
  UnsavedChangesDialog,
  ModernImageEditor,
} from "@/components/admin/edit";
import {
  getCategoryById,
  updateCategory,
  getCategories,
  type Category,
} from "@/app/admin/actions/categories";

const COLOR_PRESETS = [
  { name: "Cyber Violet", color: "#8b5cf6", from: "#8b5cf6", to: "#3b82f6" },
  { name: "Neon Cyan", color: "#00f5ff", from: "#00f5ff", to: "#06b6d4" },
  { name: "Electric Blue", color: "#3b82f6", from: "#3b82f6", to: "#8b5cf6" },
  { name: "Emerald Wave", color: "#10b981", from: "#10b981", to: "#00f5ff" },
  { name: "Cosmic Pink", color: "#ec4899", from: "#ec4899", to: "#8b5cf6" },
  { name: "Sunset Gold", color: "#f59e0b", from: "#f59e0b", to: "#ef4444" },
];

export default function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id: categoryId } = use(params);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    icon: "📂",
    color: "#8b5cf6",
    gradient_from: "#8b5cf6",
    gradient_to: "#3b82f6",
    cover_url: "",
    parent_id: "none",
    is_featured: false,
    priority: 0,
    status: "active" as "active" | "inactive",
  });

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (!categoryId) return;
      setIsLoading(true);
      try {
        const [catData, allCats] = await Promise.all([
          getCategoryById(categoryId),
          getCategories(),
        ]);

        if (!cancelled && catData) {
          setCategory(catData);
          setAllCategories(allCats.filter((c) => c.id !== categoryId));
          setFormData({
            name: catData.name || "",
            slug: catData.slug || "",
            description: catData.description || "",
            icon: catData.icon || "📂",
            color: catData.color || "#8b5cf6",
            gradient_from: catData.gradient_from || "#8b5cf6",
            gradient_to: catData.gradient_to || "#3b82f6",
            cover_url: catData.cover_url || "",
            parent_id: catData.parent_id || "none",
            is_featured: Boolean(catData.is_featured),
            priority: catData.priority || 0,
            status: catData.status || "active",
          });
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : "Failed to load category from Supabase";
          toast.error(msg);
          router.push("/admin/categories");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [categoryId, router]);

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
    const autoSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    updateField("slug", autoSlug);
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Category name is required";
    if (!formData.slug.trim()) errs.slug = "Slug handle is required";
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
      const updated = await updateCategory(categoryId, {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim() || undefined,
        icon: formData.icon.trim() || undefined,
        color: formData.color,
        gradient_from: formData.gradient_from,
        gradient_to: formData.gradient_to,
        cover_url: formData.cover_url.trim() || undefined,
        parent_id: formData.parent_id === "none" ? undefined : formData.parent_id,
        is_featured: formData.is_featured,
        priority: Number(formData.priority) || 0,
        status: formData.status,
      });

      setCategory(updated);
      setHasUnsavedChanges(false);
      toast.success(`Category "${updated.name}" updated successfully`);
      router.push("/admin/categories");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update category";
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
      router.push("/admin/categories");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050510]">
        <div className="relative flex flex-col items-center gap-3">
          <div className="size-12 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent shadow-lg shadow-cyan-500/20" />
          <p className="text-xs font-mono text-cyan-300 tracking-widest uppercase animate-pulse">
            Loading Category...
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
              { label: "Categories", href: "/admin/categories" },
              { label: formData.name || "Edit Category" },
            ]}
            title={formData.name || "Edit Category"}
            subtitle="Configure catalog hierarchy, featured hubs, and browsing badges"
            entityId={categoryId}
            entityType="Category"
            status={formData.status}
            statusVariant={formData.status === "active" ? "active" : "inactive"}
            lastUpdated={category?.updated_at}
            isSaving={isSubmitting}
            hasUnsavedChanges={hasUnsavedChanges}
            onSave={() => handleSubmit()}
            onCancel={handleCancel}
          />
        }
        sidebar={
          <div className="space-y-6">
            {/* Live Interactive Category Tile Preview */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl shadow-xl">
              <div className="flex items-center justify-between border-b border-violet-500/15 pb-3 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Eye className="size-3.5 text-cyan-400" />
                  Live Category Card
                </span>
                <span className="rounded bg-violet-950/50 border border-violet-500/30 px-2 py-0.5 text-[10px] font-mono text-violet-300">
                  {formData.status}
                </span>
              </div>

              {/* Card Preview */}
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
                      Featured Hub
                    </Badge>
                  )}
                </div>

                <div className="mt-4">
                  <h4 className="text-xl font-black text-white tracking-tight drop-shadow-md">
                    {formData.name || "Category Title"}
                  </h4>
                  <p className="text-xs text-white/80 line-clamp-2 mt-1">
                    {formData.description || "Browse featured playlists, albums, and tracks in this category."}
                  </p>
                </div>
              </div>

              {/* Tag Preview */}
              <div className="mt-4 pt-4 border-t border-violet-500/15 space-y-2">
                <span className="text-[11px] text-violet-300/50 block">Navigation Pill:</span>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm border border-white/20"
                    style={{ backgroundColor: formData.color }}
                  >
                    <span>{formData.icon}</span>
                    <span>{formData.name || "Category"}</span>
                  </span>
                  <span className="text-[11px] text-violet-300/60 font-mono">
                    /{formData.slug || "slug"}
                  </span>
                </div>
              </div>
            </div>

            {/* Catalog Info */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3 flex items-center gap-1.5">
                <Network className="size-3.5 text-cyan-400" />
                Category Details
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Assigned Items</span>
                  <span className="font-mono text-cyan-300 font-bold">{category?.item_count ?? 0}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Parent Hierarchy</span>
                  <span className="font-mono text-slate-100">
                    {formData.parent_id === "none" ? "Root Category" : "Nested Child"}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-violet-200/70">
                  <span>Featured Hub</span>
                  <span className={formData.is_featured ? "text-emerald-400" : "text-violet-400/60"}>
                    {formData.is_featured ? "Yes" : "No"}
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
              if (category) {
                setFormData({
                  name: category.name,
                  slug: category.slug,
                  description: category.description || "",
                  icon: category.icon || "📂",
                  color: category.color,
                  gradient_from: category.gradient_from,
                  gradient_to: category.gradient_to,
                  cover_url: category.cover_url || "",
                  parent_id: category.parent_id || "none",
                  is_featured: Boolean(category.is_featured),
                  priority: category.priority,
                  status: category.status,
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
            title="Category Identity"
            description="Display title, URL path identifier, and hierarchy"
            icon={<Folder className="size-4 text-cyan-400" />}
            accent="cyan"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cat-name" className="text-xs font-semibold text-violet-200">
                  Category Name <span className="text-cyan-400">*</span>
                </Label>
                <Input
                  id="cat-name"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Featured Hits / Soundtracks"
                  className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                />
                {errors.name && (
                  <p className="text-xs font-medium text-red-400">{errors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-slug" className="text-xs font-semibold text-violet-200">
                  Slug Handle <span className="text-cyan-400">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="cat-slug"
                    value={formData.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    placeholder="featured-hits"
                    className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 font-mono rounded-xl pl-8 focus:border-cyan-400 text-xs"
                  />
                  <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-violet-400/50" />
                </div>
                {errors.slug && (
                  <p className="text-xs font-medium text-red-400">{errors.slug}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-icon" className="text-xs font-semibold text-violet-200">
                  Icon / Emoji
                </Label>
                <Input
                  id="cat-icon"
                  value={formData.icon}
                  onChange={(e) => updateField("icon", e.target.value)}
                  placeholder="📂 or 🎧 or 🌟"
                  className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-base"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cat-parent" className="text-xs font-semibold text-violet-200">
                  Parent Category
                </Label>
                <Select
                  value={formData.parent_id}
                  onValueChange={(val) => updateField("parent_id", val)}
                >
                  <SelectTrigger
                    id="cat-parent"
                    className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                  >
                    <SelectValue placeholder="Select parent category (optional)" />
                  </SelectTrigger>
                  <SelectContent className="border border-violet-500/20 bg-[#090e24] text-slate-100">
                    <SelectItem value="none">None (Top-Level Root Category)</SelectItem>
                    {allCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.icon ? `${c.icon} ` : ""}{c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-violet-300/50">
                  Nest this category under an existing section or leave as root.
                </p>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cat-desc" className="text-xs font-semibold text-violet-200">
                  Description
                </Label>
                <Textarea
                  id="cat-desc"
                  value={formData.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Curated category for popular global hits and top streaming tracks..."
                  rows={3}
                  className="bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 resize-none text-xs"
                />
              </div>
            </div>
          </EditSection>

          {/* Futuristic Colors */}
          <EditSection
            title="Theme & Ambient Gradients"
            description="Customize the glow accents and discovery card gradients"
            icon={<Palette className="size-4 text-violet-400" />}
            accent="violet"
          >
            <div className="space-y-2 mb-4">
              <span className="text-xs font-medium text-violet-300/70">Palette Presets:</span>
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
                <Label htmlFor="cat-color" className="text-xs font-semibold text-violet-200">
                  Primary Accent
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="cat-color"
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
                <Label htmlFor="cat-from" className="text-xs font-semibold text-violet-200">
                  Gradient Start
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="cat-from"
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
                <Label htmlFor="cat-to" className="text-xs font-semibold text-violet-200">
                  Gradient End
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id="cat-to"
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
            description="Optional background banner for category pages"
            icon={<Sparkles className="size-4 text-cyan-400" />}
            accent="cyan"
          >
            <ModernImageEditor
              label="Category Cover Art"
              urlValue={formData.cover_url}
              onUrlChange={(url) => updateField("cover_url", url)}
              aspectRatio="video"
              helperText="Banner image shown on category collections and playlists"
            />
          </EditSection>

          {/* Publishing & Ordering */}
          <EditSection
            title="Placement & Availability"
            description="Control publishing status and ranking order"
            icon={<Compass className="size-4 text-emerald-400" />}
            accent="emerald"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                <div>
                  <h4 className="text-sm font-semibold text-white">Active Status</h4>
                  <p className="text-xs text-violet-300/60">
                    Category is live and accessible to listeners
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
                  <h4 className="text-sm font-semibold text-white">Featured Hub</h4>
                  <p className="text-xs text-violet-300/60">
                    Showcase this category prominently on the TuneX homepage
                  </p>
                </div>
                <Switch
                  checked={formData.is_featured}
                  onCheckedChange={(checked) => updateField("is_featured", checked)}
                />
              </div>

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="cat-priority" className="text-xs font-semibold text-violet-200">
                  Priority Sorting Number
                </Label>
                <Input
                  id="cat-priority"
                  type="number"
                  value={formData.priority}
                  onChange={(e) => updateField("priority", parseInt(e.target.value) || 0)}
                  className="h-10 max-w-xs bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl"
                />
                <p className="text-[11px] text-violet-300/50">
                  Lower numbers display first in navigation headers and sidebars.
                </p>
              </div>
            </div>
          </EditSection>
        </form>
      </EditPageLayout>

      <UnsavedChangesDialog
        open={showExitDialog}
        onOpenChange={setShowExitDialog}
        onConfirm={() => router.push("/admin/categories")}
      />
    </>
  );
}
