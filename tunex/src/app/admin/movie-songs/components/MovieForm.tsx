"use client";

import React, { useState } from "react";
import { Film, Sparkles, Compass } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { EditSection, FormActions, ModernImageEditor } from "@/components/admin/edit";
import type { Movie } from "@/app/admin/actions/movies";

interface MovieFormProps {
  initialData?: Movie;
  onSubmit: (payload: FormData) => Promise<void>;
  submitLabel?: string;
  isSubmitting?: boolean;
  onCancel?: () => void;
}

export default function MovieForm({
  initialData,
  onSubmit,
  submitLabel = "Save Movie",
  isSubmitting = false,
  onCancel,
}: MovieFormProps) {
  const { toast } = useToast();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState(initialData?.poster_url || "");
  const [coverPreview, setCoverPreview] = useState<string | null>(initialData?.poster_url || null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [formData, setFormData] = useState({
    name: initialData?.name || "",
    releaseYear: initialData?.release_year ? String(initialData.release_year) : "",
    language: initialData?.language || "",
    genre: initialData?.genre || "",
    description: initialData?.description || "",
    published: initialData?.published ?? true,
    isActive: initialData?.is_active ?? true,
  });

  const updateField = (field: string, value: string | boolean) => {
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Movie title is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = new FormData();
      payload.append("name", formData.name.trim());
      if (formData.releaseYear) payload.append("releaseYear", formData.releaseYear);
      if (formData.language) payload.append("language", formData.language.trim());
      if (formData.genre) payload.append("genre", formData.genre.trim());
      if (formData.description) payload.append("description", formData.description.trim());
      payload.append("published", String(formData.published));
      payload.append("isActive", String(formData.isActive));
      if (coverFile) {
        payload.append("posterFile", coverFile);
      } else if (coverUrl.trim()) {
        payload.append("posterUrl", coverUrl.trim());
      }

      await onSubmit(payload);
      setHasUnsavedChanges(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Movie Information */}
      <EditSection
        title="Film & Cinema Details"
        description="Core theatrical production credits, title, and release information"
        icon={<Film className="size-4 text-cyan-400" />}
        accent="cyan"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="movie-name" className="text-xs font-semibold text-violet-200">
              Movie Title <span className="text-cyan-400">*</span>
            </Label>
            <Input
              id="movie-name"
              value={formData.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. Interstellar, Inception, Blade Runner 2049"
              className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-sm"
            />
            {errors.name && <p className="text-xs text-red-400">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="releaseYear" className="text-xs font-semibold text-violet-200">
              Release Year
            </Label>
            <Input
              id="releaseYear"
              type="number"
              value={formData.releaseYear}
              onChange={(e) => updateField("releaseYear", e.target.value)}
              placeholder="2024"
              className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-sm font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="language" className="text-xs font-semibold text-violet-200">
              Original Language
            </Label>
            <Input
              id="language"
              value={formData.language}
              onChange={(e) => updateField("language", e.target.value)}
              placeholder="Hindi, English, Tamil, Telugu..."
              className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-sm"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="genre" className="text-xs font-semibold text-violet-200">
              Film Genres
            </Label>
            <Input
              id="genre"
              value={formData.genre}
              onChange={(e) => updateField("genre", e.target.value)}
              placeholder="Sci-Fi, Action, Soundtrack, Drama..."
              className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 text-sm"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="description" className="text-xs font-semibold text-violet-200">
              Synopsis & Concept Notes
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Movie storyline, soundtrack summary, or composer notes..."
              rows={4}
              className="bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 resize-none text-xs"
            />
          </div>
        </div>
      </EditSection>

      {/* Theatrical Poster */}
      <EditSection
        title="Theatrical Poster & Artwork"
        description="High-definition 3:4 portrait movie artwork used in cinema hubs"
        icon={<Sparkles className="size-4 text-violet-400" />}
        accent="violet"
      >
        <ModernImageEditor
          label="Theatrical Poster"
          urlValue={coverUrl}
          onUrlChange={(url) => {
            setCoverUrl(url);
            setCoverPreview(url);
            setHasUnsavedChanges(true);
          }}
          fileValue={coverFile}
          onFileChange={(file) => {
            setCoverFile(file);
            setCoverPreview(file ? URL.createObjectURL(file) : null);
            setHasUnsavedChanges(true);
          }}
          previewUrl={coverPreview}
          aspectRatio="portrait"
          helperText="Standard vertical movie poster format (3:4 aspect ratio, min 600x800px)"
        />
      </EditSection>

      {/* Visibility & Status */}
      <EditSection
        title="Catalog Visibility"
        description="Control publication state and discoverability"
        icon={<Compass className="size-4 text-emerald-400" />}
        accent="emerald"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
            <div>
              <h4 className="text-sm font-semibold text-white">Published Status</h4>
              <p className="text-xs text-violet-300/60">
                Visible to users in movie soundtrack directories
              </p>
            </div>
            <Switch
              checked={formData.published}
              onCheckedChange={(checked) => updateField("published", checked)}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
            <div>
              <h4 className="text-sm font-semibold text-white">Active Status</h4>
              <p className="text-xs text-violet-300/60">
                Enable active sound clips and media streaming
              </p>
            </div>
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) => updateField("isActive", checked)}
            />
          </div>
        </div>
      </EditSection>

      {/* Sticky Action Controls */}
      <FormActions
        isSaving={isSubmitting}
        hasUnsavedChanges={hasUnsavedChanges}
        onSave={() => handleSubmit()}
        onCancel={onCancel}
        saveLabel={submitLabel}
      />
    </form>
  );
}
