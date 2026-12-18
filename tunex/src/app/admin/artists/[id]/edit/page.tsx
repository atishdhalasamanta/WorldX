"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  getArtistById,
  updateArtist,
  checkDuplicateSocialLink,
  type Artist,
} from "../../../actions/artists";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  Upload,
  Loader2,
  Mic2,
  Eye,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Globe,
  Tag,
  FileText,
  User,
  Shield,
  Link2,
  Share2,
  TrendingUp,
  Sparkles,
  Star,
  RotateCcw,
} from "lucide-react";
import { FaInstagram, FaFacebook, FaTwitter, FaYoutube } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import MixColorThemeEditor from "@/components/theme/MixColorThemeEditor";
import { MediaImage } from "@/components/media/MediaImage";

import {
  StudioInput,
  StudioTextarea,
  StudioToggle,
  StudioUploader,
  StudioSegmentedControl,
  ImagePreview,
} from "@/components/admin/studio";
import { ArtistCard } from "@/components/shared/ArtistCard";
import { UnsavedChangesDialog } from "@/components/admin/edit";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FormErrors {
  name?: string;
  photo?: string;
  coverImage?: string;
  banner?: string;
  submit?: string;
  instagram_url?: string;
  facebook_url?: string;
  twitter_url?: string;
  threads_url?: string;
  youtube_url?: string;
  website_url?: string;
}

export default function AdminEditArtistPage() {
  const router = useRouter();
  const params = useParams();
  const artistId = params?.id as string;
  const { toast } = useToast();
  const stableRouter = useMemo(() => router, [router]);
  const stableToast = useMemo(() => toast, [toast]);
  const [isLoading, setIsLoading] = useState(true);
  const [artist, setArtist] = useState<Artist | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState<string | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(
    null,
  );
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [originalCoverImageUrl, setOriginalCoverImageUrl] = useState<
    string | null
  >(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState("");
  const [originalBannerUrl, setOriginalBannerUrl] = useState<string | null>(null);
  const [coverImageMode, setCoverImageMode] = useState<"upload" | "url">(
    "upload",
  );
  const [photoMode, setPhotoMode] = useState<"upload" | "url">("upload");
  const [bannerMode, setBannerMode] = useState<"upload" | "url">("upload");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [removeCoverImage, setRemoveCoverImage] = useState(false);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isRecommended, setIsRecommended] = useState(false);
  const [visibility, setVisibility] = useState<
    "public" | "private" | "unlisted"
  >("public");
  const [discoveryPriority, setDiscoveryPriority] = useState(0);
  const [displayOrder, setDisplayOrder] = useState(0);
  const [customTheme, setCustomTheme] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [duplicateWarnings, setDuplicateWarnings] = useState<Record<string, string>>({});
  const [checkingDuplicates, setCheckingDuplicates] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  // Guarded against images.remotePatterns so an unconfigured (seeded)
  // host renders a placeholder instead of crashing next/image.
  const coverPreviewSrc =
    coverImagePreview || coverImageUrl || originalCoverImageUrl || "";
  const photoPreviewSrc =
    photoPreview || photoUrl || originalPhotoUrl || "";
  const bannerPreviewSrc =
    bannerPreview || bannerUrl || originalBannerUrl || "";

  const [formData, setFormData] = useState({
    name: "",
    display_name: "",
    slug: "",
    bio: "",
    country: "",
    genres: "",
    instagram_url: "",
    facebook_url: "",
    twitter_url: "",
    threads_url: "",
    youtube_url: "",
    website_url: "",
  });

  useEffect(() => {
    const fetchArtist = async () => {
      if (!artistId) {
        stableToast({
          title: "Error",
          description: "Artist ID not found",
          variant: "destructive",
        });
        stableRouter.push("/admin/artists");
        return;
      }
      try {
        const data = await getArtistById(artistId);
        setArtist(data);
        setOriginalPhotoUrl(data.photo_url ?? null);
        setOriginalCoverImageUrl(data.cover_image_url ?? null);
        setOriginalBannerUrl(data.banner_url ?? null);

        setFormData({
          name: data.name || "",
          display_name: data.display_name || "",
          slug: data.slug || "",
          bio: data.bio || "",
          country: data.country || "",
          genres: Array.isArray(data.genres) ? data.genres.join(", ") : "",
          instagram_url: data.instagram_url || "",
          facebook_url: data.facebook_url || "",
          twitter_url: data.twitter_url || "",
          threads_url: data.threads_url || "",
          youtube_url: data.youtube_url || "",
          website_url: data.website_url || "",
        });
        setIsVerified(data.is_verified);
        setIsActive(data.is_active);
        setIsFeatured(data.is_featured);
        setIsTrending(data.is_trending);
        setIsRecommended(data.is_recommended);
        setVisibility(data.visibility || "public");
        setDiscoveryPriority(
          typeof data.discovery_priority === "number"
            ? data.discovery_priority
            : 0,
        );
        setDisplayOrder(data.display_order || 0);
        setCustomTheme(data.custom_theme || null);
        if (data.photo_url) {
          setPhotoPreview(data.photo_url);
          setPhotoUrl(data.photo_url);
        }
        if (data.cover_image_url) {
          setCoverImagePreview(data.cover_image_url);
          setCoverImageUrl(data.cover_image_url);
        }
        if (data.banner_url) {
          setBannerPreview(data.banner_url);
          setBannerUrl(data.banner_url);
        }
      } catch (err) {
        console.error("Failed to load artist:", err);
        stableToast({
          title: "Error",
          description: "Failed to load artist",
          variant: "destructive",
        });
        stableRouter.push("/admin/artists");
      } finally {
        setIsLoading(false);
      }
    };
    fetchArtist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistId]);

  const _photoInputRef = useRef<HTMLInputElement>(null);
  const _coverImageInputRef = useRef<HTMLInputElement>(null);
  const _bannerInputRef = useRef<HTMLInputElement>(null);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as keyof FormErrors];
        return next;
      });
    }

    // Check duplicate social links in real-time
    const socialKeys = ["instagram_url", "facebook_url", "twitter_url", "threads_url", "youtube_url", "website_url"];
    if (socialKeys.includes(field)) {
      if (duplicateWarnings[field]) {
        setDuplicateWarnings((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
      if (value.trim()) {
        setCheckingDuplicates((prev) => ({ ...prev, [field]: true }));
        checkDuplicateSocialLink(value.trim(), artistId).then((res) => {
          setCheckingDuplicates((prev) => ({ ...prev, [field]: false }));
          if (res.isDuplicate) {
            setDuplicateWarnings((prev) => ({
              ...prev,
              [field]: `This URL is already assigned to "${res.duplicateArtistName}"`,
            }));
          }
        }).catch(() => {
          setCheckingDuplicates((prev) => ({ ...prev, [field]: false }));
        });
      }
    }
  };

  const handleReset = () => {
    if (!artist) return;
    setFormData({
      name: artist.name || "",
      display_name: artist.display_name || "",
      slug: artist.slug || "",
      bio: artist.bio || "",
      country: artist.country || "",
      genres: Array.isArray(artist.genres) ? artist.genres.join(", ") : "",
      instagram_url: artist.instagram_url || "",
      facebook_url: artist.facebook_url || "",
      twitter_url: artist.twitter_url || "",
      threads_url: artist.threads_url || "",
      youtube_url: artist.youtube_url || "",
      website_url: artist.website_url || "",
    });
    setIsVerified(artist.is_verified);
    setIsActive(artist.is_active);
    setIsFeatured(artist.is_featured);
    setIsTrending(artist.is_trending);
    setIsRecommended(artist.is_recommended);
    setVisibility(artist.visibility || "public");
    setDiscoveryPriority(artist.discovery_priority || 0);
    setDisplayOrder(artist.display_order || 0);
    setCustomTheme(artist.custom_theme || null);
    setPhotoPreview(artist.photo_url || null);
    setPhotoUrl(artist.photo_url || "");
    setCoverImagePreview(artist.cover_image_url || null);
    setCoverImageUrl(artist.cover_image_url || "");
    setBannerPreview(artist.banner_url || null);
    setBannerUrl(artist.banner_url || "");
    setPhotoFile(null);
    setCoverImageFile(null);
    setBannerFile(null);
    setRemovePhoto(false);
    setRemoveCoverImage(false);
    setRemoveBanner(false);
    setHasUnsavedChanges(false);
    setErrors({});
    stableToast({
      title: "Reset",
      description: "Form has been reset to last saved values",
    });
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      setShowCancelDialog(true);
    } else {
      stableRouter.back();
    }
  };

  const confirmCancel = () => {
    setShowCancelDialog(false);
    stableRouter.back();
  };

  const validateImage = useCallback((file: File): string | null => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      return `Invalid format: ${file.type}. Allowed: JPG, PNG, WEBP`;
    }
    if (file.size > 5 * 1024 * 1024) {
      return `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Max: 5MB`;
    }
    return null;
  }, []);

  const handlePhotoSelect = useCallback(
    (file: File | null) => {
      if (!file) return;
      const error = validateImage(file);
      if (error) {
        setErrors((prev) => ({ ...prev, photo: error }));
        return;
      }
      if (photoPreview && photoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setPhotoUrl("");
      setRemovePhoto(false);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    },
    [validateImage, photoPreview],
  );

  const handleCoverImageSelect = useCallback(
    (file: File | null) => {
      if (!file) return;
      const error = validateImage(file);
      if (error) {
        setErrors((prev) => ({ ...prev, coverImage: error }));
        return;
      }
      if (coverImagePreview && coverImagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(coverImagePreview);
      }
      setCoverImageFile(file);
      setCoverImagePreview(URL.createObjectURL(file));
      setCoverImageUrl("");
      setRemoveCoverImage(false);
      setHasUnsavedChanges(true);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.coverImage;
        return next;
      });
    },
    [validateImage, coverImagePreview],
  );

  const handleBannerSelect = useCallback(
    (file: File | null) => {
      if (!file) return;
      const error = validateImage(file);
      if (error) {
        setErrors((prev) => ({ ...prev, banner: error }));
        return;
      }
      if (bannerPreview && bannerPreview.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreview);
      }
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
      setBannerUrl("");
      setRemoveBanner(false);
      setHasUnsavedChanges(true);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.banner;
        return next;
      });
    },
    [validateImage, bannerPreview],
  );

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "Artist name is required";
    }
    if (!photoFile && !photoUrl && !artist?.photo_url && !removePhoto) {
      newErrors.photo = "Please upload a photo or provide a photo URL";
    }

    // Format validation for social links
    const socialFields = [
      { key: "instagram_url", label: "Instagram" },
      { key: "facebook_url", label: "Facebook" },
      { key: "twitter_url", label: "Twitter / X" },
      { key: "threads_url", label: "Threads" },
      { key: "youtube_url", label: "YouTube" },
      { key: "website_url", label: "Website" },
    ] as const;

    for (const { key, label } of socialFields) {
      const val = formData[key]?.trim();
      if (val) {
        try {
          const testUrl = val.startsWith("http://") || val.startsWith("https://") ? val : `https://${val}`;
          new URL(testUrl);
        } catch {
          newErrors[key] = `Invalid ${label} URL format`;
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", formData.name.trim());
      if (formData.display_name.trim())
        payload.append("display_name", formData.display_name.trim());
      if (formData.slug.trim()) payload.append("slug", formData.slug.trim());
      if (formData.bio.trim()) payload.append("bio", formData.bio.trim());
      if (formData.country.trim())
        payload.append("country", formData.country.trim());
      if (formData.genres.trim())
        payload.append("genres", formData.genres.trim());
      if (formData.instagram_url.trim())
        payload.append("instagram_url", formData.instagram_url.trim());
      if (formData.facebook_url.trim())
        payload.append("facebook_url", formData.facebook_url.trim());
      if (formData.twitter_url.trim())
        payload.append("twitter_url", formData.twitter_url.trim());
      if (formData.threads_url.trim())
        payload.append("threads_url", formData.threads_url.trim());
      if (formData.youtube_url.trim())
        payload.append("youtube_url", formData.youtube_url.trim());
      if (formData.website_url.trim())
        payload.append("website_url", formData.website_url.trim());
      payload.append("is_verified", String(isVerified));
      payload.append("is_active", String(isActive));
      payload.append("is_featured", String(isFeatured));
      payload.append("is_trending", String(isTrending));
      payload.append("is_recommended", String(isRecommended));
      payload.append("published", String(artist?.published ?? true));
      payload.append("visibility", visibility);
      payload.append("discovery_priority", String(discoveryPriority));
      payload.append("display_order", String(displayOrder));
      if (photoMode === "url") {
        if (photoUrl.trim()) {
          payload.append("photo_url", photoUrl.trim());
        } else if (removePhoto || !photoUrl.trim()) {
          payload.append("remove_photo", "true");
        }
      }
      if (coverImageMode === "url") {
        if (coverImageUrl.trim()) {
          payload.append("cover_image_url", coverImageUrl.trim());
        } else if (removeCoverImage || !coverImageUrl.trim()) {
          payload.append("remove_cover_image", "true");
        }
      }
      if (bannerMode === "url") {
        if (bannerUrl.trim()) {
          payload.append("banner_url", bannerUrl.trim());
        } else if (removeBanner || !bannerUrl.trim()) {
          payload.append("remove_banner", "true");
        }
      }
      if (photoFile) payload.append("photo_file", photoFile);
      if (coverImageFile) payload.append("cover_image_file", coverImageFile);
      if (bannerFile) payload.append("banner_file", bannerFile);
      if (removePhoto) payload.append("remove_photo", "true");
      if (removeCoverImage) payload.append("remove_cover_image", "true");
      if (removeBanner) payload.append("remove_banner", "true");
      if (customTheme)
        payload.append("customTheme", JSON.stringify(customTheme));

      const result = await updateArtist(artistId, payload);
      if (!result.success) {
        throw new Error(result.error || "Failed to update artist");
      }
      setHasUnsavedChanges(false);
      stableToast({
        title: "Artist Updated!",
        description: `${formData.name} has been updated successfully.`,
      });
      stableRouter.push("/admin/artists");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      stableToast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex flex-col overflow-hidden bg-[#050510]">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute -left-40 -top-40 size-96 rounded-full bg-violet-600/20 blur-[120px]" />
          <div className="absolute top-1/3 -right-20 size-80 rounded-full bg-cyan-500/15 blur-[100px]" />
          <div className="absolute bottom-20 left-1/3 size-64 rounded-full bg-fuchsia-500/10 blur-[90px]" />
        </div>
        <div className="relative z-10 mx-auto flex-1 w-full max-w-[1600px] px-4 py-4 sm:px-6">
          <div className="mb-6 flex items-center gap-4">
            <ArrowLeft className="size-5 text-violet-300/50" />
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                Edit Artist
              </h1>
              <p className="text-violet-300/70">Update artist details</p>
            </div>
          </div>
          <div className="flex items-center justify-center py-20">
            <Loader2 className="size-8 animate-spin text-violet-400" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-[#050510]">
      {/* Ambient Background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 -top-40 size-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-20 size-80 rounded-full bg-cyan-500/15 blur-[100px]" />
        <div className="absolute bottom-20 left-1/3 size-64 rounded-full bg-fuchsia-500/10 blur-[90px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 shrink-0 border-b border-violet-500/20 bg-[#050510]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="size-9 rounded-full border border-violet-500/20 bg-violet-950/40 text-violet-300 hover:text-tx-hover hover:bg-violet-950/60 transition-all"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="size-12 rounded-xl overflow-hidden border-2 border-violet-500/30 bg-violet-950/40">
                    <MediaImage
                      src={photoPreviewSrc}
                      alt={artist?.name || "Artist"}
                      aspectRatio="square"
                      fallbackType="artist"
                      className="border-0"
                      sizes="48px"
                    />
                  </div>
                  {isVerified && (
                    <div className="absolute -bottom-1 -right-1 size-5 rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center border-2 border-[#050510]">
                      <CheckCircle2 className="size-3 text-tx-secondary" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent sm:text-xl truncate">
                    {artist?.display_name || artist?.name || "Edit Artist"}
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-violet-300/70 hidden sm:inline">ID: {artistId.slice(0, 8)}...</span>
                    <span className="text-violet-500/30 hidden sm:inline">•</span>
                    <span className={`text-xs font-medium ${artist?.published ? "text-emerald-400" : "text-amber-400"}`}>
                      {artist?.published ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewOpen(true)}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
              >
                <Eye className="mr-2 size-4" />
                Preview
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={!hasUnsavedChanges}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30 disabled:opacity-50"
              >
                <RotateCcw className="mr-2 size-4" />
                Reset
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="edit-artist-form"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 shadow-lg shadow-purple-500/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 size-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex-1 w-full max-w-[1600px] px-4 py-6 sm:px-6">
        <form id="edit-artist-form" onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Left Sidebar - Artist Profile Preview */}
        <div className="space-y-5 order-2 lg:order-1">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-4 flex items-center gap-2">
              <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600">
                <User className="size-4 text-tx-secondary" />
              </div>
              <h2 className="text-sm font-semibold text-tx-heading">Profile Preview</h2>
            </div>

            <div className="space-y-4">
              {/* Banner Image */}
              {bannerPreviewSrc && (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-violet-500/30 bg-violet-950/60">
                  <MediaImage
                    src={bannerPreviewSrc}
                    alt="Banner"
                    aspectRatio="video"
                    fallbackType="banner"
                    className="border-0"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                  />
                </div>
              )}

              {/* Profile Photo */}
              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border-2 border-violet-500/30 bg-violet-950/60">
                <MediaImage
                  src={photoPreviewSrc}
                  alt={formData.display_name || formData.name || "Artist"}
                  aspectRatio="square"
                  fallbackType="artist"
                  className="border-0"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                />
              </div>

              {/* Artist Name */}
              <div className="text-center">
                <h3 className="text-lg font-semibold text-tx-heading truncate">
                  {formData.display_name || formData.name || "Artist Name"}
                </h3>
                {isVerified && (
                  <div className="flex items-center justify-center gap-1 mt-1">
                    <CheckCircle2 className="size-3 text-cyan-400" />
                    <span className="text-xs text-cyan-400">Verified Artist</span>
                  </div>
                )}
              </div>

              {/* Bio Preview */}
              {formData.bio && (
                <div className="text-center">
                  <p className="text-xs text-violet-300/70 line-clamp-3 leading-relaxed">
                    {formData.bio}
                  </p>
                </div>
              )}

              {/* Genres Preview */}
              {formData.genres && (
                <div className="flex flex-wrap gap-1 justify-center">
                  {formData.genres.split(",").map((genre, i) => (
                    <span
                      key={i}
                      className="text-[9px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300/80"
                    >
                      {genre.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* Status Badges */}
              <div className="flex flex-wrap gap-2 justify-center">
                {artist?.published && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Published
                  </span>
                )}
                {isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1 text-[10px] font-medium text-fuchsia-400">
                    <Star className="size-3" />
                    Featured
                  </span>
                )}
                {isTrending && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-400">
                    <TrendingUp className="size-3" />
                    Trending
                  </span>
                )}
                {isRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[10px] font-medium text-violet-400">
                    <Sparkles className="size-3" />
                    Recommended
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-5 backdrop-blur-sm"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-violet-950/40 p-3 text-center">
                <p className="text-2xl font-bold text-tx-heading">{artist?.followers || 0}</p>
                <p className="text-[10px] text-violet-300/70">Followers</p>
              </div>
              <div className="rounded-xl bg-violet-950/40 p-3 text-center">
                <p className="text-2xl font-bold text-tx-heading">{artist?.plays || 0}</p>
                <p className="text-[10px] text-violet-300/70">Plays</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right Column - Form */}
        <div className="space-y-5 order-1 lg:order-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                <User className="size-5 text-tx-secondary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-tx-heading">Basic Information</h2>
                <p className="text-xs text-violet-300/70">Artist details and biography</p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
            <StudioInput
              label="Artist Name *"
              icon={<User className="size-3.5" />}
              value={formData.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Enter artist name"
              error={errors.name}
            />

            <StudioInput
              label="Display Name"
              icon={<Mic2 className="size-3.5" />}
              value={formData.display_name}
              onChange={(e) => updateField("display_name", e.target.value)}
              placeholder="Stage name (optional)"
            />

            <StudioInput
              label="Slug"
              icon={<Link2 className="size-3.5" />}
              value={formData.slug}
              onChange={(e) =>
                updateField(
                  "slug",
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "-")
                    .replace(/-+/g, "-")
                    .trim(),
                )
              }
              placeholder="artist-slug"
            />

            <StudioInput
              label="Country"
              icon={<Globe className="size-3.5" />}
              value={formData.country}
              onChange={(e) => updateField("country", e.target.value)}
              placeholder="Country"
            />

            <StudioInput
              label="Genres"
              icon={<Tag className="size-3.5" />}
              value={formData.genres}
              onChange={(e) => updateField("genres", e.target.value)}
              placeholder="e.g. Pop, Rock, Electronic"
            />

            <div className="sm:col-span-2">
              <StudioTextarea
                label="Bio"
                icon={<FileText className="size-3.5" />}
                value={formData.bio}
                onChange={(e) => updateField("bio", e.target.value)}
                placeholder="Artist biography..."
                rows={4}
              />
            </div>
          </div>
          </motion.div>

          {/* Social Media & Official Links */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-600">
                  <Share2 className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-tx-heading">Official Social & Web Links</h2>
                  <p className="text-xs text-violet-300/70">
                    Verified artist profiles only. Empty fields remain null.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/20 flex items-center gap-1.5">
                  <Shield className="size-3 text-cyan-400" />
                  Duplicate Protection Active
                </span>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {[
                {
                  key: "instagram_url",
                  label: "Instagram URL",
                  icon: <FaInstagram className="size-3.5 text-pink-400" />,
                  placeholder: "https://instagram.com/...",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
                {
                  key: "youtube_url",
                  label: "YouTube URL",
                  icon: <FaYoutube className="size-3.5 text-red-400" />,
                  placeholder: "https://youtube.com/@...",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
                {
                  key: "facebook_url",
                  label: "Facebook URL",
                  icon: <FaFacebook className="size-3.5 text-blue-400" />,
                  placeholder: "https://facebook.com/...",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
                {
                  key: "twitter_url",
                  label: "Twitter / X URL",
                  icon: <FaTwitter className="size-3.5 text-sky-400" />,
                  placeholder: "https://x.com/...",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
                {
                  key: "threads_url",
                  label: "Threads URL",
                  icon: <Link2 className="size-3.5 text-violet-400" />,
                  placeholder: "https://threads.net/@...",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
                {
                  key: "website_url",
                  label: "Official Website URL",
                  icon: <Globe className="size-3.5 text-emerald-400" />,
                  placeholder: "https://artist-website.com",
                  isEvidenceVerified: Boolean(artist?.metadata && (artist.metadata as Record<string, unknown>).social_profiles_source),
                },
              ].map(({ key, label, icon, placeholder, isEvidenceVerified }) => {
                const value = (formData as Record<string, string>)[key] || "";
                const isFieldEmpty = !value.trim();
                const warning = duplicateWarnings[key];
                const isChecking = checkingDuplicates[key];
                const error = errors[key as keyof FormErrors];

                return (
                  <div key={key} className={key === "website_url" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium text-violet-300/80 flex items-center gap-1.5">
                        {icon}
                        {label}
                      </Label>
                      {/* Status Badges */}
                      <div className="flex items-center gap-1.5">
                        {isChecking ? (
                          <span className="text-[10px] text-violet-400 flex items-center gap-1">
                            <Loader2 className="size-2.5 animate-spin" /> checking...
                          </span>
                        ) : isFieldEmpty ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20 font-medium">
                            Missing
                          </span>
                        ) : warning ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1">
                            <AlertTriangle className="size-2.5 text-amber-400" /> Duplicate Detected
                          </span>
                        ) : isEvidenceVerified ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium flex items-center gap-1">
                            <CheckCircle2 className="size-2.5 text-emerald-400" /> Verified
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-medium flex items-center gap-1">
                            <CheckCircle2 className="size-2.5 text-cyan-400" /> Entered
                          </span>
                        )}
                      </div>
                    </div>

                    <StudioInput
                      label=""
                      icon={null}
                      value={value}
                      onChange={(e) => updateField(key, e.target.value)}
                      placeholder={placeholder}
                      error={error}
                    />

                    {warning && (
                      <p className="text-xs text-amber-300/90 flex items-center gap-1 bg-amber-500/10 px-2.5 py-1.5 rounded-lg border border-amber-500/20">
                        <AlertTriangle className="size-3.5 text-amber-400 shrink-0" />
                        {warning}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Artist Images */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                <User className="size-5 text-tx-secondary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-tx-heading">Artist Images</h2>
                <p className="text-xs text-violet-300/70">Profile and cover images</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2 lg:grid-cols-3">
              {/* Profile Photo */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoMode("upload")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      photoMode === "upload"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoMode("url")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      photoMode === "url"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    URL
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {photoMode === "upload" ? (
                    <motion.div
                      key="photo-upload"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                    >
                      <StudioUploader
                        label="Profile Photo"
                        accept="image/jpeg,image/png,image/webp"
                        maxSizeMB={5}
                        previewUrl={photoPreview}
                        fallbackType="artist"
                        aspectRatio="square"
                        showLargePreview={true}
                        onChange={handlePhotoSelect}
                        onUpload={() => _photoInputRef.current?.click()}
                        onRemove={() => {
                          if (photoPreview && photoPreview.startsWith("blob:")) {
                            URL.revokeObjectURL(photoPreview);
                          }
                          setPhotoFile(null);
                          setPhotoPreview(null);
                          setPhotoUrl("");
                          setRemovePhoto(true);
                          setHasUnsavedChanges(true);
                        }}
                        error={errors.photo}
                      />
                      <input
                        ref={_photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handlePhotoSelect(e.target.files?.[0] || null)}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="photo-url"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-2"
                    >
                      <StudioInput
                        label="Photo URL"
                        placeholder="https://example.com/photo.jpg"
                        value={photoUrl}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setRemovePhoto(false);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.photo;
                            return next;
                          });
                        }}
                        error={errors.photo}
                      />
                      {photoUrl && (
                        <ImagePreview
                          src={photoUrl}
                          alt="Photo preview"
                          fallbackType="artist"
                          onRemove={() => {
                            setPhotoUrl("");
                            setRemovePhoto(true);
                            setHasUnsavedChanges(true);
                          }}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Cover Image */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCoverImageMode("upload")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      coverImageMode === "upload"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverImageMode("url")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      coverImageMode === "url"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    URL
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {coverImageMode === "upload" ? (
                    <motion.div
                      key="cover-upload"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                    >
                      <StudioUploader
                        label="Cover Image"
                        accept="image/jpeg,image/png,image/webp"
                        maxSizeMB={5}
                        previewUrl={coverImagePreview}
                        fallbackType="banner"
                        aspectRatio="video"
                        showLargePreview={true}
                        onChange={handleCoverImageSelect}
                        onUpload={() => _coverImageInputRef.current?.click()}
                        onRemove={() => {
                          if (
                            coverImagePreview &&
                            coverImagePreview.startsWith("blob:")
                          ) {
                            URL.revokeObjectURL(coverImagePreview);
                          }
                          setCoverImageFile(null);
                          setCoverImagePreview(null);
                          setCoverImageUrl("");
                          setRemoveCoverImage(true);
                          setHasUnsavedChanges(true);
                        }}
                        error={errors.coverImage}
                      />
                      <input
                        ref={_coverImageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleCoverImageSelect(e.target.files?.[0] || null)}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="cover-url"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-2"
                    >
                      <StudioInput
                        label="Cover Image URL"
                        placeholder="https://example.com/cover.jpg"
                        value={coverImageUrl}
                        onChange={(e) => {
                          setCoverImageUrl(e.target.value);
                          setRemoveCoverImage(false);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.coverImage;
                            return next;
                          });
                        }}
                        error={errors.coverImage}
                      />
                      {coverImageUrl && (
                        <ImagePreview
                          src={coverImageUrl}
                          alt="Cover preview"
                          fallbackType="banner"
                          aspectRatio="video"
                          onRemove={() => {
                            setCoverImageUrl("");
                            setRemoveCoverImage(true);
                            setHasUnsavedChanges(true);
                          }}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Banner Image */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBannerMode("upload")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      bannerMode === "upload"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerMode("url")}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-lg border text-sm font-medium transition-all",
                      bannerMode === "url"
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-violet-500/20 text-violet-300/70",
                    )}
                  >
                    URL
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {bannerMode === "upload" ? (
                    <motion.div
                      key="banner-upload"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                    >
                      <StudioUploader
                        label="Banner Image"
                        accept="image/jpeg,image/png,image/webp"
                        maxSizeMB={5}
                        previewUrl={bannerPreview}
                        fallbackType="banner"
                        aspectRatio="video"
                        showLargePreview={true}
                        onChange={handleBannerSelect}
                        onUpload={() => _bannerInputRef.current?.click()}
                        onRemove={() => {
                          if (bannerPreview && bannerPreview.startsWith("blob:")) {
                            URL.revokeObjectURL(bannerPreview);
                          }
                          setBannerFile(null);
                          setBannerPreview(null);
                          setBannerUrl("");
                          setRemoveBanner(true);
                          setHasUnsavedChanges(true);
                        }}
                        error={errors.banner}
                      />
                      <input
                        ref={_bannerInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleBannerSelect(e.target.files?.[0] || null)}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="banner-url"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-2"
                    >
                      <StudioInput
                        label="Banner Image URL"
                        placeholder="https://example.com/banner.jpg"
                        value={bannerUrl}
                        onChange={(e) => {
                          setBannerUrl(e.target.value);
                          setRemoveBanner(false);
                          setHasUnsavedChanges(true);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.banner;
                            return next;
                          });
                        }}
                        error={errors.banner}
                      />
                      {bannerUrl && (
                        <ImagePreview
                          src={bannerUrl}
                          alt="Banner preview"
                          fallbackType="banner"
                          aspectRatio="video"
                          onRemove={() => {
                            setBannerUrl("");
                            setHasUnsavedChanges(true);
                          }}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* Status & Visibility */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                <Shield className="size-5 text-tx-secondary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-tx-heading">Status & Visibility</h2>
                <p className="text-xs text-violet-300/70">Artist visibility and discovery settings</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
            <StudioToggle
              label="Verified"
              icon={Eye}
              checked={isVerified}
              onCheckedChange={(v) => { setIsVerified(v); setHasUnsavedChanges(true); }}
              description="Artist is verified"
            />

            <StudioToggle
              label="Active"
              icon={CheckCircle2}
              checked={isActive}
              onCheckedChange={(v) => { setIsActive(v); setHasUnsavedChanges(true); }}
              description="Artist is active"
            />

            <StudioToggle
              label="Featured"
              icon={Shield}
              checked={isFeatured}
              onCheckedChange={(v) => { setIsFeatured(v); setHasUnsavedChanges(true); }}
              description="Show in featured"
            />

            <StudioToggle
              label="Trending"
              icon={TrendingUp}
              checked={isTrending}
              onCheckedChange={(v) => { setIsTrending(v); setHasUnsavedChanges(true); }}
              description="Surface in trending charts"
            />

            <StudioToggle
              label="Recommended"
              icon={Sparkles}
              checked={isRecommended}
              onCheckedChange={(v) => { setIsRecommended(v); setHasUnsavedChanges(true); }}
              description="Include in recommendations"
            />
            </div>

            <div className="grid gap-6 pt-2">
              <StudioSegmentedControl
              label="Visibility"
              description={
                visibility === "public"
                  ? "Artist appears on the public TuneX website"
                  : "Artist stays in admin panel, hidden from public"
              }
              options={[
                { value: "public", label: "Public" },
                { value: "unlisted", label: "Unlisted" },
                { value: "private", label: "Private" },
              ]}
              value={visibility}
              onChange={(v) => {
                setVisibility(v as "public" | "private" | "unlisted");
                setHasUnsavedChanges(true);
              }}
              icon={<Eye className="size-5 text-violet-400" />}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <StudioSegmentedControl
                  label="Discovery Priority"
                  description="How strongly this artist is prioritized."
                  options={[
                    { value: "0", label: "Normal" },
                    { value: "10", label: "High" },
                    { value: "50", label: "Priority" },
                  ]}
                  value={String(discoveryPriority)}
                  onChange={(v) => {
                    setDiscoveryPriority(parseInt(v, 10));
                    setHasUnsavedChanges(true);
                  }}
                  icon={<Globe className="size-5 text-violet-400" />}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-[#c4b5fd]">
                  Display Order
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => {
                    setDisplayOrder(
                      Math.max(0, parseInt(e.target.value || "0", 10) || 0),
                    );
                    setHasUnsavedChanges(true);
                  }}
                  className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                />
                <p className="text-[11px] text-[#8B5CF6]/50">
                  Higher numbers appear first.
                </p>
              </div>
            </div>
            </div>
          </motion.div>

          {/* Artist Theme */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
                <Sparkles className="size-5 text-tx-secondary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-tx-heading">Artist Theme</h2>
                <p className="text-xs text-violet-300/70">Customize the artist appearance</p>
              </div>
            </div>

            {errors.submit && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4"
              >
                <p className="text-sm text-cyan-400 flex items-center gap-2">
                  <AlertCircle className="size-4" />
                  {errors.submit}
                </p>
              </motion.div>
            )}

            <MixColorThemeEditor
              value={customTheme}
              onChange={(v) => { setCustomTheme(v); setHasUnsavedChanges(true); }}
              previewMode="artist"
            />
          </motion.div>
        </div>
      </form>

      {/* Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="bg-[#111A32] border-violet-500/20 text-tx-heading max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Artist Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Banner Preview */}
            {bannerPreviewSrc && (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-violet-500/30 bg-violet-950/60">
                <MediaImage
                  src={bannerPreviewSrc}
                  alt="Banner"
                  aspectRatio="video"
                  fallbackType="banner"
                  className="border-0"
                />
              </div>
            )}

            <div className="flex justify-center">
              <ArtistCard
                artist={{
                  id: artistId,
                  name: formData.name || artist?.name || "",
                  image: photoPreviewSrc || undefined,
                  cover_image_url: bannerPreviewSrc || coverPreviewSrc || undefined,
                  followers: artist?.followers,
                  bio: formData.bio || artist?.bio || undefined,
                  is_verified: isVerified,
                  genres: formData.genres ? formData.genres.split(",").map(g => g.trim()).filter(Boolean) : artist?.genres,
                  slug: formData.slug || artist?.slug || undefined,
                  custom_theme: customTheme,
                }}
              />
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-violet-200/90">Social Media Links</h3>
              <div className="grid gap-2">
                {formData.instagram_url && (
                  <a
                    href={formData.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-violet-300/70 hover:text-tx-hover transition-colors"
                  >
                    <FaInstagram className="size-4 text-pink-400" />
                    {formData.instagram_url}
                  </a>
                )}
                {formData.facebook_url && (
                  <a
                    href={formData.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-violet-300/70 hover:text-tx-hover transition-colors"
                  >
                    <FaFacebook className="size-4 text-blue-400" />
                    {formData.facebook_url}
                  </a>
                )}
                {formData.twitter_url && (
                  <a
                    href={formData.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-violet-300/70 hover:text-tx-hover transition-colors"
                  >
                    <FaTwitter className="size-4 text-sky-400" />
                    {formData.twitter_url}
                  </a>
                )}
                {formData.youtube_url && (
                  <a
                    href={formData.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-violet-300/70 hover:text-tx-hover transition-colors"
                  >
                    <FaYoutube className="size-4 text-red-400" />
                    {formData.youtube_url}
                  </a>
                )}
                {formData.website_url && (
                  <a
                    href={formData.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-violet-300/70 hover:text-tx-hover transition-colors"
                  >
                    <Globe className="size-4 text-violet-400" />
                    {formData.website_url}
                  </a>
                )}
                {!formData.instagram_url && !formData.facebook_url && !formData.twitter_url && !formData.youtube_url && !formData.website_url && (
                  <p className="text-xs text-violet-300/50">No social media links added</p>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-violet-200/90">Status & Visibility</h3>
              <div className="flex flex-wrap gap-2">
                {isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-400">
                    <CheckCircle2 className="size-3" />
                    Verified
                  </span>
                )}
                {isActive && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Active
                  </span>
                )}
                {isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1 text-[10px] font-medium text-fuchsia-400">
                    <Star className="size-3" />
                    Featured
                  </span>
                )}
                {isTrending && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-medium text-cyan-400">
                    <TrendingUp className="size-3" />
                    Trending
                  </span>
                )}
                {isRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[10px] font-medium text-violet-400">
                    <Sparkles className="size-3" />
                    Recommended
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[10px] font-medium text-violet-300/70">
                  <Eye className="size-3" />
                  {visibility.charAt(0).toUpperCase() + visibility.slice(1)}
                </span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <UnsavedChangesDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={confirmCancel}
      />
      </main>
    </div>
  );
}
