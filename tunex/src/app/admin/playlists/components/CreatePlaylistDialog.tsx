"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleCheck,
  ImageIcon,
  Link2,
  ListMusic,
  Loader2,
  Music2,
  Palette,
  RefreshCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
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
import MixColorThemeEditor from "@/components/theme/MixColorThemeEditor";
import { cn } from "@/lib/utils";
import {
  COVER_ALLOWED_TYPES,
  COVER_MAX_BYTES,
  DEFAULT_GENRES,
  DEFAULT_LANGUAGES,
  MAX_SONG_OPTIONS,
  PLAYLIST_DESC_MAX,
  PLAYLIST_MAX_SONGS,
  PLAYLIST_MOODS,
  PLAYLIST_NAME_MAX,
  PLAYLIST_TEMPLATES,
  PLAYLIST_TYPES,
  findInvalidThemeColor,
  mergeStudioOptions,
  normalizePlaylistName,
  resolveCustomOption,
  splitCustomOption,
  validateCoverUrl,
  validatePlaylistDescription,
  validatePlaylistName,
  type PlaylistTemplate,
  type PlaylistTypeValue,
  type StudioCreatedPlaylist,
  type StudioFieldErrors,
  type StudioPayload,
  type StudioVisibility,
} from "@/lib/playlists/studio";
import {
  checkPlaylistNameAvailable,
  createPlaylistFromStudio,
  getPlaylistStudioOptions,
} from "../../actions/playlists";
import { SearchableSelectWithOther } from "./SearchableSelect";
import { PlaylistSongSelector, type StudioSong } from "./PlaylistSongSelector";
import {
  PlaylistLivePreview,
  PlaylistPublishSummary,
  PlaylistQualityList,
  evaluateQuality,
  type PreviewState,
} from "./PlaylistLivePreview";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface StudioInitial {
  title?: string;
  description?: string;
  playlistType?: PlaylistTypeValue;
  language?: string;
  genre?: string;
  mood?: string;
  visibility?: StudioVisibility;
  isFeatured?: boolean;
  coverUrl?: string | null;
  theme?: Record<string, unknown> | null;
  songs?: StudioSong[];
  /** When set, the studio shows a "Duplicating …" banner. */
  duplicateOf?: string;
}

interface StudioForm {
  title: string;
  description: string;
  playlistType: PlaylistTypeValue;
  language: string;
  customLanguage: string;
  genre: string;
  customGenre: string;
  mood: string;
  customMood: string;
  visibility: StudioVisibility;
  isOfficial: boolean;
  isFeatured: boolean;
  coverUrl: string;
  themeMode: "auto" | "custom";
  theme: Record<string, unknown> | null;
  maxSongs: number;
  songs: StudioSong[];
}

type Status = "idle" | "creating" | "drafting" | "success" | "error";

interface CreatePlaylistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: StudioInitial;
  onCreated: (playlist: StudioCreatedPlaylist, meta: { draft: boolean }) => void;
}

/* -------------------------------------------------------------------------- */
/* Small UI primitives                                                        */
/* -------------------------------------------------------------------------- */

const inputClass =
  "w-full rounded-lg border border-violet-500/20 bg-violet-950/30 px-3 text-sm text-tx-primary outline-none transition-colors placeholder:text-violet-300/40 focus-visible:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-cyan-400/20 disabled:opacity-60";

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60";

function Section({
  icon: Icon,
  title,
  hint,
  children,
  id,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="rounded-2xl border border-violet-500/12 bg-[#0c0318]/70 p-4 sm:p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-tx-heading">{title}</h3>
          {hint && <p className="mt-0.5 text-xs text-violet-300/60">{hint}</p>}
        </div>
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function FieldLabel({ htmlFor, children, right }: { htmlFor?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[11px] font-medium uppercase tracking-wider text-violet-300/60">
        {children}
      </label>
      {right}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300">
      <AlertCircle className="size-3.5 shrink-0" /> {message}
    </p>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: React.ComponentType<{ className?: string }> }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs transition-all active:scale-[0.97] motion-reduce:transition-none",
              focusRing,
              active
                ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-100"
                : "border-violet-500/20 bg-violet-950/30 text-violet-200/80 hover:border-violet-400/40 hover:text-tx-hover"
            )}
          >
            {opt.icon && <opt.icon className="size-3.5" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
  icon: Icon,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border border-violet-500/15 bg-violet-950/20 px-3 py-2.5 text-left transition-colors hover:border-violet-400/30 disabled:cursor-not-allowed disabled:opacity-50",
        focusRing
      )}
    >
      {Icon && <Icon className={cn("size-4 shrink-0", checked ? "text-cyan-300" : "text-violet-300/50")} />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-tx-primary">{label}</span>
        {description && <span className="block text-xs text-violet-300/60">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors motion-reduce:transition-none",
          checked ? "bg-cyan-400/80" : "bg-violet-500/25"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white transition-all motion-reduce:transition-none",
            checked ? "left-[1.125rem]" : "left-0.5"
          )}
        />
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function isEmptyTheme(theme: Record<string, unknown> | null | undefined) {
  return !theme || Object.keys(theme).length === 0;
}

function buildInitialForm(initial?: StudioInitial): StudioForm {
  const theme = isEmptyTheme(initial?.theme) ? null : (initial!.theme as Record<string, unknown>);
  const languageState = splitCustomOption(initial?.language, DEFAULT_LANGUAGES);
  const genreState = splitCustomOption(initial?.genre, DEFAULT_GENRES);
  const moodState = splitCustomOption(initial?.mood, PLAYLIST_MOODS);
  return {
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    playlistType: initial?.playlistType ?? "official",
    language: languageState.value,
    customLanguage: languageState.custom,
    genre: genreState.value,
    customGenre: genreState.custom,
    mood: moodState.value,
    customMood: moodState.custom,
    visibility: initial?.visibility ?? "public",
    isOfficial: true,
    isFeatured: initial?.isFeatured ?? false,
    coverUrl: initial?.coverUrl ?? "",
    themeMode: theme ? "custom" : "auto",
    theme,
    maxSongs: PLAYLIST_MAX_SONGS,
    songs: initial?.songs ?? [],
  };
}

function snapshot(form: StudioForm, file: File | null) {
  return JSON.stringify({
    ...form,
    songs: form.songs.map((s) => s.id),
    file: file ? `${file.name}:${file.size}:${file.lastModified}` : null,
  });
}

/* -------------------------------------------------------------------------- */
/* Public component                                                           */
/* -------------------------------------------------------------------------- */

export function CreatePlaylistDialog(props: CreatePlaylistDialogProps) {
  // Mount the studio only while open so every session starts from a clean (or duplicated) state.
  if (!props.open) return null;
  return <PlaylistStudio {...props} />;
}

function PlaylistStudio({ onOpenChange, initial, onCreated }: CreatePlaylistDialogProps) {
  const [form, setForm] = useState<StudioForm>(() => buildInitialForm(initial));
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [coverDragging, setCoverDragging] = useState(false);

  const [errors, setErrors] = useState<StudioFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [lastAction, setLastAction] = useState<"create" | "draft">("create");

  const [nameCheck, setNameCheck] = useState<{ name: string; taken: boolean } | null>(null);
  const [attempted, setAttempted] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [opts, setOpts] = useState<{ genres: string[]; languages: string[] }>({ genres: [], languages: [] });

  const [initialSnap, setInitialSnap] = useState(() => snapshot(buildInitialForm(initial), null));
  const submittingRef = useRef(false);
  const closingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const busy = status === "creating" || status === "drafting" || status === "success";
  const dirty = snapshot(form, coverFile) !== initialSnap;

  const update = useCallback(<K extends keyof StudioForm>(key: K, value: StudioForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus((s) => (s === "error" ? "idle" : s));
  }, []);

  /* ---- option lookup ---- */
  useEffect(() => {
    let cancelled = false;
    getPlaylistStudioOptions()
      .then((o) => !cancelled && setOpts(o))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const languageOptions = useMemo(() => mergeStudioOptions(DEFAULT_LANGUAGES, opts.languages), [opts.languages]);
  const genreOptions = useMemo(() => mergeStudioOptions(DEFAULT_GENRES, opts.genres), [opts.genres]);

  /* ---- duplicate-name check (debounced) ---- */
  const normalizedTitle = normalizePlaylistName(form.title);
  const titleFormatError = validatePlaylistName(form.title);
  const nameTaken = nameCheck?.name === normalizedTitle && nameCheck.taken;
  const nameChecking = !titleFormatError && nameCheck?.name !== normalizedTitle;
  useEffect(() => {
    if (titleFormatError) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await checkPlaylistNameAvailable(normalizedTitle);
        if (!cancelled) setNameCheck({ name: normalizedTitle, taken: !res.available });
      } catch {
        // Transient failure: the server re-checks on create, so don't block the admin.
        if (!cancelled) setNameCheck({ name: normalizedTitle, taken: false });
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalizedTitle, titleFormatError]);

  /* ---- blob URL lifecycle ---- */
  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  /* ---- guard hard navigation / refresh while dirty ---- */
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* ---- derived artwork state ---- */
  const urlError = form.coverUrl.trim() ? validateCoverUrl(form.coverUrl) : null;
  const previewUrl = coverFile ? coverPreview : !urlError && form.coverUrl.trim() ? form.coverUrl.trim() : null;
  const coverBroken = brokenUrl !== null && brokenUrl === previewUrl;
  const coverError =
    errors.cover ?? urlError ?? (coverBroken && !coverFile ? "We couldn't load an image from that URL." : null);
  const hasArtwork = Boolean(previewUrl) && !coverError;

  function acceptCoverFile(file: File | undefined | null) {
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
  }

  function removeCover() {
    setCoverFile(null);
    setCoverPreview(null);
    setForm((f) => ({ ...f, coverUrl: "" }));
    setErrors((e) => ({ ...e, cover: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  /* ---- templates (client presets, metadata only) ---- */
  function applyTemplate(t: PlaylistTemplate) {
    setTemplateId(t.id);
    setForm((f) => {
      const nextMood = t.mood || f.mood;
      const nextGenre = t.genre || f.genre;
      const nextLanguage = t.language || f.language;
      return {
        ...f,
        title: t.name,
        description: t.description,
        playlistType: t.playlistType,
        mood: nextMood,
        customMood: nextMood === "Other" ? f.customMood : "",
        genre: nextGenre,
        customGenre: nextGenre === "Other" ? f.customGenre : "",
        language: nextLanguage,
        customLanguage: nextLanguage === "Other" ? f.customLanguage : "",
      };
    });
  }

  /* ---- quality / readiness ---- */
  const quality = evaluateQuality({
    title: form.title,
    description: form.description,
    hasArtwork,
    songCount: form.songs.length,
  });
  const titleProblem = titleFormatError || (nameTaken ? "A playlist with this name already exists." : null);
  // Name problems other than "empty" are extra issues (empty is already counted by the quality check).
  const attention = quality.attention + (titleProblem && form.title.trim() ? 1 : 0);
  const ready = attention === 0 && !titleProblem && !coverError;

  const resolvedLanguage = resolveCustomOption(form.language, form.customLanguage);
  const resolvedGenre = resolveCustomOption(form.genre, form.customGenre);
  const resolvedMood = resolveCustomOption(form.mood, form.customMood);

  const previewState: PreviewState = {
    title: form.title,
    description: form.description,
    coverUrl: hasArtwork ? previewUrl : null,
    theme: form.themeMode === "custom" ? form.theme : null,
    isOfficial: form.isOfficial,
    isFeatured: form.isFeatured,
    songCount: form.songs.length,
    playlistType: form.playlistType,
    language: resolvedLanguage,
    genre: resolvedGenre,
    mood: resolvedMood,
    visibility: form.visibility,
    ready,
  };

  /* ---- closing ---- */
  function forceClose() {
    closingRef.current = true;
    onOpenChange(false);
  }

  function requestClose() {
    if (busy) return;
    if (dirty) {
      setConfirmOpen(true);
      return;
    }
    forceClose();
  }

  /* ---- validation + submit ---- */
  function validate(): StudioFieldErrors {
    const next: StudioFieldErrors = {};
    const nameErr = validatePlaylistName(form.title) ?? (nameTaken ? "A playlist with this name already exists." : null);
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
  }

  function focusFirstError(next: StudioFieldErrors) {
    const order: (keyof StudioFieldErrors)[] = ["title", "description", "cover", "theme", "songs", "visibility", "metadata"];
    const first = order.find((k) => next[k]);
    if (!first) return;
    if (first === "title") titleRef.current?.focus();
    document.getElementById(`studio-section-${first}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  async function submit(publish: boolean) {
    if (submittingRef.current || busy) return;
    setAttempted(true);
    setLastAction(publish ? "create" : "draft");
    setFormError(null);

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatus("error");
      setFormError("Please fix the highlighted fields.");
      focusFirstError(clientErrors);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setStatus(publish ? "creating" : "drafting");

    try {
      const payload: StudioPayload = {
        title: normalizePlaylistName(form.title),
        description: form.description.trim(),
        playlistType: form.playlistType,
        language: resolvedLanguage,
        genre: resolvedGenre,
        mood: resolvedMood,
        visibility: form.visibility,
        isOfficial: form.isOfficial,
        isFeatured: form.isFeatured,
        publish,
        coverUrl: coverFile ? null : form.coverUrl.trim() || null,
        theme: form.themeMode === "custom" && !isEmptyTheme(form.theme) ? form.theme : null,
        songIds: form.songs.map((s) => s.id),
        maxSongs: form.maxSongs,
      };
      const fd = new FormData();
      fd.append("payload", JSON.stringify(payload));
      if (coverFile) fd.append("coverFile", coverFile);

      const res = await createPlaylistFromStudio(fd);

      if (!res.success) {
        setErrors(res.fieldErrors ?? {});
        if (res.fieldErrors?.title?.includes("already exists")) {
          setNameCheck({ name: normalizePlaylistName(form.title), taken: true });
        }
        setFormError(res.error);
        setStatus("error");
        focusFirstError(res.fieldErrors ?? {});
        return;
      }

      // Success: mark clean so closing never prompts, then let the success state breathe briefly.
      setInitialSnap(snapshot(form, coverFile));
      setStatus("success");
      onCreated(res.data, { draft: !publish });
      window.setTimeout(forceClose, 650);
    } catch (err) {
      console.error("Playlist studio submit failed:", err);
      setFormError("We couldn't reach the server. Check your connection and try again.");
      setStatus("error");
      toast.error("Network problem", { description: "Nothing was saved. You can retry safely." });
    } finally {
      submittingRef.current = false;
    }
  }

  /* ---- button labels ---- */
  const createLabel =
    status === "creating"
      ? "Creating Playlist..."
      : status === "success" && lastAction === "create"
        ? "Playlist Created"
        : status === "error" && lastAction === "create"
          ? "Try Again"
          : "Create Playlist";
  const draftLabel =
    status === "drafting"
      ? "Saving..."
      : status === "success" && lastAction === "draft"
        ? "Draft Saved"
        : status === "error" && lastAction === "draft"
          ? "Try Again"
          : "Save Draft";

  let nameFieldError: string | null = errors.title ?? null;
  if (!nameFieldError) {
    if (form.title.trim() && titleProblem) nameFieldError = titleProblem;
    else if (attempted && !form.title.trim()) nameFieldError = "Playlist name is required.";
  }

  return (
    <MotionConfig reducedMotion="user">
      <Dialog
        open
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
            // Let an open combobox consume ESC first.
            const el = document.activeElement as HTMLElement | null;
            if (el?.getAttribute("aria-expanded") === "true") e.preventDefault();
          }}
          className={cn(
            "flex flex-col gap-0 overflow-hidden border border-violet-500/20 bg-[#08010f] p-0 text-tx-primary ring-0",
            "left-0 top-0 h-[100dvh] max-w-none translate-x-0 translate-y-0 rounded-none",
            "sm:left-1/2 sm:top-1/2 sm:h-[min(92dvh,920px)] sm:max-w-[min(1180px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
            "shadow-[0_24px_80px_rgba(0,0,0,0.6)] motion-reduce:animate-none"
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
                  Create Official Playlist
                </DialogTitle>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    ready
                      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                      : "border-violet-400/25 bg-violet-500/10 text-violet-200"
                  )}
                  aria-live="polite"
                >
                  <span className={cn("size-1.5 rounded-full", ready ? "bg-emerald-300" : "bg-violet-300")} />
                  {ready ? "Ready to publish" : "Draft"}
                </span>
              </div>
              <DialogDescription className="mt-1 text-xs text-violet-300/70 sm:text-sm">
                Build a curated listening experience for TuneX.
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={busy}
              aria-label="Close create playlist"
              className={cn(
                "rounded-lg p-2 text-violet-300/70 transition-colors hover:bg-violet-500/10 hover:text-tx-hover disabled:opacity-40",
                focusRing
              )}
            >
              <X className="size-5" />
            </button>
          </header>

          {/* Scrollable body (single scroll container) */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain cyber-scrollbar">
            <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6">
              {/* Preview column */}
              <aside className="space-y-3 lg:sticky lg:top-0 lg:self-start" aria-label="Playlist preview">
                <button
                  type="button"
                  onClick={() => setPreviewOpen((o) => !o)}
                  aria-expanded={previewOpen}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border border-violet-500/15 bg-violet-950/30 px-3 py-2.5 text-sm text-tx-primary lg:hidden",
                    focusRing
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="size-4 text-cyan-300" /> Live preview &amp; summary
                  </span>
                  <ChevronDown className={cn("size-4 transition-transform", previewOpen && "rotate-180")} />
                </button>
                <div className={cn("space-y-4", previewOpen ? "block" : "hidden", "lg:block")}>
                  <PlaylistLivePreview state={previewState} />
                  <PlaylistQualityList quality={quality} />
                  <PlaylistPublishSummary state={previewState} />
                </div>
              </aside>

              {/* Form column */}
              <div className="min-w-0 space-y-5">
                {initial?.duplicateOf && (
                  <div className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-xs text-cyan-100">
                    <Wand2 className="size-4 shrink-0 text-cyan-300" />
                    Duplicating &ldquo;{initial.duplicateOf}&rdquo;. The original playlist stays untouched.
                  </div>
                )}

                {/* Templates */}
                <section aria-label="Start from template">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-violet-300/60">
                    Start from template
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYLIST_TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        disabled={busy}
                        onClick={() => applyTemplate(t)}
                        aria-pressed={templateId === t.id}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition-all active:scale-[0.97] motion-reduce:transition-none",
                          focusRing,
                          templateId === t.id
                            ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-100"
                            : "border-violet-500/20 bg-violet-950/30 text-violet-200/80 hover:border-violet-400/40"
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Identity */}
                <Section icon={Sparkles} title="Playlist identity" hint="The name and story listeners see first." id="studio-section-title">
                  <div>
                    <FieldLabel
                      htmlFor="studio-title"
                      right={
                        <span
                          className={cn(
                            "text-[11px] tabular-nums",
                            form.title.length > PLAYLIST_NAME_MAX ? "text-rose-300" : "text-violet-300/50"
                          )}
                        >
                          {form.title.length}/{PLAYLIST_NAME_MAX}
                        </span>
                      }
                    >
                      Playlist name <span className="text-rose-300">*</span>
                    </FieldLabel>
                    <div className="relative">
                      <input
                        ref={titleRef}
                        id="studio-title"
                        value={form.title}
                        onChange={(e) => update("title", e.target.value)}
                        onBlur={() => update("title", form.title.replace(/\s+/g, " ").trim())}
                        placeholder="e.g.Chill vibes"
                        disabled={busy}
                        aria-invalid={Boolean(nameFieldError)}
                        aria-describedby="studio-title-error"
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
                    <FieldError id="studio-title-error" message={nameFieldError} />
                  </div>

                  <div id="studio-section-description">
                    <FieldLabel
                      htmlFor="studio-description"
                      right={
                        <span
                          className={cn(
                            "text-[11px] tabular-nums",
                            form.description.length > PLAYLIST_DESC_MAX ? "text-rose-300" : "text-violet-300/50"
                          )}
                        >
                          {form.description.length}/{PLAYLIST_DESC_MAX}
                        </span>
                      }
                    >
                      Description
                    </FieldLabel>
                    <textarea
                      id="studio-description"
                      value={form.description}
                      onChange={(e) => update("description", e.target.value)}
                      placeholder="A curated collection of songs that define an era..."
                      rows={3}
                      disabled={busy}
                      aria-describedby="studio-description-error"
                      className={cn(inputClass, "min-h-[88px] resize-y py-2.5", errors.description && "border-rose-400/50")}
                    />
                    <FieldError id="studio-description-error" message={errors.description} />
                  </div>

                  <div id="studio-section-metadata">
                    <FieldLabel>Playlist type</FieldLabel>
                    <Segmented
                      label="Playlist type"
                      value={form.playlistType}
                      options={PLAYLIST_TYPES}
                      onChange={(v) => update("playlistType", v)}
                      disabled={busy}
                    />
                    <FieldError id="studio-type-error" message={errors.metadata} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <SearchableSelectWithOther
                      id="studio-language"
                      label="Language"
                      value={form.language}
                      customValue={form.customLanguage}
                      options={languageOptions}
                      placeholder="Any language"
                      customPlaceholder="Enter custom language..."
                      customInvalid={attempted && form.language === "Other" && !form.customLanguage.trim()}
                      disabled={busy}
                      onChange={(v) => update("language", v)}
                      onCustomChange={(v) => update("customLanguage", v)}
                    />
                    <SearchableSelectWithOther
                      id="studio-genre"
                      label="Genre"
                      value={form.genre}
                      customValue={form.customGenre}
                      options={genreOptions}
                      placeholder="Any genre"
                      customPlaceholder="Enter custom genre..."
                      customInvalid={attempted && form.genre === "Other" && !form.customGenre.trim()}
                      disabled={busy}
                      onChange={(v) => update("genre", v)}
                      onCustomChange={(v) => update("customGenre", v)}
                    />
                    <SearchableSelectWithOther
                      id="studio-mood"
                      label="Mood"
                      value={form.mood}
                      customValue={form.customMood}
                      options={PLAYLIST_MOODS}
                      placeholder="Any mood"
                      customPlaceholder="Enter custom mood..."
                      customInvalid={attempted && form.mood === "Other" && !form.customMood.trim()}
                      disabled={busy}
                      onChange={(v) => update("mood", v)}
                      onCustomChange={(v) => update("customMood", v)}
                    />
                  </div>
                </Section>

                {/* Artwork */}
                <Section icon={ImageIcon} title="Artwork" hint="Paste an image URL or upload a file (JPG, PNG, WebP, GIF up to 10MB)." id="studio-section-cover">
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
                            onError={() => setBrokenUrl(previewUrl)}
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
                      {/* Probe to detect broken URLs even when the preview is hidden by the error state */}
                      {previewUrl && coverError && !coverFile && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={previewUrl} alt="" className="hidden" onLoad={() => setBrokenUrl(null)} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-3">
                      <div>
                        <FieldLabel htmlFor="studio-cover-url">Image URL</FieldLabel>
                        <div className="relative">
                          <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-violet-300/40" />
                          <input
                            id="studio-cover-url"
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
                            disabled={busy}
                            aria-invalid={Boolean(coverError)}
                            aria-describedby="studio-cover-error"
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
                          disabled={busy}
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
                            disabled={busy}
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
                            {coverFile.name} · uploads when you save
                          </span>
                        )}
                      </div>
                      <FieldError id="studio-cover-error" message={coverError} />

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
                                  disabled={busy}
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

                {/* Theme */}
                <Section icon={Palette} title="Visual theme" hint="Uses the TuneX theme system. Colors update the preview instantly." id="studio-section-theme">
                  <Segmented
                    label="Theme mode"
                    value={form.themeMode}
                    options={[
                      { value: "auto", label: "Auto" },
                      { value: "custom", label: "Custom" },
                    ]}
                    onChange={(v) => update("themeMode", v)}
                    disabled={busy}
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
                  <FieldError id="studio-theme-error" message={errors.theme} />
                </Section>

                {/* Curation */}
                <Section icon={SlidersHorizontal} title="Curation" hint="Limits and automation for this playlist.">
                  <div>
                    <FieldLabel>Maximum songs</FieldLabel>
                    <div role="radiogroup" aria-label="Maximum songs" className="flex flex-wrap gap-1.5">
                      {MAX_SONG_OPTIONS.map((n) => {
                        const tooSmall = n < form.songs.length;
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={form.maxSongs === n}
                            disabled={busy || tooSmall}
                            onClick={() => update("maxSongs", n)}
                            className={cn(
                              "h-8 rounded-lg border px-3 text-xs transition-all active:scale-[0.97] disabled:opacity-35",
                              focusRing,
                              form.maxSongs === n
                                ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-100"
                                : "border-violet-500/20 bg-violet-950/30 text-violet-200/80 hover:border-violet-400/40"
                            )}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-xs text-violet-300/50">
                      Caps how many songs can be added. Enforced here and on the server (hard limit {PLAYLIST_MAX_SONGS}).
                    </p>
                  </div>
                  <Toggle
                    checked={false}
                    onChange={() => undefined}
                    disabled
                    icon={Sparkles}
                    label="Auto-update playlist"
                    description="Coming soon. Needs dynamic playlist rules (new releases, most played, trending), which the TuneX database doesn't support yet."
                  />
                </Section>

                {/* Songs */}
                <Section icon={Music2} title="Add songs" hint="Search the TuneX catalogue, then drag selected songs into order." id="studio-section-songs">
                  <PlaylistSongSelector
                    selected={form.songs}
                    onChange={(songs) => update("songs", songs)}
                    maxSongs={form.maxSongs}
                    genreOptions={opts.genres}
                    languageOptions={opts.languages}
                    error={errors.songs}
                    disabled={busy}
                  />
                </Section>

                {/* Publishing */}
                <Section icon={Globe} title="Publishing options" id="studio-section-visibility">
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
                      disabled={busy}
                    />
                    <p className="mt-1.5 text-xs text-violet-300/50">
                      Create Playlist publishes it. Save Draft stores it unpublished.
                    </p>
                    <FieldError id="studio-visibility-error" message={errors.visibility} />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Toggle
                      checked={form.isOfficial}
                      onChange={(v) => update("isOfficial", v)}
                      icon={BadgeCheck}
                      label="Official"
                      description="Marked as a TuneX official playlist."
                      disabled={busy}
                    />
                    <Toggle
                      checked={form.isFeatured}
                      onChange={(v) => update("isFeatured", v)}
                      icon={Star}
                      label="Featured"
                      description="Eligible for featured placement."
                      disabled={busy}
                    />
                  </div>
                </Section>
              </div>
            </div>
          </div>

          {/* Sticky footer */}
          <footer className="shrink-0 border-t border-violet-500/15 bg-[#08010f]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-h-[1rem] text-xs" role="status" aria-live="polite">
                {formError ? (
                  <span className="inline-flex items-center gap-1.5 text-rose-300">
                    <AlertCircle className="size-3.5" /> {formError}
                  </span>
                ) : ready ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <CircleCheck className="size-3.5" /> Ready to publish
                  </span>
                ) : (
                  <span className="text-amber-300/90">
                    {attention} {attention === 1 ? "thing needs" : "things need"} attention
                  </span>
                )}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={requestClose}
                  disabled={busy}
                  className={cn(
                    "h-10 rounded-lg px-4 text-sm text-violet-200/80 transition-colors hover:bg-violet-500/10 hover:text-tx-hover disabled:opacity-40",
                    focusRing
                  )}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => submit(false)}
                  disabled={busy}
                  className={cn(
                    "inline-flex h-10 min-w-[7.5rem] items-center justify-center gap-2 rounded-lg border border-violet-500/30 bg-violet-950/40 px-4 text-sm text-tx-primary transition-all hover:border-violet-400/50 hover:bg-violet-500/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
                    focusRing
                  )}
                >
                  {status === "drafting" && <Loader2 className="size-4 animate-spin" />}
                  {status === "success" && lastAction === "draft" && <Check className="size-4 text-emerald-300" />}
                  {draftLabel}
                </button>
                <button
                  type="button"
                  onClick={() => submit(true)}
                  disabled={busy}
                  className={cn(
                    "inline-flex h-10 min-w-[10rem] items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium text-tx-active transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80",
                    "bg-gradient-to-r from-cyan-600 to-violet-600 shadow-lg shadow-violet-600/20 hover:from-cyan-500 hover:to-violet-500",
                    status === "success" && lastAction === "create" && "from-emerald-600 to-emerald-500",
                    status === "error" && lastAction === "create" && "from-rose-600 to-rose-500",
                    focusRing
                  )}
                >
                  {status === "creating" && <Loader2 className="size-4 animate-spin" />}
                  {status === "success" && lastAction === "create" && <Check className="size-4" />}
                  {createLabel}
                </button>
              </div>
            </div>
          </footer>
        </DialogContent>
      </Dialog>

      {/* Unsaved changes */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="border-violet-500/20 bg-[#111A32] text-tx-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved changes</AlertDialogTitle>
            <AlertDialogDescription className="text-violet-300/70">
              You have unsaved playlist changes. What would you like to do?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-violet-500/20 bg-violet-950/40 text-tx-primary hover:bg-violet-950/30">
              Continue Editing
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={forceClose}
              className="bg-rose-600/90 text-tx-primary hover:bg-rose-600"
            >
              Discard Changes
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => void submit(false)}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary"
            >
              Save Draft
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MotionConfig>
  );
}
