"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Disc,
  Edit3,
  ExternalLink,
  Link2,
  Link2Off,
  Loader2,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ALL_CREDIT_ROLES,
  CORE_CREDIT_ROLES,
  CREDIT_ROLE_CATEGORIES,
  CREDIT_SOURCES,
  findDuplicateCreditConflicts,
  getCreditRoleMeta,
  getCreditSourceLabel,
  normalizeCreditContributorName,
  type CreditRoleCategory,
  type CreditVerificationStatus,
  type SongCreditInput,
} from "@/lib/credits/types";
import {
  saveAdminSongCredits,
  type AdminArtistDirectoryItem,
  type AdminSongCreditRow,
} from "@/app/admin/actions/song-credits";
import {
  ArtistCreditLinker,
  CreditVerificationBadge,
} from "./ArtistCreditLinker";

interface EditableCreditItem extends SongCreditInput {
  localKey: string;
  allowUnlinked?: boolean;
  verified_at?: string | null;
}

interface SongCreditEditorDialogProps {
  open: boolean;
  song: AdminSongCreditRow | null;
  artists: AdminArtistDirectoryItem[];
  initialRoleToFocus?: CreditRoleCategory | null;
  onClose: () => void;
  onSaved: (updatedSong: AdminSongCreditRow) => void;
  onArtistCreated?: (artist: AdminArtistDirectoryItem) => void;
}

const DEFAULT_FORM_STATE = (
  role: CreditRoleCategory = "producer",
): {
  editingKey: string | null;
  role_category: CreditRoleCategory;
  official_role: string;
  officialRoleTouched: boolean;
  contributor_name: string;
  artist_id: string | null;
  allowUnlinked: boolean;
  source: string;
  source_url: string;
  verification_status: CreditVerificationStatus;
  notes: string;
} => ({
  editingKey: null,
  role_category: role,
  official_role: getCreditRoleMeta(role).label,
  officialRoleTouched: false,
  contributor_name: "",
  artist_id: null,
  allowUnlinked: false,
  source: "official_label",
  source_url: "",
  verification_status: "verified",
  notes: "",
});

export function SongCreditEditorDialog({
  open,
  song,
  artists,
  initialRoleToFocus,
  onClose,
  onSaved,
  onArtistCreated,
}: SongCreditEditorDialogProps) {
  if (!open || !song) return null;

  const editorKey = `${song.id}:${song.updated_at}:${initialRoleToFocus || "default"}`;

  return (
    <SongCreditEditorDialogInner
      key={editorKey}
      open={open}
      song={song}
      artists={artists}
      initialRoleToFocus={initialRoleToFocus}
      onClose={onClose}
      onSaved={onSaved}
      onArtistCreated={onArtistCreated}
    />
  );
}

function SongCreditEditorDialogInner({
  open,
  song,
  artists,
  initialRoleToFocus,
  onClose,
  onSaved,
  onArtistCreated,
}: SongCreditEditorDialogProps & { song: AdminSongCreditRow }) {
  const [items, setItems] = useState<EditableCreditItem[]>(() =>
    song.credits.map((c, idx) => ({
      localKey: c.id || `credit-${idx}-${c.role_category}-${c.normalized_name}`,
      id: c.id,
      artist_id: c.artist_id,
      contributor_name: c.contributor_name,
      role_category: c.role_category,
      official_role: c.official_role,
      source: c.source || "manual_admin",
      source_url: c.source_url,
      verification_status: c.verification_status,
      position: typeof c.position === "number" ? c.position : idx,
      notes: c.notes,
      allowUnlinked: !c.artist_id,
      verified_at: c.verified_at,
    })),
  );
  const [form, setForm] = useState(() =>
    DEFAULT_FORM_STATE(initialRoleToFocus || "producer"),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const artistMap = useMemo(
    () => new Map(artists.map((a) => [a.id, a])),
    [artists],
  );

  const duplicateErrors = useMemo(
    () => findDuplicateCreditConflicts(items),
    [items],
  );

  const confirmedCredits = useMemo(
    () => items.filter((i) => i.verification_status === "verified"),
    [items],
  );

  const pendingOrDisputedCredits = useMemo(
    () => items.filter((i) => i.verification_status !== "verified"),
    [items],
  );

  const missingRoles = useMemo(() => {
    const present = new Set(items.map((i) => i.role_category));
    return ALL_CREDIT_ROLES.filter((r) => !present.has(r));
  }, [items]);

  const resetForm = (nextRole: CreditRoleCategory = "producer") => {
    setForm(DEFAULT_FORM_STATE(nextRole));
  };

  const handleStartEditItem = (item: EditableCreditItem) => {
    setForm({
      editingKey: item.localKey,
      role_category: item.role_category,
      official_role: item.official_role,
      officialRoleTouched: true,
      contributor_name: item.contributor_name,
      artist_id: item.artist_id || null,
      allowUnlinked: Boolean(item.allowUnlinked),
      source: item.source || "manual_admin",
      source_url: item.source_url || "",
      verification_status: item.verification_status,
      notes: item.notes || "",
    });
  };

  const handleApplyForm = () => {
    const cleanName = form.contributor_name.replace(/\s+/g, " ").trim();
    if (!cleanName) {
      toast.error("Please enter or select a contributor");
      return;
    }

    const officialRole =
      form.official_role.replace(/\s+/g, " ").trim() ||
      getCreditRoleMeta(form.role_category).label;
    const norm = normalizeCreditContributorName(cleanName);

    // Check duplicate against other items
    const conflict = items.find((other) => {
      if (form.editingKey && other.localKey === form.editingKey) return false;
      if (other.role_category !== form.role_category) return false;
      if (form.artist_id && other.artist_id === form.artist_id) return true;
      return normalizeCreditContributorName(other.contributor_name) === norm;
    });

    if (conflict) {
      toast.error(
        `Duplicate prevented: "${cleanName}" is already credited as ${getCreditRoleMeta(form.role_category).label} on this song.`,
      );
      return;
    }

    if (form.editingKey) {
      setItems((prev) =>
        prev.map((item) =>
          item.localKey === form.editingKey
            ? {
                ...item,
                role_category: form.role_category,
                official_role: officialRole,
                contributor_name: cleanName,
                artist_id: form.artist_id,
                allowUnlinked: form.allowUnlinked,
                source: form.source,
                source_url: form.source_url.trim() || null,
                verification_status: form.verification_status,
                notes: form.notes.trim() || null,
              }
            : item,
        ),
      );
      toast.success("Credit updated in draft — click Save Changes to persist");
    } else {
      const newItem: EditableCreditItem = {
        localKey: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        id: null,
        role_category: form.role_category,
        official_role: officialRole,
        contributor_name: cleanName,
        artist_id: form.artist_id,
        allowUnlinked: form.allowUnlinked,
        source: form.source,
        source_url: form.source_url.trim() || null,
        verification_status: form.verification_status,
        position: items.length,
        notes: form.notes.trim() || null,
      };
      setItems((prev) => [...prev, newItem]);
    }

    setIsDirty(true);
    resetForm(form.role_category);
  };

  const handleRemoveItem = (localKey: string) => {
    setItems((prev) =>
      prev
        .filter((i) => i.localKey !== localKey)
        .map((i, idx) => ({ ...i, position: idx })),
    );
    if (form.editingKey === localKey) {
      resetForm();
    }
    setIsDirty(true);
  };

  const handleQuickVerify = (localKey: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.localKey === localKey
          ? {
              ...i,
              verification_status:
                i.verification_status === "verified"
                  ? "unverified"
                  : "verified",
            }
          : i,
      ),
    );
    setIsDirty(true);
  };

  const handleMoveItem = (localKey: string, delta: -1 | 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.localKey === localKey);
      if (idx < 0) return prev;
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((item, pos) => ({ ...item, position: pos }));
    });
    setIsDirty(true);
  };

  const handleSaveToSupabase = async () => {
    if (!song) return;
    if (duplicateErrors.length > 0) {
      toast.error(duplicateErrors[0]);
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveAdminSongCredits({
        songId: song.id,
        credits: items.map((item, idx) => ({
          id: item.id || null,
          artist_id: item.artist_id || null,
          contributor_name: item.contributor_name,
          role_category: item.role_category,
          official_role: item.official_role,
          source: item.source,
          source_url: item.source_url || null,
          verification_status: item.verification_status,
          position: idx,
          notes: item.notes || null,
          allowUnlinked: item.allowUnlinked,
        })),
      });

      if (!res.success || !res.song) {
        toast.error(res.error || "Failed to save song credits");
        return;
      }

      toast.success(
        `Saved ${res.song.totalCredits} credits for "${res.song.title}" to Supabase`,
      );
      setIsDirty(false);
      onSaved(res.song);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save credits",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const renderCreditRow = (item: EditableCreditItem, index: number) => {
    const roleMeta = getCreditRoleMeta(item.role_category);
    const linkedArtist = item.artist_id ? artistMap.get(item.artist_id) : null;
    const isEditingThis = form.editingKey === item.localKey;

    return (
      <div
        key={item.localKey}
        className={cn(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border transition-all",
          isEditingThis
            ? "border-cyan-400/60 bg-cyan-950/25"
            : "border-[#263451] bg-[#0D1224]/80 hover:border-[#374c76]",
        )}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="relative size-9 rounded-full overflow-hidden border border-[#263451] bg-[#17213B] shrink-0 mt-0.5">
            {linkedArtist?.photo_url ? (
              <SafeImage
                src={linkedArtist.photo_url}
                alt={linkedArtist.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="size-full flex items-center justify-center text-xs font-bold text-cyan-300">
                {item.contributor_name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-white">
                {item.contributor_name}
              </span>
              {linkedArtist ? (
                <Badge
                  variant="outline"
                  className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[9px] px-1.5 py-0 gap-1"
                >
                  <Link2 className="size-2.5" />
                  Artist Linked
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-amber-500/30 bg-amber-500/10 text-amber-300 text-[9px] px-1.5 py-0 gap-1"
                >
                  <Link2Off className="size-2.5" />
                  Unlinked
                </Badge>
              )}
              <CreditVerificationBadge status={item.verification_status} />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <Badge
                variant="outline"
                className={cn("text-[10px] px-1.5 py-0", roleMeta.badgeClass)}
              >
                {roleMeta.label}
              </Badge>
              {item.official_role.toLowerCase() !== roleMeta.label.toLowerCase() && (
                <span className="text-cyan-200 font-medium">
                  Official: &ldquo;{item.official_role}&rdquo;
                </span>
              )}
              <span>•</span>
              <span>Source: {getCreditSourceLabel(item.source)}</span>
              {item.source_url && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-cyan-400 hover:underline"
                >
                  ref
                  <ExternalLink className="size-2.5" />
                </a>
              )}
            </div>

            {item.notes && (
              <p className="text-[10px] text-slate-400 italic">{item.notes}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={index === 0}
            onClick={() => handleMoveItem(item.localKey, -1)}
            className="size-7 text-slate-400 hover:text-white"
            title="Move up"
          >
            <ArrowUp className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={index === items.length - 1}
            onClick={() => handleMoveItem(item.localKey, 1)}
            className="size-7 text-slate-400 hover:text-white"
            title="Move down"
          >
            <ArrowDown className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => handleQuickVerify(item.localKey)}
            className={cn(
              "h-7 px-2 text-[10px]",
              item.verification_status === "verified"
                ? "text-emerald-300 hover:text-amber-300"
                : "text-amber-300 hover:text-emerald-300",
            )}
            title={
              item.verification_status === "verified"
                ? "Mark unverified"
                : "Mark verified"
            }
          >
            <Check className="size-3 mr-1" />
            {item.verification_status === "verified" ? "Verified" : "Verify"}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => handleStartEditItem(item)}
            className="size-7 text-slate-300 hover:text-cyan-300"
            title="Edit credit"
          >
            <Edit3 className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => handleRemoveItem(item.localKey)}
            className="size-7 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30"
            title="Remove credit"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    );
  };

  if (!song) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[92vh] overflow-hidden flex flex-col bg-[#0B1020]/95 border-[#263451] text-slate-100 backdrop-blur-2xl p-0 shadow-2xl shadow-cyan-950/50">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-[#263451] bg-[#111A32]/70 shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="relative size-14 rounded-xl overflow-hidden border border-[#263451] bg-[#080B16] shrink-0">
              {song.cover_url ? (
                <SafeImage
                  src={song.cover_url}
                  alt={song.title}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="size-full flex items-center justify-center text-slate-500">
                  <Disc className="size-6" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
                <span className="truncate">{song.title}</span>
                {isDirty && (
                  <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px]">
                    Unsaved Changes
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-0.5">
                {song.artist}
                {song.album ? ` • ${song.album}` : ""}
                {song.movie_name && song.movie_name !== song.album
                  ? ` • ${song.movie_name}`
                  : ""}
                {song.release_date ? ` • ${song.release_date}` : ""}
              </DialogDescription>
              {(song.composer || song.lyricist || song.featured_artists) && (
                <div className="flex flex-wrap gap-2 mt-2 text-[10px] text-slate-400">
                  {song.composer && (
                    <span className="px-2 py-0.5 rounded bg-[#080B16]/80 border border-[#263451]">
                      songs.composer: <strong className="text-slate-200">{song.composer}</strong>
                    </span>
                  )}
                  {song.lyricist && (
                    <span className="px-2 py-0.5 rounded bg-[#080B16]/80 border border-[#263451]">
                      songs.lyricist: <strong className="text-slate-200">{song.lyricist}</strong>
                    </span>
                  )}
                  {song.featured_artists && (
                    <span className="px-2 py-0.5 rounded bg-[#080B16]/80 border border-[#263451]">
                      songs.featured_artists: <strong className="text-slate-200">{song.featured_artists}</strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Add / Edit Form */}
          <div className="rounded-2xl border border-[#263451] bg-[#111A32]/65 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                {form.editingKey ? "Edit Credit Entry" : "Add Official Credit"}
              </h3>
              {form.editingKey && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => resetForm()}
                  className="h-6 px-2 text-[11px] text-slate-400 hover:text-white"
                >
                  <X className="size-3 mr-1" />
                  Cancel Edit
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Role Category
                </Label>
                <Select
                  value={form.role_category}
                  onValueChange={(val) => {
                    const nextRole = val as CreditRoleCategory;
                    setForm((prev) => ({
                      ...prev,
                      role_category: nextRole,
                      official_role: prev.officialRoleTouched
                        ? prev.official_role
                        : getCreditRoleMeta(nextRole).label,
                    }));
                  }}
                >
                  <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                    {CREDIT_ROLE_CATEGORIES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Official Credit Role (Preserved Verbatim)
                </Label>
                <Input
                  value={form.official_role}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      official_role: e.target.value,
                      officialRoleTouched: true,
                    }))
                  }
                  placeholder="e.g. Playback Singer, Music Director, Co-Producer"
                  className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] text-slate-300">
                Contributor & Artist Profile Link
              </Label>
              <ArtistCreditLinker
                artists={artists}
                contributorName={form.contributor_name}
                selectedArtistId={form.artist_id}
                allowUnlinked={form.allowUnlinked}
                onArtistCreated={onArtistCreated}
                onChange={(next) =>
                  setForm((prev) => ({
                    ...prev,
                    contributor_name: next.contributorName,
                    artist_id: next.artistId,
                    allowUnlinked: next.allowUnlinked,
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Reliable Source
                </Label>
                <Select
                  value={form.source}
                  onValueChange={(val) =>
                    setForm((prev) => ({ ...prev, source: val }))
                  }
                >
                  <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                    {CREDIT_SOURCES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Verification Status
                </Label>
                <Select
                  value={form.verification_status}
                  onValueChange={(val) =>
                    setForm((prev) => ({
                      ...prev,
                      verification_status: val as CreditVerificationStatus,
                    }))
                  }
                >
                  <SelectTrigger className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0D1224] border-[#263451] text-xs text-slate-100">
                    <SelectItem value="verified">Verified / Confirmed</SelectItem>
                    <SelectItem value="pending_review">Pending Review</SelectItem>
                    <SelectItem value="unverified">Unverified</SelectItem>
                    <SelectItem value="disputed">Disputed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Source Reference URL (Optional)
                </Label>
                <Input
                  value={form.source_url}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, source_url: e.target.value }))
                  }
                  placeholder="https://..."
                  className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label className="text-[11px] text-slate-300">
                  Editorial Notes (Optional)
                </Label>
                <Input
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="e.g. Credited as Music Director in official T-Series liner notes"
                  className="h-9 bg-[#080B16]/90 border-[#263451] text-xs text-white"
                />
              </div>
              <Button
                type="button"
                onClick={handleApplyForm}
                className="h-9 bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold text-xs shrink-0"
              >
                {form.editingKey ? (
                  <>
                    <Check className="size-3.5 mr-1.5" />
                    Update Credit Row
                  </>
                ) : (
                  <>
                    <Plus className="size-3.5 mr-1.5" />
                    Add Credit
                  </>
                )}
              </Button>
            </div>
          </div>

          {duplicateErrors.length > 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="size-4 text-rose-400 shrink-0" />
              <span>{duplicateErrors[0]}</span>
            </div>
          )}

          {/* Section 1: Confirmed / Verified Credits */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="size-4" />
                Confirmed & Verified Credits ({confirmedCredits.length})
              </h4>
            </div>
            {confirmedCredits.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-500/25 bg-[#080B16]/40 p-4 text-xs text-slate-400">
                No verified credits confirmed yet for this track. Verify existing entries below or add confirmed credits from an official source.
              </div>
            ) : (
              <div className="space-y-2">
                {confirmedCredits.map((item) =>
                  renderCreditRow(
                    item,
                    items.findIndex((x) => x.localKey === item.localKey),
                  ),
                )}
              </div>
            )}
          </div>

          {/* Section 2: Unverified / Pending / Disputed Credits */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="size-4" />
                Unverified, Pending & Disputed Credits ({pendingOrDisputedCredits.length})
              </h4>
              {pendingOrDisputedCredits.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setItems((prev) =>
                      prev.map((i) => ({ ...i, verification_status: "verified" })),
                    );
                    setIsDirty(true);
                  }}
                  className="h-6 px-2.5 text-[10px] border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                >
                  <CheckCircle2 className="size-3 mr-1" />
                  Mark All Verified
                </Button>
              )}
            </div>
            {pendingOrDisputedCredits.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#263451] bg-[#080B16]/40 p-3 text-xs text-slate-500">
                No unverified or disputed entries.
              </div>
            ) : (
              <div className="space-y-2">
                {pendingOrDisputedCredits.map((item) =>
                  renderCreditRow(
                    item,
                    items.findIndex((x) => x.localKey === item.localKey),
                  ),
                )}
              </div>
            )}
          </div>

          {/* Section 3: Missing Credit Roles (Never Guessed) */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <AlertTriangle className="size-4 text-slate-400" />
              Missing Credit Roles ({missingRoles.length})
            </h4>
            <p className="text-[11px] text-slate-400">
              These credit categories have no recorded contributor. TuneX never guesses missing credits — click any role below to add verified information.
            </p>
            {missingRoles.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-300">
                All 8 credit role categories have recorded contributors.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {missingRoles.map((role) => {
                  const meta = getCreditRoleMeta(role);
                  const isCore = CORE_CREDIT_ROLES.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          editingKey: null,
                          role_category: role,
                          official_role: meta.label,
                          officialRoleTouched: false,
                        }));
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-colors",
                        isCore
                          ? "border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                          : "border-[#263451] bg-[#0D1224]/70 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200",
                      )}
                    >
                      <Plus className="size-3" />
                      <span>Add {meta.label}</span>
                      {isCore && (
                        <span className="text-[9px] uppercase tracking-wide text-rose-300/90 font-semibold">
                          Core
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-[#263451] bg-[#111A32]/70 shrink-0 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400 mr-auto">
            {items.length} total credits • {confirmedCredits.length} verified •{" "}
            {items.filter((i) => i.artist_id).length} linked to artists
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
            className="border-[#263451] bg-transparent text-slate-300 hover:bg-[#17213B]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isSaving || duplicateErrors.length > 0}
            onClick={handleSaveToSupabase}
            className="bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)]"
          >
            {isSaving ? (
              <Loader2 className="size-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="size-4 mr-1.5" />
            )}
            {isSaving ? "Saving to Supabase..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
