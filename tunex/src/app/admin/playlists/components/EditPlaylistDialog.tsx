"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CircleCheck,
  Copy,
  Eye,
  ImageIcon,
  Link2,
  ListMusic,
  Loader2,
  Music2,
  Palette,
  RefreshCcw,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
  Globe,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatDuration } from "@/lib/utils";
import MixColorThemeEditor from "@/components/theme/MixColorThemeEditor";

import {
  Section,
  FieldLabel,
  FieldError,
  Segmented,
  Toggle,
  inputClass,
  focusRing,
} from "./PlaylistStudioPrimitives";
import { SearchableSelectWithOther } from "./SearchableSelect";
import { PlaylistSongSelector, type StudioSong } from "./PlaylistSongSelector";
import {
  PlaylistLivePreview,
  PlaylistQualityList,
  evaluateQuality,
  type PreviewState,
} from "./PlaylistLivePreview";
import {
  getPlaylistById,
  getAdminPlaylistSongs,
  duplicatePlaylist,
  removeSongFromAdminPlaylist,
} from "../../actions/playlists";
import type { Playlist } from "../../actions/playlists";
import {
  COVER_ALLOWED_TYPES,
  COVER_MAX_BYTES,
  DEFAULT_GENRES,
  DEFAULT_LANGUAGES,
  PLAYLIST_DESC_MAX,
  PLAYLIST_MAX_SONGS,
  PLAYLIST_MOODS,
  PLAYLIST_NAME_MAX,
  PLAYLIST_TYPES,
  findInvalidThemeColor,
  mergeStudioOptions,
  resolveCustomOption,
  splitCustomOption,
  validateCoverUrl,
  validatePlaylistDescription,
  normalizePlaylistName,
  validatePlaylistName,
  type PlaylistTypeValue,
  type StudioFieldErrors,
} from "@/lib/playlists/studio";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface EditStudioInitial {
  playlistId: string;
}

interface EditForm {
  title: string;
  description: string;
  playlistType: PlaylistTypeValue;
  language: string;
  customLanguage: string;
  genre: string;
  customGenre: string;
  mood: string;
  customMood: string;
  visibility: "public" | "private";
  isOfficial: boolean;
  isFeatured: boolean;
  coverUrl: string;
  themeMode: "auto" | "custom";
  theme: Record<string, unknown> | null;
  maxSongs: number;
  songs: StudioSong[];
  isActive: boolean;
  published: boolean;
  slug: string;
}

type Status = "idle" | "saving" | "success" | "error";
type NavSection = "overview" | "details" | "appearance" | "songs" | "publishing";

interface EditPlaylistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playlistId?: string;
  onSaved?: (playlist: Playlist) => void;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function isEmptyTheme(theme: Record<string, unknown> | null | undefined) {
  return !theme || Object.keys(theme).length === 0;
}

function buildInitialForm(playlist: Playlist | null, songs: StudioSong[]): EditForm {
  const existingTheme = (playlist as unknown as { custom_theme?: Record<string, unknown> | null })?.custom_theme ?? null;
  const meta = (playlist?.metadata as Record<string, unknown> | null) ?? null;
  const typeValue = typeof meta?.playlist_type === "string"
    ? (meta.playlist_type as PlaylistTypeValue)
    : "official";
  const validType = PLAYLIST_TYPES.some((t) => t.value === typeValue) ? typeValue : "official";

  const languageState = splitCustomOption(typeof meta?.language === "string" ? meta.language : "", DEFAULT_LANGUAGES);
  const genreState = splitCustomOption(typeof meta?.genre === "string" ? meta.genre : "", DEFAULT_GENRES);
  const moodState = splitCustomOption(typeof meta?.mood === "string" ? meta.mood : "", PLAYLIST_MOODS);

  return {
    title: playlist?.title ?? "",
    description: playlist?.description ?? "",
    playlistType: validType,
    language: languageState.value,
    customLanguage: languageState.custom,
    genre: genreState.value,
    customGenre: genreState.custom,
    mood: moodState.value,
    customMood: moodState.custom,
    visibility: playlist?.visibility === "private" ? "private" : "public",
    isOfficial: playlist?.is_official ?? false,
    isFeatured: playlist?.is_featured ?? false,
    coverUrl: playlist?.cover_url ?? "",
    themeMode: isEmptyTheme(existingTheme) ? "auto" : "custom",
    theme: isEmptyTheme(existingTheme) ? null : existingTheme,
    maxSongs: PLAYLIST_MAX_SONGS,
    songs,
    isActive: playlist?.is_active ?? true,
    published: playlist?.published ?? false,
    slug: playlist?.slug ?? "",
  };
}

function snapshot(form: EditForm, file: File | null) {
  return JSON.stringify({
    ...form,
    songs: form.songs.map((s) => s.id),
    file: file ? `${file.name}:${file.size}:${file.lastModified}` : null,
  });
}

function formatUpdatedAt(ts?: string | null) {
  if (!ts) return "unknown";
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatDate(ts?: string | null) {
  if (!ts) return "N/A";
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* -------------------------------------------------------------------------- */
/* Main component                                                             */
/* -------------------------------------------------------------------------- */

export function EditPlaylistDialog({ open, onOpenChange, playlistId, onSaved }: EditPlaylistDialogProps) {
  const [loading, setLoading] = useState(false);
  const [playlist, setPlaylist] = useState<Playlist | null>(null);

  const [form, setForm] = useState<EditForm>({
    title: "",
    description: "",
    playlistType: "official",
    language: "",
    customLanguage: "",
    genre: "",
    customGenre: "",
    mood: "",
    customMood: "",
    visibility: "public",
    isOfficial: false,
    isFeatured: false,
    coverUrl: "",
    themeMode: "auto",
    theme: null,
    maxSongs: PLAYLIST_MAX_SONGS,
    songs: [],
    isActive: true,
    published: false,
    slug: "",
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverBroken, setCoverBroken] = useState(false);
  const [coverDragging, setCoverDragging] = useState(false);
  const [removingCover, setRemovingCover] = useState(false);

  const [errors, setErrors] = useState<StudioFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  const [opts, setOpts] = useState<{ genres: string[]; languages: string[] }>({ genres: [], languages: [] });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removeAllOpen, setRemoveAllOpen] = useState(false);
  const [navSection, setNavSection] = useState<NavSection>("overview");
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const closingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const busy = status === "saving";

  // Load options
  useEffect(() => {
    let cancelled = false;
    import("@/app/admin/actions/playlists").then(({ getPlaylistStudioOptions }) =>
      getPlaylistStudioOptions()
        .then((o) => !cancelled && setOpts(o))
        .catch(() => undefined)
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const languageOptions = useMemo(
    () => mergeStudioOptions(DEFAULT_LANGUAGES, opts.languages),
    [opts.languages]
  );

  const genreOptions = useMemo(
    () => mergeStudioOptions(DEFAULT_GENRES, opts.genres),
    [opts.genres]
  );

  const songFilterLanguages = useMemo(
    () => languageOptions.filter((l) => l !== "Other"),
    [languageOptions]
  );

  const songFilterGenres = useMemo(
    () => genreOptions.filter((g) => g !== "Other"),
    [genreOptions]
  );

  // Load playlist when opened
  useEffect(() => {
    if (!open || !playlistId) return;
    let cancelled = false;

    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      setLoading(true);
      setErrors({});
      setFormError(null);
      setStatus("idle");
      setLastSaved(null);
      setRemovingCover(false);

      Promise.all([
        getPlaylistById(playlistId),
        getAdminPlaylistSongs(playlistId),
      ])
        .then(([pl, plSongs]) => {
          if (cancelled) return;
          setPlaylist(pl);
          const studioSongs: StudioSong[] = (plSongs || [])
            .filter((ps: import("../../actions/playlists").PlaylistSong) => ps.songs)
            .map((ps: import("../../actions/playlists").PlaylistSong) => ({
              id: ps.song_id,
              title: ps.songs!.title,
              artist: ps.songs!.artist,
              album: ps.songs!.album ?? null,
              cover_url: ps.songs!.cover_url ?? ps.songs!.image_url ?? null,
              duration: ps.songs!.duration ?? null,
            }));
          setForm(buildInitialForm(pl, studioSongs));
          setCoverPreview(pl.cover_url ?? null);
          setCoverBroken(false);
          setCoverFile(null);
        })
        .catch((err) => {
          if (!cancelled) {
            console.error("Failed to load playlist for editing:", err);
            toast.error("Failed to load playlist");
            onOpenChange(false);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [open, playlistId, onOpenChange]);

  // Dirty state
  const initialSnap = useRef(snapshot(form, coverFile));
  const dirty = useMemo(() => {
    if (submitting) return false;
    return snapshot(form, coverFile) !== initialSnap.current;
  }, [form, coverFile, submitting]);

  // Close guard
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Derived cover state
  const urlError = form.coverUrl.trim() ? validateCoverUrl(form.coverUrl) : null;
  const previewUrl = coverFile
    ? coverPreview
    : !urlError && form.coverUrl.trim()
      ? form.coverUrl.trim()
      : null;
  const coverError =
    errors.cover ?? urlError ?? (coverBroken && !coverFile ? "We couldn't load an image from that URL." : null);
  const hasArtwork = Boolean(previewUrl) && !coverError;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setCoverBroken(false));
    return () => cancelAnimationFrame(raf);
  }, [previewUrl]);

  // Actions
  const update = useCallback(<K extends keyof EditForm>(key: K, value: EditForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus((s) => (s === "error" ? "idle" : s));
    setFormError(null);
  }, []);

  const acceptCoverFile = useCallback((file: File | undefined | null) => {
    if (!file) return;
    if (!(COVER_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
      setErrors((e) => ({ ...e, cover: "Artwork must be a JPG, PNG, WebP or GIF image." }));
      return;
    }
    if (file.size > COVER_MAX_BYTES) {
      setErrors((e) => ({ ...e, cover: "Artwork must be under 10MB." }));
      return;
    }
    setErrors((e) => ({ ...e, cover: undefined }));
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setForm((f) => ({ ...f, coverUrl: "" }));
    setRemovingCover(false);
  }, []);

  const removeCover = useCallback(() => {
    if (coverPreview && coverPreview !== playlist?.cover_url) {
      URL.revokeObjectURL(coverPreview);
    }
    setCoverFile(null);
    setCoverPreview(null);
    setForm((f) => ({ ...f, coverUrl: "" }));
    setRemovingCover(true);
    setErrors((e) => ({ ...e, cover: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [coverPreview, playlist?.cover_url]);

  // Derived stats
  const totalDuration = useMemo(() => {
    return form.songs.reduce((sum, s) => sum + (s.duration ?? 0), 0);
  }, [form.songs]);

  const uniqueArtists = useMemo(() => {
    return new Set(form.songs.map((s) => s.artist).filter(Boolean)).size;
  }, [form.songs]);

  const uniqueAlbums = useMemo(() => {
    return new Set(form.songs.map((s) => s.album).filter(Boolean) as string[]).size;
  }, [form.songs]);

  // Quality
  const quality = useMemo(
    () =>
      evaluateQuality({
        title: form.title,
        description: form.description,
        hasArtwork,
        songCount: form.songs.length,
      }),
    [form.title, form.description, hasArtwork, form.songs.length]
  );

  const resolvedLanguage = resolveCustomOption(form.language, form.customLanguage);
  const resolvedGenre = resolveCustomOption(form.genre, form.customGenre);
  const resolvedMood = resolveCustomOption(form.mood, form.customMood);

  // Health checks
  const healthChecks = useMemo(() => {
    const checks = [
      { label: "Playlist name", ok: form.title.trim().length >= 2 },
      { label: "Description", ok: form.description.trim().length > 0 },
      { label: "Artwork", ok: hasArtwork },
      { label: "Songs", ok: form.songs.length > 0 },
      { label: "Metadata", ok: !!(resolvedGenre || resolvedMood || resolvedLanguage) },
      { label: "Visibility", ok: !!form.visibility },
    ];
    const attention = checks.filter((c) => !c.ok).length;
    return { checks, attention, healthy: attention === 0 };
  }, [form.title, form.description, hasArtwork, form.songs.length, resolvedGenre, resolvedMood, resolvedLanguage, form.visibility]);

  // Preview state
  const previewState: PreviewState = useMemo(
    () => ({
      title: form.title,
      description: form.description,
      coverUrl: hasArtwork ? previewUrl : null,
      theme: form.themeMode === "custom" && !isEmptyTheme(form.theme) ? form.theme : null,
      isOfficial: form.isOfficial,
      isFeatured: form.isFeatured,
      songCount: form.songs.length,
      playlistType: form.playlistType,
      language: resolvedLanguage,
      genre: resolvedGenre,
      mood: resolvedMood,
      visibility: form.visibility,
      ready: healthChecks.healthy,
    }),
    [
      form.title,
      form.description,
      hasArtwork,
      previewUrl,
      form.themeMode,
      form.theme,
      form.isOfficial,
      form.isFeatured,
      form.songs.length,
      form.playlistType,
      resolvedLanguage,
      resolvedGenre,
      resolvedMood,
      form.visibility,
      healthChecks.healthy,
    ]
  );

  // Name check
  const normalizedTitle = useMemo(() => normalizePlaylistName(form.title), [form.title]);
  const titleFormatError = useMemo(() => validatePlaylistName(form.title), [form.title]);
  const [nameChecking, setNameChecking] = useState(false);
  const [nameTaken, setNameTaken] = useState(false);
  const titleProblem = useMemo(() => {
    if (!normalizedTitle) return null;
    if (titleFormatError) return titleFormatError;
    if (nameTaken) return "A playlist with this name already exists.";
    return null;
  }, [normalizedTitle, titleFormatError, nameTaken]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setNameTaken(false));
    if (titleFormatError) {
      requestAnimationFrame(() => setNameChecking(false));
      return () => cancelAnimationFrame(raf);
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { checkPlaylistNameAvailable } = await import("../../actions/playlists");
        const res = await checkPlaylistNameAvailable(normalizedTitle, playlistId);
        if (!cancelled) setNameTaken(!res.available);
      } finally {
        if (!cancelled) setNameChecking(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [normalizedTitle, titleFormatError, playlistId]);

  // Validation
  const validate = useCallback((): StudioFieldErrors => {
    const next: StudioFieldErrors = {};
    const nameErr = validatePlaylistName(form.title) ?? (titleProblem && form.title.trim() ? titleProblem : null);
    if (nameErr) next.title = nameErr;
    const descErr = validatePlaylistDescription(form.description);
    if (descErr) next.description = descErr;
    if (!coverFile) {
      const cErr = validateCoverUrl(form.coverUrl);
      if (cErr) next.cover = cErr;
    }
    if (form.themeMode === "custom" && form.theme && findInvalidThemeColor(form.theme)) {
      next.theme = "One of the theme colors is not valid.";
    }
    if (form.songs.length > form.maxSongs) {
      next.songs = `This playlist is limited to ${form.maxSongs} songs.`;
    }
    if (form.language === "Other" && !form.customLanguage.trim()) {
      next.metadata = "Custom language is required when Other is selected.";
    } else if (form.genre === "Other" && !form.customGenre.trim()) {
      next.metadata = "Custom genre is required when Other is selected.";
    } else if (form.mood === "Other" && !form.customMood.trim()) {
      next.metadata = "Custom mood is required when Other is selected.";
    }
    return next;
  }, [form, titleProblem, coverFile]);

  // Save
  const handleSave = useCallback(async () => {
    if (!playlistId || !playlist) return;
    setSubmitting(true);
    setStatus("saving");
    setFormError(null);
    setAttempted(true);

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus("error");
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        id: playlistId,
        title: normalizePlaylistName(form.title),
        description: form.description.trim(),
        playlistType: form.playlistType,
        language: resolvedLanguage,
        genre: resolvedGenre,
        mood: resolvedMood,
        visibility: form.visibility,
        isOfficial: form.isOfficial,
        isFeatured: form.isFeatured,
        publish: form.published,
        coverUrl: coverFile ? null : form.coverUrl.trim() || null,
        removeCover: removingCover,
        theme: form.themeMode === "custom" && !isEmptyTheme(form.theme) ? form.theme : null,
        songIds: form.songs.map((s) => s.id),
        maxSongs: form.maxSongs,
        isActive: form.isActive,
        slug: form.slug,
      };

      const fd = new FormData();
      fd.append("payload", JSON.stringify(payload));
      if (coverFile) fd.append("coverFile", coverFile);

      const { updatePlaylistFromStudio } = await import("../../actions/playlists");
      const result = await updatePlaylistFromStudio(fd);

      if (!result.success) {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
        setStatus("error");
        setSubmitting(false);
        return;
      }

      // Update local state
      if (result.data) {
        setPlaylist((prev: Playlist | null) =>
          prev
            ? {
                ...prev,
                title: result.data.title ?? prev.title,
                description: result.data.description ?? prev.description,
                cover_url: result.data.cover_url ?? prev.cover_url,
                visibility: (result.data.visibility as "public" | "private") ?? prev.visibility,
                is_official: result.data.is_official ?? prev.is_official,
                is_featured: result.data.is_featured ?? prev.is_featured,
                published: result.data.published ?? prev.published,
                is_active: result.data.is_active ?? prev.is_active,
              }
            : prev
        );
      }

      initialSnap.current = snapshot(form, coverFile);
      setStatus("success");
      setLastSaved(new Date().toISOString());
      setRemovingCover(false);
      toast.success("Playlist updated successfully");
      setSubmitting(false);

      // Notify parent
      if (onSaved && result.data) {
        onSaved({
          id: result.data.id,
          title: result.data.title,
          ...(result.data.slug ? { slug: result.data.slug } : {}),
          description: result.data.description ?? null,
          cover_url: result.data.cover_url ?? null,
          visibility: (result.data.visibility as "public" | "private") ?? "public",
          is_official: result.data.is_official ?? false,
          is_featured: result.data.is_featured ?? false,
          published: result.data.published ?? false,
          is_active: result.data.is_active ?? true,
          created_at: playlist.created_at,
          updated_at: new Date().toISOString(),
          song_count: result.data.song_count ?? 0,
          custom_theme: result.data.custom_theme ?? null,
        } as unknown as Playlist);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong while saving.";
      setFormError(message);
      setStatus("error");
      setSubmitting(false);
    }
  }, [playlistId, playlist, form, resolvedLanguage, resolvedGenre, resolvedMood, coverFile, removingCover, validate, onSaved]);

  // Duplicate
  const handleDuplicate = useCallback(async () => {
    if (!playlistId || !playlist) return;
    setSubmitting(true);
    try {
      const newName = `${playlist.title || "Untitled"} — Copy`;
      const newPl = await duplicatePlaylist(playlistId, newName);
      toast.success("Playlist duplicated", { description: newPl.title });
      if (onSaved) onSaved(newPl as Playlist);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to duplicate playlist");
    } finally {
      setSubmitting(false);
    }
  }, [playlistId, playlist, onSaved, onOpenChange]);

  // Remove all songs
  const handleRemoveAllSongs = useCallback(async () => {
    if (!playlistId) return;
    setSubmitting(true);
    try {
      const plSongs = await getAdminPlaylistSongs(playlistId);
      await Promise.all(
        (plSongs || []).map((ps: import("../../actions/playlists").PlaylistSong) =>
          removeSongFromAdminPlaylist(playlistId, ps.id)
        )
      );
      setForm((f) => ({ ...f, songs: [] }));
      toast.success("All songs removed");
    } catch {
      toast.error("Failed to remove songs");
    } finally {
      setSubmitting(false);
      setRemoveAllOpen(false);
    }
  }, [playlistId]);

  // Add songs from selector (PlaylistSongSelector already handles local selection)
  // The PlaylistSongSelector calls onChange with new songs array
  const handleSongsChange = useCallback((newSongs: StudioSong[]) => {
    setForm((f) => ({ ...f, songs: newSongs }));
  }, []);

  // Closing logic
  function requestClose() {
    if (busy || submitting) return;
    if (dirty) {
      setConfirmOpen(true);
      return;
    }
    forceClose();
  }

  function forceClose() {
    closingRef.current = true;
    onOpenChange(false);
  }

  // Navigate to section
  const scrollToSection = (section: NavSection) => {
    setNavSection(section);
    const el = document.getElementById(`edit-section-${section}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Keyboard shortcut: Cmd/Ctrl+S
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (!busy && !submitting) handleSave();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, busy, submitting, handleSave]);

  const nameFieldError: string | null = errors.title ?? (form.title.trim() ? (titleProblem as string | null) : (attempted ? "Playlist name is required." : null));

  const statusLabel = useMemo(() => {
    if (!playlist) return "Draft";
    if (form.published) return "Published";
    return "Draft";
  }, [form.published, playlist]);

  if (loading && open) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-[#080d22] border-cyan-500/20 text-tx-primary p-0 overflow-hidden">
          <div className="space-y-4 p-6">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o && !closingRef.current) requestClose();
        }}
      >
        <DialogPortal>
          <DialogOverlay className="bg-black/55 backdrop-blur-md motion-reduce:animate-none" />
        </DialogPortal>
        <DialogContent
          showCloseButton={false}
          showOverlay={false}
          onEscapeKeyDown={(e) => {
            const el = document.activeElement as HTMLElement | null;
            if (el?.getAttribute("aria-expanded") === "true") e.preventDefault();
          }}
          className={cn(
            "flex flex-col gap-0 overflow-hidden border border-cyan-500/20 bg-[#080d22] p-0 text-tx-primary ring-0 backdrop-blur-2xl",
            "left-0 top-0 h-[100dvh] max-w-none translate-x-0 translate-y-0 rounded-none",
            "sm:left-1/2 sm:top-1/2 sm:h-[min(92dvh,920px)] sm:max-w-[min(1180px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
            "shadow-[0_24px_80px_rgba(0,0,0,0.8)] motion-reduce:animate-none"
          )}
        >
          {/* Header */}
          <header className="flex shrink-0 items-start gap-3 border-b border-violet-500/15 px-4 py-3.5 sm:px-6 sm:py-4">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/90 to-violet-600/90 shadow-lg shadow-cyan-500/10">
              <ListMusic className="size-5 text-tx-secondary" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-semibold leading-tight text-tx-heading sm:text-lg">
                  Edit Playlist
                </DialogTitle>
                {playlist && (
                  <>
                    <span className="text-xs text-violet-300/60">|</span>
                    <span className="text-sm text-violet-200/80 truncate max-w-[200px]">
                      {playlist.title}
                    </span>
                  </>
                )}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    healthChecks.healthy
                      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                      : "border-amber-400/30 bg-amber-400/10 text-amber-300"
                  )}
                  aria-live="polite"
                >
                  <span className={cn("size-1.5 rounded-full", healthChecks.healthy ? "bg-emerald-300" : "bg-amber-300")} />
                  {healthChecks.healthy ? "Ready" : "Needs attention"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/15 bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-200">
                  {statusLabel}
                </span>
                {lastSaved && (
                  <span className="text-[11px] text-violet-300/60">
                    Last saved: {formatUpdatedAt(lastSaved)}
                  </span>
                )}
                {dirty && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                    <span className="size-1.5 rounded-full bg-amber-300 animate-pulse" />
                    Unsaved
                  </span>
                )}
              </div>
              <DialogDescription className="mt-1 text-xs text-violet-300/70 sm:text-sm">
                Update details, artwork, songs and publishing settings.
              </DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleDuplicate}
                disabled={busy || submitting}
                aria-label="Duplicate playlist"
                className={cn(
                  "rounded-lg p-2 text-violet-300/70 transition-colors hover:bg-violet-500/10 hover:text-tx-hover disabled:opacity-40",
                  focusRing
                )}
                title="Duplicate"
              >
                <Copy className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen((o) => !o)}
                aria-label="Toggle preview"
                className={cn(
                  "rounded-lg p-2 text-violet-300/70 transition-colors hover:bg-violet-500/10 hover:text-tx-hover disabled:opacity-40",
                  focusRing
                )}
                title="Preview"
              >
                <Eye className={cn("size-4", previewOpen && "text-cyan-300")} />
              </button>
              <button
                type="button"
                onClick={requestClose}
                disabled={busy || submitting}
                aria-label="Close editor"
                className={cn(
                  "rounded-lg p-2 text-violet-300/70 transition-colors hover:bg-violet-500/10 hover:text-tx-hover disabled:opacity-40",
                  focusRing
                )}
              >
                <X className="size-5" />
              </button>
            </div>
          </header>

          {/* Section nav */}
          <nav aria-label="Editor sections" className="shrink-0 border-b border-violet-500/10 px-4 py-2 sm:px-6 overflow-x-auto scrollbar-hidden">
            <div className="flex items-center gap-1">
              {[
                { id: "overview", label: "Overview", icon: Eye },
                { id: "details", label: "Details", icon: Sparkles },
                { id: "appearance", label: "Appearance", icon: Palette },
                { id: "songs", label: "Songs", icon: Music2 },
                { id: "publishing", label: "Publishing", icon: Globe },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id as NavSection)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors",
                    focusRing,
                    navSection === item.id
                      ? "bg-cyan-400/12 text-cyan-100"
                      : "text-violet-300/70 hover:bg-violet-500/10 hover:text-tx-hover"
                  )}
                >
                  <item.icon className="size-3.5" />
                  {item.label}
                </button>
              ))}
            </div>
          </nav>

          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6">
              {/* Preview column */}
              <aside className="space-y-3 lg:sticky lg:top-0 lg:self-start" aria-label="Playlist preview">
                <div className={cn("space-y-4", previewOpen ? "block" : "hidden", "lg:block")}>
                  <PlaylistLivePreview state={previewState} />
                  <PlaylistQualityList quality={quality} />
                </div>

                {/* Playlist insights */}
                <div className="rounded-xl border border-cyan-500/15 bg-[#0b132e]/70 p-3.5">
                  <h4 className="text-xs font-semibold text-cyan-200 mb-2 flex items-center gap-1.5">
                    <ListMusic className="size-3.5 text-cyan-300" />
                    Playlist insights
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Insight label="Songs" value={`${form.songs.length}`} />
                    <Insight label="Duration" value={formatDuration(totalDuration)} />
                    <Insight label="Artists" value={`${uniqueArtists}`} />
                    <Insight label="Albums" value={`${uniqueAlbums}`} />
                    {resolvedGenre && <Insight label="Genre" value={resolvedGenre} />}
                    {resolvedLanguage && <Insight label="Language" value={resolvedLanguage} />}
                    <Insight label="Updated" value={formatDate(playlist?.updated_at)} />
                    <Insight label="Created" value={formatDate(playlist?.created_at)} />
                  </div>
                </div>

                {/* Playlist health */}
                <div className="rounded-xl border border-cyan-500/15 bg-[#0b132e]/70 p-3.5">
                  <h4 className="text-xs font-semibold text-cyan-200 mb-2 flex items-center gap-1.5">
                    <Check className="size-3.5 text-cyan-300" />
                    Playlist health
                  </h4>
                  <ul className="space-y-1.5">
                    {healthChecks.checks.map((c) => (
                      <li key={c.label} className="flex items-center gap-2 text-xs">
                        <span className={cn("size-3.5 rounded-full border flex items-center justify-center", c.ok ? "border-emerald-400/40 bg-emerald-400/10" : "border-amber-400/40 bg-amber-400/10")}>
                          {c.ok ? <Check className="size-2.5 text-emerald-300" /> : <span className="size-1.5 rounded-full bg-amber-300" />}
                        </span>
                        <span className={c.ok ? "text-violet-200" : "text-amber-300"}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Quick actions */}
                <div className="rounded-xl border border-cyan-500/15 bg-[#0b132e]/70 p-3.5">
                  <h4 className="text-xs font-semibold text-violet-200 mb-2">Quick actions</h4>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={handleDuplicate}
                      disabled={busy || submitting}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-heading transition-colors hover:bg-violet-500/10 disabled:opacity-40", focusRing)}
                    >
                      <Copy className="size-3.5" /> Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewOpen((o) => !o)}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-primary transition-colors hover:bg-violet-500/10", focusRing)}
                    >
                      <Eye className="size-3.5" /> {previewOpen ? "Hide preview" : "Preview"}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection("songs")}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-950/30 px-2.5 text-xs text-tx-primary transition-colors hover:bg-violet-500/10", focusRing)}
                    >
                      <Music2 className="size-3.5" /> Add songs
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveAllOpen(true)}
                      disabled={form.songs.length === 0 || busy || submitting}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 px-2.5 text-xs text-rose-300 transition-colors hover:bg-rose-500/10 disabled:opacity-40", focusRing)}
                    >
                      <Trash2 className="size-3.5" /> Remove all
                    </button>
                  </div>
                </div>
              </aside>

              {/* Form column */}
              <div className="min-w-0 space-y-5">
                {playlist?.is_official && (
                  <div className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-xs text-cyan-100">
                    <BadgeCheck className="size-4 shrink-0 text-cyan-300" />
                    This is an official TuneX playlist. Changes are reviewed for consistency.
                  </div>
                )}

                {/* Basic info */}
                <section id="edit-section-details" className="scroll-mt-4">
                  <Section icon={Sparkles} title="Playlist identity" hint="The name and story listeners see first.">
                    <div>
                      <FieldLabel
                        htmlFor="edit-title"
                        right={
                          <span className={cn("text-[11px] tabular-nums", form.title.length > PLAYLIST_NAME_MAX ? "text-rose-300" : "text-violet-300/50")}>
                            {form.title.length}/{PLAYLIST_NAME_MAX}
                          </span>
                        }
                      >
                        Playlist name <span className="text-rose-300">*</span>
                      </FieldLabel>
                      <div className="relative">
                        <input
                          ref={titleRef}
                          id="edit-title"
                          value={form.title}
                          onChange={(e) => update("title", e.target.value)}
                          onBlur={() => update("title", form.title.replace(/\s+/g, " ").trim())}
                          placeholder="e.g. Emraan Hashmi Era"
                          disabled={busy || submitting}
                          aria-invalid={Boolean(nameFieldError)}
                          aria-describedby="edit-title-error"
                          maxLength={PLAYLIST_NAME_MAX + 20}
                          className={cn(inputClass, "h-11 pr-9", nameFieldError && "border-rose-400/50")}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2">
                          {nameChecking ? (
                            <Loader2 className="size-4 animate-spin text-violet-300/60" />
                          ) : !titleProblem && normalizedTitle ? (
                            <Check className="size-4 text-emerald-300" />
                          ) : null}
                        </span>
                      </div>
                      <FieldError id="edit-title-error" message={nameFieldError} />
                    </div>

                    <div id="edit-section-description">
                      <FieldLabel
                        htmlFor="edit-description"
                        right={
                          <span className={cn("text-[11px] tabular-nums", form.description.length > PLAYLIST_DESC_MAX ? "text-rose-300" : "text-violet-300/50")}>
                            {form.description.length}/{PLAYLIST_DESC_MAX}
                          </span>
                        }
                      >
                        Description
                      </FieldLabel>
                      <textarea
                        id="edit-description"
                        value={form.description}
                        onChange={(e) => update("description", e.target.value)}
                        placeholder="A curated collection of songs that define an era..."
                        rows={3}
                        disabled={busy || submitting}
                        aria-describedby="edit-description-error"
                        className={cn(inputClass, "min-h-[88px] resize-y py-2.5", errors.description && "border-rose-400/50")}
                      />
                      <FieldError id="edit-description-error" message={errors.description} />
                    </div>

                    <div id="edit-section-metadata">
                      <FieldLabel>Playlist type</FieldLabel>
                      <Segmented
                        label="Playlist type"
                        value={form.playlistType}
                        options={PLAYLIST_TYPES}
                        onChange={(v) => update("playlistType", v)}
                        disabled={busy || submitting}
                      />
                      <FieldError id="edit-type-error" message={errors.metadata} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <SearchableSelectWithOther
                        id="edit-language"
                        label="Language"
                        value={form.language}
                        customValue={form.customLanguage}
                        options={languageOptions}
                        placeholder="Any language"
                        customPlaceholder="Enter custom language..."
                        customInvalid={attempted && form.language === "Other" && !form.customLanguage.trim()}
                        disabled={busy || submitting}
                        onChange={(v) => update("language", v)}
                        onCustomChange={(v) => update("customLanguage", v)}
                      />
                      <SearchableSelectWithOther
                        id="edit-genre"
                        label="Genre"
                        value={form.genre}
                        customValue={form.customGenre}
                        options={genreOptions}
                        placeholder="Any genre"
                        customPlaceholder="Enter custom genre..."
                        customInvalid={attempted && form.genre === "Other" && !form.customGenre.trim()}
                        disabled={busy || submitting}
                        onChange={(v) => update("genre", v)}
                        onCustomChange={(v) => update("customGenre", v)}
                      />
                      <SearchableSelectWithOther
                        id="edit-mood"
                        label="Mood"
                        value={form.mood}
                        customValue={form.customMood}
                        options={PLAYLIST_MOODS}
                        placeholder="Any mood"
                        customPlaceholder="Enter custom mood..."
                        customInvalid={attempted && form.mood === "Other" && !form.customMood.trim()}
                        disabled={busy || submitting}
                        onChange={(v) => update("mood", v)}
                        onCustomChange={(v) => update("customMood", v)}
                      />
                    </div>
                  </Section>
                </section>

                {/* Artwork */}
                <section id="edit-section-appearance" className="scroll-mt-4">
                  <Section icon={ImageIcon} title="Artwork" hint="Paste an image URL or upload a file (JPG, PNG, WebP, GIF up to 10MB).">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setCoverDragging(true);
                        }}
                        onDragLeave={() => setCoverDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setCoverDragging(false);
                          acceptCoverFile(e.dataTransfer.files?.[0]);
                        }}
                        className={cn(
                          "relative size-32 shrink-0 self-center overflow-hidden rounded-xl border border-dashed bg-violet-950/30 transition-colors sm:self-start",
                          coverDragging ? "border-cyan-300 bg-cyan-400/10" : "border-violet-500/30",
                          coverError && "border-rose-400/50"
                        )}
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {previewUrl && !coverError ? (
                            <motion.img
                              key={previewUrl}
                              src={previewUrl}
                              alt="Selected artwork"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 size-full object-cover"
                              onError={() => setCoverBroken(true)}
                            />
                          ) : (
                            <motion.div
                              key="empty"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-violet-300/50"
                            >
                              <ImageIcon className="size-6" />
                              <span className="text-[10px]">Drop image</span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                        {previewUrl && coverError && !coverFile && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={previewUrl} alt="" className="hidden" onLoad={() => setCoverBroken(false)} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-3">
                        <div>
                          <FieldLabel htmlFor="edit-cover-url">Image URL</FieldLabel>
                          <div className="relative">
                            <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-violet-300/40" />
                            <input
                              id="edit-cover-url"
                              value={form.coverUrl}
                              onChange={(e) => {
                                if (coverFile) {
                                  setCoverFile(null);
                                  setCoverPreview(null);
                                }
                                update("coverUrl", e.target.value);
                                setErrors((er) => ({ ...er, cover: undefined }));
                              }}
                              placeholder="https://..."
                              disabled={busy || submitting}
                              aria-invalid={Boolean(coverError)}
                              aria-describedby="edit-cover-error"
                              className={cn(inputClass, "h-10 pl-9", coverError && "border-rose-400/50")}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept={COVER_ALLOWED_TYPES.join(",")}
                            className="sr-only"
                            tabIndex={-1}
                            onChange={(e) => acceptCoverFile(e.target.files?.[0])}
                          />
                          <button
                            type="button"
                            disabled={busy || submitting}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                              "inline-flex h-9 items-center gap-1.5 rounded-lg border border-violet-500/25 bg-violet-950/30 px-3 text-xs text-tx-primary transition-colors hover:bg-violet-500/10 disabled:opacity-50",
                              focusRing
                            )}
                          >
                            {previewUrl ? <RefreshCcw className="size-3.5" /> : <Upload className="size-3.5" />}
                            {previewUrl ? "Replace" : "Upload image"}
                          </button>
                          {(previewUrl || form.coverUrl) && (
                            <button
                              type="button"
                              disabled={busy || submitting}
                              onClick={removeCover}
                              className={cn(
                                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs text-rose-300 transition-colors hover:bg-rose-500/10 disabled:opacity-50",
                                focusRing
                              )}
                            >
                              <Trash2 className="size-3.5" /> Remove
                            </button>
                          )}
                          {coverFile && (
                            <span className="truncate text-xs text-violet-300/60">
                              {coverFile.name} · uploads on save
                            </span>
                          )}
                        </div>
                        <FieldError id="edit-cover-error" message={coverError} />

                        {form.songs.some((s) => s.cover_url) && (
                          <div>
                            <p className="mb-1.5 text-[11px] uppercase tracking-wider text-violet-300/50">
                              Use a song cover
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {form.songs
                                .filter((s) => s.cover_url)
                                .slice(0, 6)
                                .map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    disabled={busy || submitting}
                                    onClick={() => {
                                      if (coverFile) {
                                        setCoverFile(null);
                                        setCoverPreview(null);
                                      }
                                      update("coverUrl", s.cover_url as string);
                                    }}
                                    aria-label={`Use cover from ${s.title}`}
                                    className={cn(
                                      "size-10 overflow-hidden rounded-md border border-violet-500/20 transition-transform hover:scale-105 motion-reduce:transform-none",
                                      focusRing
                                    )}
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={s.cover_url as string} alt="" className="size-full object-cover" />
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Section>
                </section>

                {/* Theme */}
                <section id="edit-section-theme" className="scroll-mt-4">
                  <Section icon={Palette} title="Visual theme" hint="Uses the TuneX theme system. Colors update the preview instantly.">
                    <Segmented
                      label="Theme mode"
                      value={form.themeMode}
                      options={[
                        { value: "auto", label: "Auto" },
                        { value: "custom", label: "Custom" },
                      ]}
                      onChange={(v) => update("themeMode", v)}
                      disabled={busy || submitting}
                    />
                    <AnimatePresence initial={false}>
                      {form.themeMode === "custom" && (
                        <motion.div
                          key="theme-editor"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <MixColorThemeEditor
                            value={form.theme}
                            onChange={(t) => update("theme", t)}
                            previewMode="playlist"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {form.themeMode === "auto" && (
                      <p className="text-xs text-violet-300/60">
                        Auto uses the default TuneX playlist theme. Switch to Custom to pick accent, secondary or mixed colors.
                      </p>
                    )}
                    <FieldError id="edit-theme-error" message={errors.theme} />
                  </Section>
                </section>

                {/* Songs */}
                <section id="edit-section-songs" className="scroll-mt-4">
                  <Section icon={Music2} title="Manage songs" hint="Search, add, remove and reorder songs.">
                    <PlaylistSongSelector
                      selected={form.songs}
                      onChange={handleSongsChange}
                      maxSongs={form.maxSongs}
                      genreOptions={songFilterGenres}
                      languageOptions={songFilterLanguages}
                      error={errors.songs}
                      disabled={busy || submitting}
                    />
                  </Section>
                </section>

                {/* Publishing */}
                <section id="edit-section-publishing" className="scroll-mt-4">
                  <Section icon={Globe} title="Publishing">
                    <div>
                      <FieldLabel>Visibility</FieldLabel>
                      <Segmented
                        label="Visibility"
                        value={form.visibility}
                        options={[
                          { value: "public", label: "Public", icon: Globe },
                          { value: "private", label: "Private", icon: Lock },
                        ]}
                        onChange={(v) => update("visibility", v)}
                        disabled={busy || submitting}
                      />
                      <FieldError id="edit-visibility-error" message={errors.visibility} />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Toggle
                        checked={form.published}
                        onChange={(v) => update("published", v)}
                        icon={BadgeCheck}
                        label="Published"
                        description="Visible to everyone on TuneX."
                        disabled={busy || submitting}
                      />
                      <Toggle
                        checked={form.isActive}
                        onChange={(v) => update("isActive", v)}
                        icon={Check}
                        label="Active"
                        description="Enable this playlist."
                        disabled={busy || submitting}
                      />
                      <Toggle
                        checked={form.isOfficial}
                        onChange={(v) => update("isOfficial", v)}
                        icon={Star}
                        label="Official"
                        description="Mark as a TuneX official playlist."
                        disabled={busy || submitting}
                      />
                      <Toggle
                        checked={form.isFeatured}
                        onChange={(v) => update("isFeatured", v)}
                        icon={Sparkles}
                        label="Featured"
                        description="Eligible for featured placement."
                        disabled={busy || submitting}
                      />
                    </div>
                  </Section>
                </section>
              </div>
            </div>
          </div>

          {/* Sticky footer */}
          <footer className="shrink-0 border-t border-cyan-500/15 bg-[#080d22]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-h-[1rem] text-xs" role="status" aria-live="polite">
                {formError ? (
                  <span className="inline-flex items-center gap-1.5 text-rose-300">
                    <AlertCircle className="size-3.5" /> {formError}
                  </span>
                ) : status === "success" ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <Check className="size-3.5" /> Saved
                  </span>
                ) : healthChecks.attention > 0 ? (
                  <span className="text-amber-300/90">
                    {healthChecks.attention} {healthChecks.attention === 1 ? "thing needs" : "things need"} attention
                  </span>
                ) : (
                  <span className="text-emerald-300/80 flex items-center gap-1.5">
                    <CircleCheck className="size-3.5" /> All good
                  </span>
                )}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={requestClose}
                  disabled={busy || submitting}
                  className={cn(
                    "h-10 rounded-lg px-4 text-sm text-cyan-200/80 transition-colors hover:bg-cyan-500/10 hover:text-white disabled:opacity-40",
                    focusRing
                  )}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={busy || submitting}
                  className={cn(
                    "inline-flex h-10 min-w-[7.5rem] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
                    focusRing
                  )}
                >
                  {status === "saving" && <Loader2 className="size-4 animate-spin" />}
                  {status === "success" && <Check className="size-4 text-emerald-300" />}
                  {status === "saving" ? "Saving Changes..." : status === "success" ? "Saved" : "Save Changes"}
                </button>
              </div>
            </div>
          </footer>
        </DialogContent>

        {/* Unsaved changes dialog */}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent className="border-cyan-500/20 bg-[#080d22] text-tx-primary">
            <AlertDialogHeader>
              <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
              <AlertDialogDescription className="text-slate-300">
                You have unsaved playlist changes. What would you like to do?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-white/10 bg-white/5 text-tx-primary hover:bg-white/10">
                Continue Editing
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={forceClose}
                className="bg-rose-600/90 text-tx-primary hover:bg-rose-600"
              >
                Discard Changes
              </AlertDialogAction>
              <AlertDialogAction
                onClick={() => {
                  setConfirmOpen(false);
                  handleSave();
                }}
                className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary"
              >
                Save Changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Remove all songs confirmation */}
        <AlertDialog open={removeAllOpen} onOpenChange={setRemoveAllOpen}>
          <AlertDialogContent className="border-violet-500/20 bg-[#111A32] text-tx-primary">
            <AlertDialogHeader>
              <AlertDialogTitle>Remove all songs?</AlertDialogTitle>
              <AlertDialogDescription className="text-violet-300/70">
                This will remove all {form.songs.length} songs from this playlist. The original songs will not be deleted from TuneX.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleRemoveAllSongs}
                className="bg-rose-600/90 text-tx-primary hover:bg-rose-600"
              >
                Remove All
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Dialog>
    </MotionConfig>
  );
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function Insight({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-violet-500/10 bg-violet-950/20 px-2.5 py-1.5">
      <span className="block text-[10px] uppercase tracking-wider text-violet-300/50">{label}</span>
      <span className="text-xs font-medium text-tx-primary">{value}</span>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3">
      <div className="shrink-0 rounded-lg bg-violet-950/50 size-10" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-3/4 rounded bg-violet-950/50" />
        <div className="h-2.5 w-1/2 rounded bg-violet-950/30" />
      </div>
    </div>
  );
}
