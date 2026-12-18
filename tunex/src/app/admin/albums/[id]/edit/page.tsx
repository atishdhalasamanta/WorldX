"use client";

import React, { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Disc3,
  Calendar,
  Sparkles,
  Music2,
  Eye,
  Compass,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { ArtistSelector } from "@/components/admin/ArtistSelector";
import {
  getAlbumById,
  updateAlbum,
  type Album,
} from "@/app/admin/actions/albums";

export default function EditAlbumPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id: albumId } = use(params);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [album, setAlbum] = useState<Album | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [removeCover, setRemoveCover] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    artistId: "",
    artistName: "",
    releaseDate: "",
    description: "",
    isFeatured: false,
    isTrending: false,
    isRecommended: false,
    published: true,
    visibility: "public" as "public" | "private" | "unlisted",
    displayOrder: 0,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadAlbum() {
      if (!albumId) return;
      setIsLoading(true);
      try {
        const data = await getAlbumById(albumId);
        if (!cancelled && data) {
          setAlbum(data);
          setCoverUrl(data.cover_url || "");
          setFormData({
            name: data.name || "",
            artistId: data.artist_id || "",
            artistName: data.artist_name || "",
            releaseDate: data.release_date || "",
            description: data.description || "",
            isFeatured: Boolean(data.is_featured),
            isTrending: Boolean(data.is_trending),
            isRecommended: Boolean(data.is_recommended),
            published: Boolean(data.published),
            visibility: (data.visibility as "public" | "private" | "unlisted") || "public",
            displayOrder: data.display_order || 0,
          });
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : "Failed to load album from Supabase";
          toast.error(msg);
          router.push("/admin/albums");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadAlbum();
    return () => {
      cancelled = true;
    };
  }, [albumId, router]);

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

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Album title is required";
    if (!formData.artistId && !formData.artistName.trim()) {
      errs.artist = "Artist selection is required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fill in required fields before saving");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", formData.name.trim());
      if (formData.artistId) payload.append("artistId", formData.artistId);
      payload.append("artistName", formData.artistName.trim());
      if (formData.releaseDate) payload.append("releaseDate", formData.releaseDate);
      if (formData.description.trim()) payload.append("description", formData.description.trim());
      payload.append("isFeatured", String(formData.isFeatured));
      payload.append("isTrending", String(formData.isTrending));
      payload.append("isRecommended", String(formData.isRecommended));
      payload.append("published", String(formData.published));
      payload.append("visibility", formData.visibility);
      payload.append("displayOrder", String(formData.displayOrder));

      if (coverFile) {
        payload.append("coverFile", coverFile);
      } else if (coverUrl.trim()) {
        payload.append("coverUrl", coverUrl.trim());
      } else if (removeCover) {
        payload.append("removeCover", "true");
      }

      const result = await updateAlbum(albumId, payload);
      if (result) {
        setHasUnsavedChanges(false);
        toast.success(`Album "${formData.name}" updated successfully`);
        router.push("/admin/albums");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update album in Supabase";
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
      router.push("/admin/albums");
    }
  };

  const activeArtworkPreview = coverFile
    ? URL.createObjectURL(coverFile)
    : coverUrl || album?.cover_url || "";

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050510]">
        <div className="relative flex flex-col items-center gap-3">
          <div className="size-12 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent shadow-lg shadow-cyan-500/20" />
          <p className="text-xs font-mono text-cyan-300 tracking-widest uppercase animate-pulse">
            Loading Album Details...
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
              { label: "Albums", href: "/admin/albums" },
              { label: formData.name || "Edit Album" },
            ]}
            title={formData.name || "Edit Album"}
            subtitle={formData.artistName ? `By ${formData.artistName}` : "TuneX Music Album"}
            entityId={albumId}
            entityType="Album"
            status={formData.published ? "published" : "draft"}
            statusVariant={formData.published ? "published" : "draft"}
            lastUpdated={album?.updated_at}
            isSaving={isSubmitting}
            hasUnsavedChanges={hasUnsavedChanges}
            onSave={() => handleSubmit()}
            onCancel={handleCancel}
            viewUrl={album?.id ? `/albums/${album.id}` : undefined}
          />
        }
        sidebar={
          <div className="space-y-6">
            {/* Live Album Card Preview */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl shadow-xl">
              <div className="flex items-center justify-between border-b border-violet-500/15 pb-3 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                  <Eye className="size-3.5 text-cyan-400" />
                  Live Album Preview
                </span>
                <Badge
                  variant="outline"
                  className="border-cyan-500/30 bg-cyan-950/40 text-cyan-300 text-[10px] uppercase font-mono"
                >
                  {formData.visibility}
                </Badge>
              </div>

              {/* Artwork Box */}
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-2 border-violet-500/30 bg-[#050816] shadow-2xl group">
                {activeArtworkPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeArtworkPreview}
                    alt={formData.name || "Album cover"}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-violet-400/40">
                    <Disc3 className="size-16 animate-spin-slow mb-2 text-violet-500/30" />
                    <span className="text-xs font-medium">No Album Cover</span>
                  </div>
                )}
                {formData.isFeatured && (
                  <div className="absolute top-3 right-3">
                    <Badge className="bg-cyan-500/80 backdrop-blur-md text-black font-bold text-[10px] shadow-lg">
                      Featured
                    </Badge>
                  </div>
                )}
              </div>

              {/* Metadata details */}
              <div className="mt-4 space-y-1">
                <h4 className="text-base font-bold text-white truncate">
                  {formData.name || "Album Title"}
                </h4>
                <p className="text-xs text-cyan-300 font-medium truncate">
                  {formData.artistName || "Select Artist"}
                </p>
                <div className="flex items-center gap-2 pt-2 text-[11px] text-violet-300/50">
                  {formData.releaseDate && (
                    <span>{new Date(formData.releaseDate).getFullYear() || formData.releaseDate}</span>
                  )}
                  <span>•</span>
                  <span>{album?.song_count ?? 0} tracks</span>
                  <span>•</span>
                  <span>{formData.published ? "Published" : "Draft"}</span>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="rounded-2xl border border-violet-500/20 bg-[#080d22]/90 p-5 backdrop-blur-xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-violet-300 mb-3 flex items-center gap-1.5">
                <Music2 className="size-3.5 text-cyan-400" />
                Album Metadata
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Track Count</span>
                  <span className="font-mono text-cyan-300 font-bold">{album?.song_count ?? 0}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-violet-500/10 text-violet-200/70">
                  <span>Total Plays</span>
                  <span className="font-mono text-slate-100">{album?.plays ?? 0}</span>
                </div>
                <div className="flex justify-between py-1 text-violet-200/70">
                  <span>Sorting Order</span>
                  <span className="font-mono text-slate-100">{formData.displayOrder}</span>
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
              if (album) {
                setFormData({
                  name: album.name || "",
                  artistId: album.artist_id || "",
                  artistName: album.artist_name || "",
                  releaseDate: album.release_date || "",
                  description: album.description || "",
                  isFeatured: Boolean(album.is_featured),
                  isTrending: Boolean(album.is_trending),
                  isRecommended: Boolean(album.is_recommended),
                  published: Boolean(album.published),
                  visibility: (album.visibility as "public" | "private" | "unlisted") || "public",
                  displayOrder: album.display_order || 0,
                });
                setCoverUrl(album.cover_url || "");
                setCoverFile(null);
                setRemoveCover(false);
                setHasUnsavedChanges(false);
                toast.info("Album form reset to saved values");
              }
            }}
          />
        }
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid grid-cols-3 h-12 bg-violet-950/40 border border-violet-500/20 p-1 rounded-2xl mb-6">
              <TabsTrigger
                value="details"
                className="text-xs font-semibold data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-xl transition-all"
              >
                Album Details
              </TabsTrigger>
              <TabsTrigger
                value="artwork"
                className="text-xs font-semibold data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-xl transition-all"
              >
                Cover Artwork
              </TabsTrigger>
              <TabsTrigger
                value="visibility"
                className="text-xs font-semibold data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 rounded-xl transition-all"
              >
                Visibility & Promotion
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Details */}
            <TabsContent value="details" className="space-y-6 focus:outline-none">
              <EditSection
                title="Identity & Creator"
                description="Core album naming, primary artist association, and release timing"
                icon={<Disc3 className="size-4 text-cyan-400" />}
                accent="cyan"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="album-name" className="text-xs font-semibold text-violet-200">
                      Album Title <span className="text-cyan-400">*</span>
                    </Label>
                    <Input
                      id="album-name"
                      value={formData.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="e.g. Dawn FM / After Hours"
                      className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                    />
                    {errors.name && (
                      <p className="text-xs font-medium text-red-400">{errors.name}</p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-semibold text-violet-200">
                      Primary Artist <span className="text-cyan-400">*</span>
                    </Label>
                    <ArtistSelector
                      value={formData.artistId}
                      onValueChange={(id, name) => {
                        updateField("artistId", id || "");
                        updateField("artistName", name || "");
                      }}
                      required
                      placeholder="Search and select artist from catalog..."
                      error={errors.artist}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="release-date" className="text-xs font-semibold text-violet-200">
                      Release Date
                    </Label>
                    <div className="relative">
                      <Input
                        id="release-date"
                        type="date"
                        value={formData.releaseDate}
                        onChange={(e) => updateField("releaseDate", e.target.value)}
                        className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                      />
                      <Calendar className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-violet-400/50 pointer-events-none" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="album-vis" className="text-xs font-semibold text-violet-200">
                      Catalog Visibility
                    </Label>
                    <Select
                      value={formData.visibility}
                      onValueChange={(val) => updateField("visibility", val)}
                    >
                      <SelectTrigger
                        id="album-vis"
                        className="h-11 bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400"
                      >
                        <SelectValue placeholder="Visibility" />
                      </SelectTrigger>
                      <SelectContent className="border border-violet-500/20 bg-[#090e24] text-slate-100">
                        <SelectItem value="public">Public (Visible to all listeners)</SelectItem>
                        <SelectItem value="unlisted">Unlisted (Accessible via direct link only)</SelectItem>
                        <SelectItem value="private">Private (Admin only)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="album-desc" className="text-xs font-semibold text-violet-200">
                      Album Bio / Description
                    </Label>
                    <Textarea
                      id="album-desc"
                      value={formData.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Story behind the album, concept notes, or liner credits..."
                      rows={4}
                      className="bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl focus:border-cyan-400 resize-none text-xs"
                    />
                  </div>
                </div>
              </EditSection>
            </TabsContent>

            {/* TAB 2: Artwork */}
            <TabsContent value="artwork" className="space-y-6 focus:outline-none">
              <EditSection
                title="Album Cover Artwork"
                description="High resolution 1:1 square artwork displayed across TuneX web & mobile players"
                icon={<Sparkles className="size-4 text-cyan-400" />}
                accent="cyan"
              >
                <ModernImageEditor
                  label="Album Artwork"
                  urlValue={coverUrl}
                  onUrlChange={(url) => {
                    setCoverUrl(url);
                    setRemoveCover(false);
                    setHasUnsavedChanges(true);
                  }}
                  fileValue={coverFile}
                  onFileChange={(file) => {
                    setCoverFile(file);
                    setRemoveCover(!file && !coverUrl);
                    setHasUnsavedChanges(true);
                  }}
                  previewUrl={activeArtworkPreview}
                  aspectRatio="square"
                  helperText="Upload JPG, PNG, or WEBP. Square format 1000x1000px or higher recommended."
                />
              </EditSection>
            </TabsContent>

            {/* TAB 3: Visibility & Placement */}
            <TabsContent value="visibility" className="space-y-6 focus:outline-none">
              <EditSection
                title="Publishing & Promotional Slots"
                description="Feature this album on home discovery shelves, trending radars, and recommendations"
                icon={<Compass className="size-4 text-emerald-400" />}
                accent="emerald"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Published Status</h4>
                      <p className="text-xs text-violet-300/60">
                        Make this album live and playable in user catalogs
                      </p>
                    </div>
                    <Switch
                      checked={formData.published}
                      onCheckedChange={(checked) => updateField("published", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Featured Album</h4>
                      <p className="text-xs text-violet-300/60">
                        Highlight on the main TuneX Hero Carousel
                      </p>
                    </div>
                    <Switch
                      checked={formData.isFeatured}
                      onCheckedChange={(checked) => updateField("isFeatured", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Trending Showcase</h4>
                      <p className="text-xs text-violet-300/60">
                        Include in algorithmic & editor-curated trending charts
                      </p>
                    </div>
                    <Switch
                      checked={formData.isTrending}
                      onCheckedChange={(checked) => updateField("isTrending", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Recommended Section</h4>
                      <p className="text-xs text-violet-300/60">
                        Suggest to listeners with matching genre taste
                      </p>
                    </div>
                    <Switch
                      checked={formData.isRecommended}
                      onCheckedChange={(checked) => updateField("isRecommended", checked)}
                    />
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <Label htmlFor="disp-order" className="text-xs font-semibold text-violet-200">
                      Display Sort Order
                    </Label>
                    <Input
                      id="disp-order"
                      type="number"
                      value={formData.displayOrder}
                      onChange={(e) => updateField("displayOrder", parseInt(e.target.value) || 0)}
                      className="h-10 max-w-xs bg-violet-950/30 border-violet-500/25 text-slate-100 rounded-xl"
                    />
                    <p className="text-[11px] text-violet-300/50">
                      Lower numbers appear first on artist discs and discographies.
                    </p>
                  </div>
                </div>
              </EditSection>
            </TabsContent>
          </Tabs>
        </form>
      </EditPageLayout>

      <UnsavedChangesDialog
        open={showExitDialog}
        onOpenChange={setShowExitDialog}
        onConfirm={() => router.push("/admin/albums")}
      />
    </>
  );
}
