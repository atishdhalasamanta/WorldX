"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createArtist, checkDuplicateSocialLink } from "../../actions/artists";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  Upload,
  X,
  Loader2,
  Mic2,
  ImageIcon,
  Link2,
  AlertCircle,
  Globe,
  Tag,
  FileText,
  User,
  Palette,
  Music2,
  Play,
  Share2,
  CheckCircle2,
  Sparkles,
  Shield,
  Star,
  Activity,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { FaInstagram, FaFacebook, FaTwitter, FaYoutube } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { MediaImage } from "@/components/media/MediaImage";
import { ColorLab, useStudioDraft, appearanceDraftToTuneXTheme } from "@/components/studio";

interface FormErrors {
  name?: string;
  photo?: string;
  coverImage?: string;
  submit?: string;
  instagram_url?: string;
  facebook_url?: string;
  twitter_url?: string;
  threads_url?: string;
  youtube_url?: string;
  website_url?: string;
}

const SOCIAL_FIELDS = [
  { key: "instagram_url", label: "Instagram", icon: FaInstagram, placeholder: "https://instagram.com/..." },
  { key: "facebook_url", label: "Facebook", icon: FaFacebook, placeholder: "https://facebook.com/..." },
  { key: "twitter_url", label: "Twitter / X", icon: FaTwitter, placeholder: "https://x.com/..." },
  { key: "youtube_url", label: "YouTube", icon: FaYoutube, placeholder: "https://youtube.com/@..." },
  { key: "threads_url", label: "Threads", icon: FaTwitter, placeholder: "https://threads.net/@..." },
  { key: "website_url", label: "Website", icon: Globe, placeholder: "https://artist-website.com" },
] as const;

export default function AdminAddArtistPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState("");

  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverImageMode, setCoverImageMode] = useState<"upload" | "url">("upload");

  const [photoMode, setPhotoMode] = useState<"upload" | "url">("upload");
  const [bannerMode, _setBannerMode] = useState<"upload" | "url">("upload");

  const [isVerified, _setIsVerified] = useState(false);
  const [isActive, _setIsActive] = useState(true);
  const [isFeatured, _setIsFeatured] = useState(false);
  const [isTrending, _setIsTrending] = useState(false);
  const [isRecommended, _setIsRecommended] = useState(false);
  const [published, _setPublished] = useState(true);
  const [visibility, _setVisibility] = useState<"public" | "private" | "unlisted">("public");
  const [discoveryPriority, _setDiscoveryPriority] = useState(0);
  const [displayOrder, _setDisplayOrder] = useState(0);
  const [duplicateWarnings, setDuplicateWarnings] = useState<Record<string, string>>({});
  const [checkingDuplicates, setCheckingDuplicates] = useState<Record<string, boolean>>({});

  const appearanceDraft = useStudioDraft();

  const [errors, setErrors] = useState<FormErrors>({});

  const photoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const photoDragCounter = useRef(0);
  const bannerDragCounter = useRef(0);
  const coverDragCounter = useRef(0);

  const [formData, setFormData] = useState({
    name: "",
    display_name: "",
    slug: "",
    bio: "",
    country: "",
    genres: "",
    social_links: "",
    instagram_url: "",
    facebook_url: "",
    twitter_url: "",
    threads_url: "",
    youtube_url: "",
    website_url: "",
  });

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as keyof FormErrors];
        return next;
      });
    }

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
        checkDuplicateSocialLink(value.trim()).then((res) => {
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

  const handlePhotoSelect = useCallback((file: File | null) => {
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
    setErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
  }, [validateImage, photoPreview]);

  const handleBannerSelect = useCallback((file: File | null) => {
    if (!file) return;
    const error = validateImage(file);
    if (error) {
      setErrors((prev) => ({ ...prev, coverImage: error }));
      return;
    }
    if (bannerPreview && bannerPreview.startsWith("blob:")) {
      URL.revokeObjectURL(bannerPreview);
    }
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    setBannerUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.coverImage;
      return next;
    });
  }, [validateImage, bannerPreview]);

  const handleCoverImageSelect = useCallback((file: File | null) => {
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
    setErrors((prev) => {
      const next = { ...prev };
      delete next.coverImage;
      return next;
    });
  }, [validateImage, coverImagePreview]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
      if (bannerPreview && bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview);
      if (coverImagePreview && coverImagePreview.startsWith("blob:")) URL.revokeObjectURL(coverImagePreview);
    };
  }, [photoPreview, bannerPreview, coverImagePreview]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent, counterRef: { current: number }) => {
    e.preventDefault();
    e.stopPropagation();
    counterRef.current++;
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent, counterRef: { current: number }) => {
    e.preventDefault();
    e.stopPropagation();
    counterRef.current--;
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, type: "photo" | "banner" | "cover") => {
    e.preventDefault();
    e.stopPropagation();
    if (type === "photo") photoDragCounter.current = 0;
    if (type === "banner") bannerDragCounter.current = 0;
    if (type === "cover") coverDragCounter.current = 0;

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      if (type === "photo") handlePhotoSelect(files[0]);
      else if (type === "banner") handleBannerSelect(files[0]);
      else handleCoverImageSelect(files[0]);
    }
  }, [handlePhotoSelect, handleBannerSelect, handleCoverImageSelect]);

  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Artist name is required";
    }

    if (!photoFile && !photoUrl.trim()) {
      newErrors.photo = "Please upload a photo or provide a photo URL";
    }

    for (const { key, label } of SOCIAL_FIELDS) {
      const val = (formData as Record<string, string>)[key]?.trim();
      if (val) {
        try {
          const testUrl = val.startsWith("http://") || val.startsWith("https://") ? val : `https://${val}`;
          new URL(testUrl);
        } catch {
          newErrors[key as keyof FormErrors] = `Invalid ${label} URL format`;
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, photoFile, photoUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("name", formData.name.trim());
      if (formData.display_name.trim()) payload.append("display_name", formData.display_name.trim());
      if (formData.slug.trim()) payload.append("slug", formData.slug.trim());
      if (formData.bio.trim()) payload.append("bio", formData.bio.trim());
      if (formData.country.trim()) payload.append("country", formData.country.trim());
      if (formData.genres.trim()) payload.append("genres", formData.genres.trim());
      if (formData.instagram_url.trim()) payload.append("instagram_url", formData.instagram_url.trim());
      if (formData.facebook_url.trim()) payload.append("facebook_url", formData.facebook_url.trim());
      if (formData.twitter_url.trim()) payload.append("twitter_url", formData.twitter_url.trim());
      if (formData.threads_url.trim()) payload.append("threads_url", formData.threads_url.trim());
      if (formData.youtube_url.trim()) payload.append("youtube_url", formData.youtube_url.trim());
      if (formData.website_url.trim()) payload.append("website_url", formData.website_url.trim());

      payload.append("is_verified", String(isVerified));
      payload.append("is_active", String(isActive));
      payload.append("is_featured", String(isFeatured));
      payload.append("is_trending", String(isTrending));
      payload.append("is_recommended", String(isRecommended));
      payload.append("published", String(published));
      payload.append("visibility", visibility);
      payload.append("discovery_priority", String(discoveryPriority));
      payload.append("display_order", String(displayOrder));

      if (photoMode === "url" && photoUrl.trim()) {
        payload.append("photo_url", photoUrl.trim());
      }
      if (bannerMode === "url" && bannerUrl.trim()) {
        payload.append("banner_url", bannerUrl.trim());
      }
      if (coverImageMode === "url" && coverImageUrl.trim()) {
        payload.append("cover_image_url", coverImageUrl.trim());
      }

      if (photoFile) payload.append("photo_file", photoFile);
      if (bannerFile) payload.append("banner_file", bannerFile);
      if (coverImageFile) payload.append("cover_image_file", coverImageFile);
      if (appearanceDraft.draft) payload.append("customTheme", JSON.stringify(appearanceDraftToTuneXTheme(appearanceDraft.draft)));

      const result = await createArtist(payload);

      if (!result.success) {
        throw new Error(result.error || "Failed to create artist");
      }

      toast({
        title: "Artist Created!",
        description: `${formData.name} has been added successfully.`,
      });

      router.push("/admin/artists");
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

  const previewName = formData.display_name || formData.name || "Artist Name";
  const previewBio = formData.bio || "No biography available for this artist yet.";
  const previewGenres = formData.genres
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);
  const previewPhoto = photoPreview || photoUrl || null;
  const previewCover = coverImagePreview || coverImageUrl || null;

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 pb-12">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/artists")}
            className="size-9 rounded-full border border-[#8b5cf6]/15 bg-[#0f0a28]/50 text-[#8B5CF6] hover:text-[#c4b5fd] hover:bg-[#8b5cf6]/10 transition-all"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500">
                <Mic2 className="size-4 text-tx-heading" />
              </div>
              <h1 className="text-2xl font-bold text-[#c4b5fd]">Artist Studio</h1>
            </div>
            <p className="text-xs text-[#8B5CF6]/60 mt-1 ml-10">Create and manage artists for TuneX</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8b5cf6]/15 bg-[#0f0a28]/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-[#8B5CF6]/70">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Artist Management
          </span>
              </div>

              {/* Visibility & Discovery */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-[#c4b5fd]">Visibility</Label>
                  <div className="flex rounded-xl border border-[#8b5cf6]/15 bg-[#0f0a28]/60 p-1">
                    {(["public", "unlisted", "private"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => _setVisibility(option)}
                        className={`flex-1 rounded-lg py-2 text-xs font-medium capitalize transition-all ${
                          visibility === option
                            ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-tx-primary shadow-lg shadow-violet-500/20"
                            : "text-[#8B5CF6]/70 hover:text-[#c4b5fd]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium text-[#c4b5fd]">Discovery Priority</Label>
                  <div className="flex rounded-xl border border-[#8b5cf6]/15 bg-[#0f0a28]/60 p-1">
                    {[
                      { value: 0, label: "Normal" },
                      { value: 10, label: "High" },
                      { value: 50, label: "Priority" },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => _setDiscoveryPriority(option.value)}
                        className={`flex-1 rounded-lg py-2 text-xs font-medium transition-all ${
                          discoveryPriority === option.value
                            ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-tx-primary shadow-lg shadow-violet-500/20"
                            : "text-[#8B5CF6]/70 hover:text-[#c4b5fd]"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Label className="text-xs font-medium text-[#c4b5fd]">Display Order</Label>
                <Input
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => _setDisplayOrder(Math.max(0, parseInt(e.target.value || "0", 10) || 0))}
                  className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] h-10 w-32 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                />
                <p className="text-[11px] text-[#8B5CF6]/50">Higher numbers appear first in listings.</p>
              </div>
            </motion.div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left Column - Form */}
          <div className="space-y-5">
            {/* Artist Identity */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/20">
                  <User className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Artist Information</h2>
                  <p className="text-xs text-[#8B5CF6]/60">Basic details and biography</p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <User className="size-3.5 text-[#8B5CF6]" />
                    Artist Name <span className="text-[#d946ef]">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="Enter artist name"
                    className={`bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10 ${errors.name ? "border-[#d946ef]/50" : ""}`}
                  />
                  {errors.name && (
                    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-[#d946ef] flex items-center gap-1">
                      <AlertCircle className="size-3" />
                      {errors.name}
                    </motion.p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="display_name" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <Mic2 className="size-3.5 text-[#8B5CF6]" />
                    Display Name
                  </Label>
                  <Input
                    id="display_name"
                    value={formData.display_name}
                    onChange={(e) => updateField("display_name", e.target.value)}
                    placeholder="Stage name (optional)"
                    className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slug" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <Link2 className="size-3.5 text-[#8B5CF6]" />
                    Slug
                  </Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => updateField("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").trim())}
                    placeholder="artist-slug"
                    className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                  />
                  <p className="text-[11px] text-[#8B5CF6]/50">Auto-generated from name. Used in public URLs.</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <Globe className="size-3.5 text-[#8B5CF6]" />
                    Country
                  </Label>
                  <Input
                    id="country"
                    value={formData.country}
                    onChange={(e) => updateField("country", e.target.value)}
                    placeholder="Country"
                    className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="genres" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <Tag className="size-3.5 text-[#8B5CF6]" />
                    Genres
                  </Label>
                  <Input
                    id="genres"
                    value={formData.genres}
                    onChange={(e) => updateField("genres", e.target.value)}
                    placeholder="Pop, Rock, Electronic"
                    className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="bio" className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                    <FileText className="size-3.5 text-[#8B5CF6]" />
                    Bio
                  </Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => updateField("bio", e.target.value)}
                    placeholder="Artist biography..."
                    rows={3}
                    className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 resize-none transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                  />
                </div>
              </div>
            </motion.div>

            {/* Profile Photo */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg shadow-cyan-500/20">
                  <ImageIcon className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Profile Photo <span className="text-[#8B5CF6]/50 text-base font-normal">*</span></h2>
                  <p className="text-xs text-[#8B5CF6]/60">Primary artist image used across TuneX</p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Button
                  type="button"
                  variant={photoMode === "upload" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPhotoMode("upload")}
                  className={photoMode === "upload" ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-tx-primary shadow-lg shadow-cyan-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Upload className="mr-2 size-4" />
                  Upload
                </Button>
                <Button
                  type="button"
                  variant={photoMode === "url" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPhotoMode("url")}
                  className={photoMode === "url" ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-tx-primary shadow-lg shadow-cyan-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Link2 className="mr-2 size-4" />
                  URL
                </Button>
              </div>

              <AnimatePresence mode="wait">
                {photoMode === "upload" ? (
                  <motion.div
                    key="photo-upload"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-3"
                  >
                    <div
                      onDragOver={(e) => handleDragOver(e)}
                      onDragEnter={(e) => handleDragEnter(e, photoDragCounter)}
                      onDragLeave={(e) => handleDragLeave(e, photoDragCounter)}
                      onDrop={(e) => handleDrop(e, "photo")}
                      onClick={() => photoInputRef.current?.click()}
                      className="group relative cursor-pointer rounded-xl border-2 border-dashed border-[#8b5cf6]/20 bg-[#0f0a28]/40 p-8 transition-all hover:border-[#d946ef]/40 hover:bg-[#d946ef]/5"
                    >
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePhotoSelect(e.target.files?.[0] || null)}
                        className="hidden"
                      />

                      {photoFile ? (
                        <div className="flex items-center gap-4">
                          <div className="relative size-24 overflow-hidden rounded-xl ring-1 ring-[#8b5cf6]/20">
                            <MediaImage src={photoPreview!} alt="Preview" aspectRatio="square" fallbackType="artist" className="border-0" unoptimized={photoPreview?.startsWith("blob:")} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#f5f3ff]">{photoFile.name}</p>
                            <p className="text-xs text-[#8B5CF6]/60">{(photoFile.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (photoPreview && photoPreview.startsWith("blob:")) {
                                URL.revokeObjectURL(photoPreview);
                              }
                              setPhotoFile(null);
                              setPhotoPreview(null);
                            }}
                            className="size-8 rounded-full text-[#8B5CF6]/70 hover:text-[#f5f3ff] hover:bg-[#d946ef]/10"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-4">
                          <div className="grid size-12 place-items-center rounded-full bg-[#d946ef]/10 text-[#d946ef]">
                            <Upload className="size-5" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-[#c4b5fd]">Drop artist image here</p>
                            <p className="text-xs text-[#8B5CF6]/50 mt-1">PNG, JPG, WEBP up to 5MB</p>
                          </div>
                        </div>
                      )}
                    </div>
                    {errors.photo && (
                      <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-[#d946ef] flex items-center gap-1">
                        <AlertCircle className="size-3" />
                        {errors.photo}
                      </motion.p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="photo-url"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-3"
                  >
                    <Input
                      type="url"
                      value={photoUrl}
                      onChange={(e) => {
                        setPhotoUrl(e.target.value);
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.photo;
                          return next;
                        });
                      }}
                      placeholder="https://example.com/photo.jpg"
                      className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                    />
                    {photoUrl && (
                      <div className="relative aspect-square max-w-[280px] overflow-hidden rounded-xl border border-[#8b5cf6]/15 ring-1 ring-[#8b5cf6]/10">
                        <MediaImage src={photoUrl} alt="Photo preview" aspectRatio="square" fallbackType="artist" className="border-0" unoptimized={photoUrl?.startsWith("blob:")} />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Banner */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/20">
                  <ImageIcon className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Banner Image <span className="text-[#8B5CF6]/50 text-base font-normal">(Optional)</span></h2>
                  <p className="text-xs text-[#8B5CF6]/60">Wide banner for artist profile header</p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Button
                  type="button"
                  variant={bannerMode === "upload" ? "default" : "outline"}
                  size="sm"
                  onClick={() => _setBannerMode("upload")}
                  className={bannerMode === "upload" ? "bg-gradient-to-r from-amber-500 to-orange-500 text-tx-primary shadow-lg shadow-amber-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Upload className="mr-2 size-4" />
                  Upload
                </Button>
                <Button
                  type="button"
                  variant={bannerMode === "url" ? "default" : "outline"}
                  size="sm"
                  onClick={() => _setBannerMode("url")}
                  className={bannerMode === "url" ? "bg-gradient-to-r from-amber-500 to-orange-500 text-tx-primary shadow-lg shadow-amber-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Link2 className="mr-2 size-4" />
                  URL
                </Button>
              </div>

              <AnimatePresence mode="wait">
                {bannerMode === "upload" ? (
                  <motion.div
                    key="banner-upload"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-3"
                  >
                    <div
                      onDragOver={(e) => handleDragOver(e)}
                      onDragEnter={(e) => handleDragEnter(e, bannerDragCounter)}
                      onDragLeave={(e) => handleDragLeave(e, bannerDragCounter)}
                      onDrop={(e) => handleDrop(e, "banner")}
                      onClick={() => bannerInputRef.current?.click()}
                      className="cursor-pointer rounded-xl border-2 border-dashed border-[#8b5cf6]/20 bg-[#0f0a28]/40 p-8 transition-all hover:border-amber-500/40 hover:bg-amber-500/5"
                    >
                      <input
                        ref={bannerInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleBannerSelect(e.target.files?.[0] || null)}
                        className="hidden"
                      />

                      {bannerFile ? (
                        <div className="flex items-center gap-4">
                          <div className="relative size-24 overflow-hidden rounded-xl ring-1 ring-[#8b5cf6]/20">
                            <MediaImage src={bannerPreview!} alt="Preview" aspectRatio="wide" fallbackType="banner" className="border-0" unoptimized={bannerPreview?.startsWith("blob:")} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#f5f3ff]">{bannerFile.name}</p>
                            <p className="text-xs text-[#8B5CF6]/60">{(bannerFile.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (bannerPreview && bannerPreview.startsWith("blob:")) {
                                URL.revokeObjectURL(bannerPreview);
                              }
                              setBannerFile(null);
                              setBannerPreview(null);
                            }}
                            className="size-8 rounded-full text-[#8B5CF6]/70 hover:text-[#f5f3ff] hover:bg-[#d946ef]/10"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-4">
                          <div className="grid size-12 place-items-center rounded-full bg-amber-500/10 text-amber-400">
                            <Upload className="size-5" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-[#c4b5fd]">Drop banner image here</p>
                            <p className="text-xs text-[#8B5CF6]/50 mt-1">JPG, PNG, WEBP up to 5MB</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="banner-url"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-3"
                  >
                    <Input
                      type="url"
                      value={bannerUrl}
                      onChange={(e) => {
                        setBannerUrl(e.target.value);
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.coverImage;
                          return next;
                        });
                      }}
                      placeholder="https://example.com/banner.jpg"
                      className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                    />
                    {bannerUrl && (
                      <div className="relative aspect-video max-w-[500px] overflow-hidden rounded-xl border border-[#8b5cf6]/15 ring-1 ring-[#8b5cf6]/10">
                        <MediaImage src={bannerUrl} alt="Banner preview" aspectRatio="video" fallbackType="banner" className="border-0" unoptimized={bannerUrl?.startsWith("blob:")} />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Cover Image */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/20">
                  <ImageIcon className="size-5 text-tx-secondary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Cover Image <span className="text-[#8B5CF6]/50 text-base font-normal">(Optional)</span></h2>
                  <p className="text-xs text-[#8B5CF6]/60">Banner image for the artist profile</p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Button
                  type="button"
                  variant={coverImageMode === "upload" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCoverImageMode("upload")}
                  className={coverImageMode === "upload" ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-tx-primary shadow-lg shadow-emerald-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Upload className="mr-2 size-4" />
                  Upload
                </Button>
                <Button
                  type="button"
                  variant={coverImageMode === "url" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCoverImageMode("url")}
                  className={coverImageMode === "url" ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-tx-primary shadow-lg shadow-emerald-500/20" : "border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10"}
                >
                  <Link2 className="mr-2 size-4" />
                  URL
                </Button>
              </div>

              <AnimatePresence mode="wait">
                {coverImageMode === "upload" ? (
                  <motion.div
                    key="cover-upload"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-3"
                  >
                    <div
                      onDragOver={(e) => handleDragOver(e)}
                      onDragEnter={(e) => handleDragEnter(e, coverDragCounter)}
                      onDragLeave={(e) => handleDragLeave(e, coverDragCounter)}
                      onDrop={(e) => handleDrop(e, "cover")}
                      onClick={() => coverInputRef.current?.click()}
                      className="cursor-pointer rounded-xl border-2 border-dashed border-[#8b5cf6]/20 bg-[#0f0a28]/40 p-8 transition-all hover:border-emerald-500/40 hover:bg-emerald-500/5"
                    >
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleCoverImageSelect(e.target.files?.[0] || null)}
                        className="hidden"
                      />

                      {coverImageFile ? (
                        <div className="flex items-center gap-4">
                          <div className="relative size-24 overflow-hidden rounded-xl ring-1 ring-[#8b5cf6]/20">
                            <MediaImage src={coverImagePreview!} alt="Preview" aspectRatio="wide" fallbackType="banner" className="border-0" unoptimized={coverImagePreview?.startsWith("blob:")} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#f5f3ff]">{coverImageFile.name}</p>
                            <p className="text-xs text-[#8B5CF6]/60">{(coverImageFile.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (coverImagePreview && coverImagePreview.startsWith("blob:")) {
                                URL.revokeObjectURL(coverImagePreview);
                              }
                              setCoverImageFile(null);
                              setCoverImagePreview(null);
                            }}
                            className="size-8 rounded-full text-[#8B5CF6]/70 hover:text-[#f5f3ff] hover:bg-[#d946ef]/10"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-4">
                          <div className="grid size-12 place-items-center rounded-full bg-emerald-500/10 text-emerald-400">
                            <Upload className="size-5" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-[#c4b5fd]">Drop cover image here</p>
                            <p className="text-xs text-[#8B5CF6]/50 mt-1">JPG, PNG, WEBP up to 5MB</p>
                          </div>
                        </div>
                      )}
                    </div>
                    {errors.coverImage && (
                      <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[11px] text-[#d946ef] flex items-center gap-1">
                        <AlertCircle className="size-3" />
                        {errors.coverImage}
                      </motion.p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="cover-url"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="space-y-3"
                  >
                    <Input
                      type="url"
                      value={coverImageUrl}
                      onChange={(e) => {
                        setCoverImageUrl(e.target.value);
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.coverImage;
                          return next;
                        });
                      }}
                      placeholder="https://example.com/cover.jpg"
                      className="bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10"
                    />
                    {coverImageUrl && (
                      <div className="relative aspect-video max-w-[500px] overflow-hidden rounded-xl border border-[#8b5cf6]/15 ring-1 ring-[#8b5cf6]/10">
                        <MediaImage src={coverImageUrl} alt="Cover preview" aspectRatio="video" fallbackType="banner" className="border-0" unoptimized={coverImageUrl?.startsWith("blob:")} />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 shadow-lg shadow-pink-500/20">
                  <Share2 className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Social Links</h2>
                  <p className="text-xs text-[#8B5CF6]/60">Connect artist profiles across platforms</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {SOCIAL_FIELDS.map(({ key, label, icon: Icon, placeholder }) => {
                  const val = (formData as Record<string, string>)[key] || "";
                  const isFieldEmpty = !val.trim();
                  const warning = duplicateWarnings[key];
                  const isChecking = checkingDuplicates[key];
                  const error = errors[key as keyof FormErrors];

                  return (
                    <div key={key} className={key === "website_url" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                      <div className="flex items-center justify-between">
                        <Label htmlFor={key} className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                          <Icon className="size-3.5 text-[#8B5CF6]" />
                          {label}
                        </Label>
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
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-medium flex items-center gap-1">
                              <CheckCircle2 className="size-2.5 text-cyan-400" /> Valid
                            </span>
                          )}
                        </div>
                      </div>
                      <Input
                        id={key}
                        value={val}
                        onChange={(e) => updateField(key, e.target.value)}
                        placeholder={placeholder}
                        className={cn(
                          "bg-[#0f0a28]/60 border-[#8b5cf6]/15 text-[#f5f3ff] placeholder:text-[#8B5CF6]/40 h-10 transition-all focus:border-[#d946ef]/50 focus:ring-[#d946ef]/10",
                          warning && "border-amber-500/50 focus:border-amber-400",
                          error && "border-rose-500/50 focus:border-rose-400"
                        )}
                      />
                      {warning && (
                        <p className="text-xs text-amber-300/90 flex items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20">
                          <AlertTriangle className="size-3 text-amber-400 shrink-0" />
                          {warning}
                        </p>
                      )}
                      {error && (
                        <p className="text-xs text-rose-400 flex items-center gap-1">
                          <AlertCircle className="size-3 shrink-0" />
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Status */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/20">
                  <Shield className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Artist Status</h2>
                  <p className="text-xs text-[#8B5CF6]/60">Verification, featured, and active state</p>
                </div>
              </div>

              <div className="space-y-5">
                {/* Verified Toggle */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#8B5CF6]" />
                      Verified Artist
                    </Label>
                    <p className="text-[11px] text-[#8B5CF6]/50">
                      Show a verified badge on the artist profile and listings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => _setIsVerified(!isVerified)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      isVerified ? "bg-cyan-500" : "bg-[#8b5cf6]/30"
                    }`}
                    aria-label="Toggle verified status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isVerified ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* Featured Toggle */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                      <Star className="size-3.5 text-[#8B5CF6]" />
                      Featured Artist
                    </Label>
                    <p className="text-[11px] text-[#8B5CF6]/50">
                      Highlight this artist in TuneX discovery and featured sections.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => _setIsFeatured(!isFeatured)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      isFeatured ? "bg-violet-500" : "bg-[#8b5cf6]/30"
                    }`}
                    aria-label="Toggle featured status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isFeatured ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* Active Toggle */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                      <Activity className="size-3.5 text-[#8B5CF6]" />
                      Active Artist
                    </Label>
                    <p className="text-[11px] text-[#8B5CF6]/50">
                      Controls whether this artist is publicly visible on TuneX.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => _setIsActive(!isActive)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      isActive ? "bg-emerald-500" : "bg-[#8b5cf6]/30"
                    }}`}
                    aria-label="Toggle active status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isActive ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* Trending Toggle */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                      <TrendingUp className="size-3.5 text-[#8B5CF6]" />
                      Trending
                    </Label>
                    <p className="text-[11px] text-[#8B5CF6]/50">
                      Surface this artist in trending charts.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => _setIsTrending(!isTrending)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      isTrending ? "bg-amber-500" : "bg-[#8b5cf6]/30"
                    }}`}
                    aria-label="Toggle trending status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isTrending ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* Recommended Toggle */}
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#c4b5fd] flex items-center gap-1.5">
                      <Sparkles className="size-3.5 text-[#8B5CF6]" />
                      Recommended
                    </Label>
                    <p className="text-[11px] text-[#8B5CF6]/50">
                      Include in TuneX personalized recommendations.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => _setIsRecommended(!isRecommended)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                      isRecommended ? "bg-cyan-500" : "bg-[#8b5cf6]/30"
                    }}`}
                    aria-label="Toggle recommended status"
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isRecommended ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Status Summary */}
              <div className="mt-6 rounded-xl border border-[#8b5cf6]/10 bg-[#0a041f]/40 p-4">
                <p className="text-xs font-medium text-[#8B5CF6]/60 mb-2 uppercase tracking-wider">Status Summary</p>
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                    isActive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                  }`}>
                    <span className={`size-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-red-400"}`} />
                    {isActive ? "Active" : "Inactive"}
                  </span>
                  {isVerified && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-cyan-500/10 text-cyan-400">
                      <span className="size-1.5 rounded-full bg-cyan-400" />
                      Verified
                    </span>
                  )}
                  {isFeatured && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-500/10 text-violet-400">
                      <Star className="size-3 fill-current" />
                      Featured
                    </span>
                  )}
                  {isTrending && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/10 text-amber-400">
                      <TrendingUp className="size-3 fill-current" />
                      Trending
                    </span>
                  )}
                  {isRecommended && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-cyan-500/10 text-cyan-400">
                      <Sparkles className="size-3 fill-current" />
                      Recommended
                    </span>
                  )}
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                    published ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                  }`}>
                    <span className={`size-1.5 rounded-full ${published ? "bg-emerald-400" : "bg-red-400"}`} />
                    {published ? "Published" : "Unpublished"}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Theme Customization */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-6"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-lg shadow-violet-500/20">
                  <Palette className="size-5 text-tx-heading" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#f5f3ff]">Artist Theme</h2>
                  <p className="text-xs text-[#8B5CF6]/60">Customize the artist appearance</p>
                </div>
              </div>
              <ColorLab
                draft={appearanceDraft.draft}
                onUpdateToken={appearanceDraft.updateToken}
                onUpdateGradient={appearanceDraft.updateGradient}
                onUpdateBlend={appearanceDraft.updateBlend}
                onUpdateHarmony={appearanceDraft.updateHarmony}
                onReset={appearanceDraft.reset}
                onApplyPreset={appearanceDraft.applyPreset}
              />
            </motion.div>

            {/* Error Panel */}
            {errors.submit && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-[#d946ef]/20 bg-[#d946ef]/10 p-4"
              >
                <p className="text-sm text-[#d946ef] flex items-center gap-2">
                  <AlertCircle className="size-4" />
                  {errors.submit}
                </p>
              </motion.div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/artists")}
                className="border-[#8b5cf6]/15 text-[#c4b5fd] hover:bg-[#8b5cf6]/10 h-10"
              >
                <ArrowLeft className="mr-2 size-4" />
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-tx-primary shadow-lg shadow-violet-500/25 h-10"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Creating Artist...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 size-4" />
                    Create Artist
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Right Column - Live Preview */}
          <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl overflow-hidden"
            >
              <div className="border-b border-[#8b5cf6]/10 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Play className="size-4 text-[#8B5CF6]" />
                  <h3 className="text-sm font-semibold text-[#f5f3ff]">Live Preview</h3>
                </div>
                <span className="text-[10px] text-[#8B5CF6]/50 uppercase tracking-wider">Artist Profile</span>
              </div>

                              <div className="relative">
                 {/* Background */}
                 <div
                   className={`absolute inset-0 transition-all duration-300 ${
                     isFeatured
                       ? "bg-gradient-to-br from-violet-600/30 via-[#0a041f] to-fuchsia-600/20"
                       : "bg-gradient-to-br from-violet-600/20 via-[#0a041f] to-fuchsia-600/10"
                   }`}
                 />
                 {previewCover && (
                   <div className={`absolute inset-0 transition-opacity duration-300 ${isFeatured ? "opacity-40" : "opacity-30"}`}>
                     <MediaImage src={previewCover} alt="Cover" aspectRatio="video" fallbackType="banner" className="border-0" unoptimized={previewCover.startsWith("blob:")} />
                   </div>
                 )}
                 <div className="absolute inset-0 bg-gradient-to-t from-[#0a041f] via-[#0a041f]/80 to-transparent" />

                 <div className={`relative px-6 py-8 transition-all duration-300 ${isFeatured ? "drop-shadow-xl" : ""}`}>
                   {/* Featured Banner (compact) */}
                   {isFeatured && (
                     <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
                       <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-500/20 border border-violet-500/30 text-[9px] font-medium text-violet-300">
                         <Star className="size-3 fill-violet-400 text-violet-400" />
                         FEATURED
                       </span>
                     </div>
                   )}
                   {/* Artist Image */}
                   <div className="flex justify-center mb-5">
                     <div className="relative">
                       <div className={`size-28 md:size-32 overflow-hidden rounded-full shadow-2xl transition-all duration-300 ${
                         isFeatured
                           ? "ring-4 ring-violet-500/40 shadow-violet-500/30"
                           : "ring-4 ring-[#d946ef]/30 shadow-violet-500/30"
                       }`}>
                         {previewPhoto ? (
                           <MediaImage src={previewPhoto} alt={previewName} aspectRatio="square" fallbackType="artist" className="border-0" unoptimized={previewPhoto.startsWith("blob:")} />
                         ) : (
                           <div className="w-full h-full bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center">
                             <Music2 className="size-12 text-tx-primary" />
                           </div>
                         )}
                       </div>
                       {isVerified && (
                         <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-tx-primary p-2 rounded-full shadow-lg ring-4 ring-[#0a041f]">
                           <CheckCircle2 className="size-4" />
                         </div>
                       )}
                     </div>
                   </div>

                   {/* Artist Info */}
                   <div className="text-center mb-6">
                     <h3 className="text-xl font-bold text-[#f5f3ff] mb-1 flex items-center justify-center gap-1.5">
                       {previewName}
                       {isVerified && (
                         <CheckCircle2 className="size-4 text-cyan-400" />
                       )}
                     </h3>
                    {formData.country && (
                      <p className="text-xs text-[#8B5CF6]/70 flex items-center justify-center gap-1">
                        <Globe className="size-3" />
                        {formData.country}
                      </p>
                    )}
                    {previewGenres.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                        {previewGenres.slice(0, 4).map((genre) => (
                          <span key={genre} className="px-2.5 py-1 rounded-full bg-[#d946ef]/10 border border-[#d946ef]/20 text-[10px] font-medium text-[#f5f3ff]">
                            {genre}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bio */}
                  <div className="mb-6">
                    <p className="text-xs text-[#8B5CF6]/70 leading-relaxed line-clamp-3 text-center">
                      {previewBio}
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="rounded-xl bg-[#0f0a28]/60 border border-[#8b5cf6]/10 p-3 text-center">
                      <p className="text-lg font-bold text-[#f5f3ff]">0</p>
                      <p className="text-[10px] text-[#8B5CF6]/60 uppercase tracking-wider">Songs</p>
                    </div>
                    <div className="rounded-xl bg-[#0f0a28]/60 border border-[#8b5cf6]/10 p-3 text-center">
                      <p className="text-lg font-bold text-[#f5f3ff]">0</p>
                      <p className="text-[10px] text-[#8B5CF6]/60 uppercase tracking-wider">Followers</p>
                    </div>
                    <div className="rounded-xl bg-[#0f0a28]/60 border border-[#8b5cf6]/10 p-3 text-center">
                      <p className="text-lg font-bold text-[#f5f3ff]">0</p>
                      <p className="text-[10px] text-[#8B5CF6]/60 uppercase tracking-wider">Plays</p>
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="flex items-center justify-center gap-2">
                    {SOCIAL_FIELDS.map(({ key, icon: Icon }) => {
                      const url = (formData as Record<string, string>)[key];
                      if (!url) return null;
                      return (
                        <a
                          key={key}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="size-9 rounded-full bg-[#0f0a28]/60 border border-[#8b5cf6]/15 flex items-center justify-center text-[#8B5CF6] hover:text-[#f5f3ff] hover:bg-[#d946ef]/10 hover:border-[#d946ef]/30 transition-all"
                        >
                          <Icon className="size-4" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Theme Preview */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl border border-[#8b5cf6]/15 bg-[#0a041f]/80 backdrop-blur-xl p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <Palette className="size-4 text-[#8B5CF6]" />
                <h3 className="text-sm font-semibold text-[#f5f3ff]">Theme</h3>
              </div>
              <p className="text-[11px] text-[#8B5CF6]/60 leading-relaxed">
                Customize the artist appearance using the theme editor. Changes will be reflected in the live preview above.
              </p>
            </motion.div>
          </div>
        </div>
      </form>
    </div>
  );
}
