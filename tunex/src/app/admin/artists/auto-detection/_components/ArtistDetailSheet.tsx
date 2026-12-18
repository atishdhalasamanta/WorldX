"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music2,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Wand2,
  XCircle,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import SafeImage from "@/components/ui/SafeImage";
import {
  DETECTABLE_FIELD_LABELS,
  type DetectableFieldName,
} from "@/lib/artists/enrichment-validators";
import { ConfidenceBadge, StatusBadge } from "./status-badge";
import type { AutoDetectionArtistRow, DetectionResultRow } from "./types";

interface ArtistDetailPayload {
  artist: Record<string, unknown>;
  songLinks: Array<{
    song_id: string;
    role: string;
    roles: string[];
    songs: {
      id: string;
      title: string;
      artist: string;
      album: string | null;
      release_date: string | null;
      published: boolean;
      image_url: string | null;
    } | null;
  }>;
  credits: Array<{
    id: string;
    song_id: string;
    contributor_name: string;
    role_category: string;
    official_role: string;
    source: string;
    verification_status: string;
    songs: { title: string } | null;
  }>;
  detectionResults: DetectionResultRow[];
  detectionLogs: Array<{
    id: string;
    raw_name: string;
    role: string;
    action: string;
    source: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
  enrichmentAuditLogs: Array<{
    id: string;
    platform: string;
    previous_value: string | null;
    new_value: string | null;
    verification_status: string;
    source: string;
    checked_at: string;
  }>;
}

export function ArtistDetailSheet({
  artist,
  open,
  initialTab = "overview",
  onOpenChange,
  onDetectArtist,
  onReviewDecision,
  onRejectArtist,
  onSaveProfile,
  onReviewResult,
  isDetecting,
}: {
  artist: AutoDetectionArtistRow | null;
  open: boolean;
  initialTab?: string;
  onOpenChange: (open: boolean) => void;
  onDetectArtist: (artist: AutoDetectionArtistRow) => Promise<void>;
  onReviewDecision: (
    artist: AutoDetectionArtistRow,
    decision: "approve_verify" | "approve_unverified" | "dismiss_duplicate",
  ) => Promise<void>;
  onRejectArtist: (artist: AutoDetectionArtistRow) => void;
  onSaveProfile: (
    artistId: string,
    payload: {
      name: string;
      display_name?: string | null;
      bio?: string | null;
      country?: string | null;
      genres?: string[];
      aliases?: string[];
      photo_url?: string | null;
      banner_url?: string | null;
      cover_image_url?: string | null;
      instagram_url?: string | null;
      facebook_url?: string | null;
      twitter_url?: string | null;
      youtube_url?: string | null;
      threads_url?: string | null;
      website_url?: string | null;
      review_notes?: string | null;
    },
  ) => Promise<boolean>;
  onReviewResult: (
    action: "approve" | "reject" | "approve_artist_all",
    payload: { resultIds?: string[]; artistId?: string; reason?: string },
  ) => Promise<void>;
  isDetecting: boolean;
}) {
  const [detail, setDetail] = useState<ArtistDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(initialTab || "overview");
  const [trackedKey, setTrackedKey] = useState("");

  const [form, setForm] = useState({
    name: artist?.name || "",
    display_name: artist?.display_name || "",
    country: artist?.country || "",
    genres: artist?.genres.join(", ") || "",
    aliases: artist?.aliases.join(", ") || "",
    bio: artist?.bio || "",
    photo_url: artist?.photo_url || "",
    banner_url: artist?.banner_url || "",
    cover_image_url: artist?.cover_image_url || "",
    instagram_url: artist?.instagram_url || "",
    facebook_url: artist?.facebook_url || "",
    twitter_url: artist?.twitter_url || "",
    youtube_url: artist?.youtube_url || "",
    threads_url: artist?.threads_url || "",
    website_url: artist?.website_url || "",
    review_notes: artist?.review_notes || "",
  });

  const currentKey = artist && open ? `${artist.id}::${initialTab}` : "";
  if (currentKey && currentKey !== trackedKey) {
    setTrackedKey(currentKey);
    setActiveTab(initialTab || "overview");
    if (artist) {
      setForm({
        name: artist.name || "",
        display_name: artist.display_name || "",
        country: artist.country || "",
        genres: artist.genres.join(", "),
        aliases: artist.aliases.join(", "),
        bio: artist.bio || "",
        photo_url: artist.photo_url || "",
        banner_url: artist.banner_url || "",
        cover_image_url: artist.cover_image_url || "",
        instagram_url: artist.instagram_url || "",
        facebook_url: artist.facebook_url || "",
        twitter_url: artist.twitter_url || "",
        youtube_url: artist.youtube_url || "",
        threads_url: artist.threads_url || "",
        website_url: artist.website_url || "",
        review_notes: artist.review_notes || "",
      });
    }
  }

  useEffect(() => {
    if (!artist || !open) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingDetail(true);
      fetch(`/api/admin/artists/auto-detection/artists/${artist.id}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((json) => {
          if (active && json.success && json.detail) {
            setDetail(json.detail);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingDetail(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [artist, open]);

  if (!artist) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const ok = await onSaveProfile(artist.id, {
        name: form.name,
        display_name: form.display_name || null,
        country: form.country || null,
        genres: form.genres.split(",").map((g) => g.trim()).filter(Boolean),
        aliases: form.aliases.split(",").map((a) => a.trim()).filter(Boolean),
        bio: form.bio || null,
        photo_url: form.photo_url || null,
        banner_url: form.banner_url || null,
        cover_image_url: form.cover_image_url || null,
        instagram_url: form.instagram_url || null,
        facebook_url: form.facebook_url || null,
        twitter_url: form.twitter_url || null,
        youtube_url: form.youtube_url || null,
        threads_url: form.threads_url || null,
        website_url: form.website_url || null,
        review_notes: form.review_notes || null,
      });
      if (ok) {
        const res = await fetch(`/api/admin/artists/auto-detection/artists/${artist.id}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (json.success && json.detail) setDetail(json.detail);
      }
    } finally {
      setSaving(false);
    }
  };

  const socialMeta =
    (detail?.artist?.metadata as Record<string, unknown> | undefined)?.social_verification as
      | Record<string, { url?: string; status?: string; source?: string; checked_at?: string }>
      | undefined;

  const reviewableResults = artist.staged_results.filter((r) =>
    ["pending", "found", "needs_review"].includes(r.status),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-3xl bg-[#080B16] border-l border-[#263451] text-[#F8FAFC] p-0 flex flex-col"
      >
        <SheetHeader className="border-b border-[#263451] bg-[#0D1224]/90 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-cyan-500/30 bg-[#111A32]">
                {artist.photo_url ? (
                  <SafeImage
                    src={artist.photo_url}
                    alt={artist.name}
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-sm font-bold text-cyan-300">
                    {artist.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <SheetTitle className="font-display text-lg font-bold text-[#F8FAFC] truncate">
                    {artist.name}
                  </SheetTitle>
                  <StatusBadge status={artist.verification_status} />
                  <StatusBadge status={artist.workflow_status} />
                </div>
                <SheetDescription className="text-xs text-[#8291AA] mt-0.5">
                  /{artist.slug || "—"} • {artist.songs_count} linked song(s) •{" "}
                  {artist.missing_fields.length} missing field(s)
                </SheetDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                size="sm"
                variant="outline"
                disabled={isDetecting || artist.missing_fields.length === 0}
                onClick={() => void onDetectArtist(artist)}
                className="h-8 border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
              >
                {isDetecting ? (
                  <Loader2 className="size-3.5 animate-spin mr-1" />
                ) : (
                  <Wand2 className="size-3.5 mr-1" />
                )}
                Detect
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSave()}
                disabled={saving}
                className="h-8 bg-[#6366F1] hover:bg-indigo-500 text-white text-xs"
              >
                {saving ? (
                  <Loader2 className="size-3.5 animate-spin mr-1" />
                ) : (
                  <Save className="size-3.5 mr-1" />
                )}
                Save
              </Button>
            </div>
          </div>
        </SheetHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col min-h-0"
        >
          <div className="border-b border-[#263451] bg-[#0D1224]/60 px-4 py-2 overflow-x-auto">
            <TabsList className="bg-[#111A32] border border-[#263451] h-auto flex-wrap justify-start gap-1 p-1">
              <TabsTrigger value="overview" className="text-[11px] h-7 px-2.5">
                Overview
              </TabsTrigger>
              <TabsTrigger value="bio" className="text-[11px] h-7 px-2.5">
                Biography
              </TabsTrigger>
              <TabsTrigger value="images" className="text-[11px] h-7 px-2.5">
                Images
              </TabsTrigger>
              <TabsTrigger value="socials" className="text-[11px] h-7 px-2.5">
                Social Links
              </TabsTrigger>
              <TabsTrigger value="songs" className="text-[11px] h-7 px-2.5">
                Songs &amp; Credits
              </TabsTrigger>
              <TabsTrigger value="verification" className="text-[11px] h-7 px-2.5">
                Verification
              </TabsTrigger>
              <TabsTrigger value="history" className="text-[11px] h-7 px-2.5">
                Detection History ({artist.staged_results.length})
              </TabsTrigger>
              <TabsTrigger value="logs" className="text-[11px] h-7 px-2.5">
                Activity Logs
              </TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="flex-1 p-5">
            {/* 1. Overview */}
            <TabsContent value="overview" className="mt-0 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-3">
                  <p className="text-[10px] text-[#8291AA]">Confidence</p>
                  <div className="mt-1">
                    <ConfidenceBadge confidence={artist.confidence_score} />
                  </div>
                </div>
                <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-3">
                  <p className="text-[10px] text-[#8291AA]">Detection Source</p>
                  <p className="mt-1 text-xs font-medium text-cyan-300">
                    {artist.auto_detected_source || (artist.auto_created ? "auto_detect" : "catalogue")}
                  </p>
                </div>
                <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-3">
                  <p className="text-[10px] text-[#8291AA]">Last Checked</p>
                  <p className="mt-1 text-xs text-[#F8FAFC]">
                    {artist.last_checked_at
                      ? new Date(artist.last_checked_at).toLocaleString()
                      : "Never"}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-cyan-300">Artist Name *</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-1 bg-[#111A32] border-[#263451]"
                  />
                </div>
                <div>
                  <Label className="text-xs text-cyan-300">Display Name</Label>
                  <Input
                    value={form.display_name}
                    onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
                    className="mt-1 bg-[#111A32] border-[#263451]"
                  />
                </div>
                <div>
                  <Label className="text-xs text-cyan-300">Country</Label>
                  <Input
                    value={form.country}
                    onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                    className="mt-1 bg-[#111A32] border-[#263451]"
                  />
                </div>
                <div>
                  <Label className="text-xs text-cyan-300">Genres (comma-separated)</Label>
                  <Input
                    value={form.genres}
                    onChange={(e) => setForm((p) => ({ ...p, genres: e.target.value }))}
                    className="mt-1 bg-[#111A32] border-[#263451]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs text-cyan-300">Aliases (comma-separated)</Label>
                  <Input
                    value={form.aliases}
                    onChange={(e) => setForm((p) => ({ ...p, aliases: e.target.value }))}
                    className="mt-1 bg-[#111A32] border-[#263451]"
                  />
                </div>
              </div>

              {artist.missing_fields.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <p className="text-xs font-semibold text-amber-300 mb-2">
                    Missing Fields ({artist.missing_fields.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {artist.missing_fields.map((f) => (
                      <Badge
                        key={f}
                        variant="outline"
                        className="border-amber-500/35 bg-[#0D1224] text-amber-200 text-[10px]"
                      >
                        {DETECTABLE_FIELD_LABELS[f]}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {reviewableResults.length > 0 && (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-300">
                      {reviewableResults.length} Staged Detection Candidate(s) Ready
                    </p>
                    <p className="text-[11px] text-[#B8C4D9]">
                      Inspect in Detection History or approve all high-confidence discoveries.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() =>
                      void onReviewResult("approve_artist_all", { artistId: artist.id })
                    }
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                  >
                    <CheckCircle2 className="size-3.5 mr-1" />
                    Approve All
                  </Button>
                </div>
              )}
            </TabsContent>

            {/* 2. Biography */}
            <TabsContent value="bio" className="mt-0 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-cyan-300">Biography</Label>
                  <Badge variant="outline" className="border-[#263451] text-[10px] text-[#B8C4D9]">
                    {form.bio.trim() ? `${form.bio.trim().length} chars` : "Empty"}
                  </Badge>
                </div>
                <Textarea
                  rows={8}
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Verified biography from Wikipedia / editorial sources..."
                  className="mt-1.5 bg-[#111A32] border-[#263451]"
                />
              </div>
              <div>
                <Label className="text-xs text-cyan-300">Admin Review Notes</Label>
                <Textarea
                  rows={3}
                  value={form.review_notes}
                  onChange={(e) => setForm((p) => ({ ...p, review_notes: e.target.value }))}
                  className="mt-1.5 bg-[#111A32] border-[#263451]"
                />
              </div>
            </TabsContent>

            {/* 3. Images */}
            <TabsContent value="images" className="mt-0 space-y-4">
              {artist.image_integrity_details.length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <ShieldAlert className="size-4" /> Image Integrity Alerts
                  </div>
                  {artist.image_integrity_details.map((d, i) => (
                    <p key={i}>• {d}</p>
                  ))}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                {(
                  [
                    { key: "photo_url", label: "Profile Image", aspect: "aspect-square" },
                    { key: "banner_url", label: "Banner Image", aspect: "aspect-video" },
                    { key: "cover_image_url", label: "Cover Image", aspect: "aspect-[3/4]" },
                  ] as const
                ).map((item) => {
                  const val = form[item.key];
                  return (
                    <div
                      key={item.key}
                      className="rounded-xl border border-[#263451] bg-[#111A32]/80 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#F8FAFC]">{item.label}</span>
                        {val ? (
                          <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 text-[10px]">
                            Set
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 text-[10px]">
                            Missing
                          </Badge>
                        )}
                      </div>
                      <div
                        className={`relative ${item.aspect} w-full overflow-hidden rounded-lg border border-[#263451] bg-[#0D1224]`}
                      >
                        {val ? (
                          <SafeImage
                            src={val}
                            alt={item.label}
                            fill
                            className="object-cover"
                            sizes="220px"
                          />
                        ) : (
                          <div className="grid size-full place-items-center text-[#8291AA]">
                            <ImageIcon className="size-6 opacity-50" />
                          </div>
                        )}
                      </div>
                      <Input
                        value={val}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, [item.key]: e.target.value }))
                        }
                        placeholder="https://..."
                        className="h-8 text-[11px] bg-[#0D1224] border-[#263451]"
                      />
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* 4. Social Links */}
            <TabsContent value="socials" className="mt-0 space-y-3">
              {(
                [
                  { col: "website_url", metaKey: "website", label: "Official Website" },
                  { col: "instagram_url", metaKey: "instagram", label: "Instagram" },
                  { col: "facebook_url", metaKey: "facebook", label: "Facebook" },
                  { col: "youtube_url", metaKey: "youtube", label: "YouTube" },
                  { col: "twitter_url", metaKey: "twitter", label: "X / Twitter" },
                  { col: "threads_url", metaKey: "threads", label: "Threads" },
                ] as const
              ).map((p) => {
                const val = form[p.col];
                const verif = socialMeta?.[p.metaKey];
                const isVer = verif?.status === "verified" && Boolean(val);
                return (
                  <div
                    key={p.col}
                    className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold text-[#F8FAFC]">{p.label}</Label>
                      <div className="flex items-center gap-2">
                        {val ? (
                          <Badge
                            variant="outline"
                            className={
                              isVer
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-[10px]"
                                : "border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px]"
                            }
                          >
                            {isVer ? `Verified (${verif?.source})` : "Unverified Provenance"}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-[#263451] text-[#8291AA] text-[10px]"
                          >
                            Blank
                          </Badge>
                        )}
                        {val && (
                          <a
                            href={val}
                            target="_blank"
                            rel="noreferrer"
                            className="text-cyan-300 hover:text-cyan-200"
                          >
                            <ExternalLink className="size-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                    <Input
                      value={val}
                      onChange={(e) => setForm((prev) => ({ ...prev, [p.col]: e.target.value }))}
                      placeholder={`Official ${p.label} URL (leave blank if unverified)`}
                      className="h-8 text-xs bg-[#0D1224] border-[#263451]"
                    />
                  </div>
                );
              })}
            </TabsContent>

            {/* 5. Songs & Credits */}
            <TabsContent value="songs" className="mt-0 space-y-4">
              {loadingDetail ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full bg-[#17213B]" />
                  <Skeleton className="h-12 w-full bg-[#17213B]" />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <Music2 className="size-3.5" /> Linked Songs ({detail?.songLinks.length ?? 0})
                    </h4>
                    {(detail?.songLinks.length ?? 0) === 0 ? (
                      <p className="text-xs text-[#8291AA]">No linked rows in song_artists.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {detail!.songLinks.map((sl) => (
                          <div
                            key={sl.song_id}
                            className="flex items-center justify-between rounded-lg border border-[#263451] bg-[#111A32]/70 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#F8FAFC] truncate">
                                {sl.songs?.title || sl.song_id}
                              </p>
                              <p className="text-[11px] text-[#8291AA] truncate">
                                {sl.songs?.artist}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {(sl.roles?.length ? sl.roles : [sl.role]).map((r) => (
                                <Badge
                                  key={r}
                                  variant="outline"
                                  className="border-indigo-500/35 bg-indigo-500/10 text-indigo-200 text-[10px]"
                                >
                                  {r}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Separator className="bg-[#263451]" />

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <Layers className="size-3.5" /> Song Credits ({detail?.credits.length ?? 0})
                    </h4>
                    {(detail?.credits.length ?? 0) === 0 ? (
                      <p className="text-xs text-[#8291AA]">No rows in song_credits.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {detail!.credits.map((cr) => (
                          <div
                            key={cr.id}
                            className="flex items-center justify-between rounded-lg border border-[#263451] bg-[#111A32]/70 px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-medium text-[#F8FAFC]">
                                {cr.songs?.title || cr.song_id}
                              </p>
                              <p className="text-[11px] text-[#8291AA]">
                                {cr.official_role} ({cr.role_category}) • {cr.source}
                              </p>
                            </div>
                            <StatusBadge status={cr.verification_status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </TabsContent>

            {/* 6. Verification */}
            <TabsContent value="verification" className="mt-0 space-y-4">
              <div className="rounded-xl border border-[#263451] bg-[#111A32]/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F8FAFC]">
                    Current Artist Verification Status
                  </span>
                  <StatusBadge status={artist.verification_status} />
                </div>
                {artist.rejection_reason && (
                  <p className="text-xs text-rose-300">
                    Rejection reason: {artist.rejection_reason}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() => void onReviewDecision(artist, "approve_verify")}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs"
                  >
                    <ShieldCheck className="size-3.5 mr-1.5" />
                    Approve &amp; Verify Artist
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void onReviewDecision(artist, "approve_unverified")}
                    className="border-indigo-500/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20 text-xs"
                  >
                    <User className="size-3.5 mr-1.5" />
                    Approve as Unverified
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRejectArtist(artist)}
                    className="border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs"
                  >
                    <XCircle className="size-3.5 mr-1.5" />
                    Reject Artist
                  </Button>
                  {artist.duplicate_warning && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void onReviewDecision(artist, "dismiss_duplicate")}
                      className="border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs"
                    >
                      <Check className="size-3.5 mr-1.5" />
                      Confirm Distinct Artist
                    </Button>
                  )}
                </div>
              </div>

              {artist.slug && (
                <Button variant="outline" size="sm" asChild className="border-[#263451] bg-[#111A32]">
                  <Link href={`/artists/${artist.slug}`} target="_blank">
                    <ExternalLink className="size-3.5 mr-1.5 text-cyan-300" />
                    Open Public Artist Page
                  </Link>
                </Button>
              )}
            </TabsContent>

            {/* 7. Detection History */}
            <TabsContent value="history" className="mt-0 space-y-2.5">
              {artist.staged_results.length === 0 ? (
                <p className="text-xs text-[#8291AA] py-6 text-center">
                  No detection results staged or processed for this artist yet.
                </p>
              ) : (
                artist.staged_results.map((r) => {
                  const canReview = ["pending", "found", "needs_review"].includes(r.status);
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#263451] bg-[#111A32]/75 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-indigo-500/35 bg-indigo-500/10 text-indigo-200 text-[10px]"
                          >
                            {DETECTABLE_FIELD_LABELS[r.field_name as DetectableFieldName] ||
                              r.field_name}
                          </Badge>
                          <StatusBadge status={r.status} />
                          <ConfidenceBadge confidence={r.confidence} />
                        </div>
                        <span className="font-mono text-[10px] text-[#8291AA]">
                          {new Date(r.detected_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#F8FAFC] break-all">
                        {r.error_message || r.detected_value || "—"}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#8291AA]">
                          Source: <span className="text-cyan-300">{r.source || "—"}</span>
                          {r.match_reason ? ` • ${r.match_reason}` : ""}
                        </span>
                        {canReview && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void onReviewResult("approve", { resultIds: [r.id] })
                              }
                              className="h-7 border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-[11px]"
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void onReviewResult("reject", {
                                  resultIds: [r.id],
                                  reason: "Rejected in detail sheet",
                                })
                              }
                              className="h-7 border-rose-500/40 bg-rose-500/10 text-rose-300 text-[11px]"
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </TabsContent>

            {/* 8. Activity Logs */}
            <TabsContent value="logs" className="mt-0 space-y-3">
              {loadingDetail ? (
                <Skeleton className="h-24 w-full bg-[#17213B]" />
              ) : (
                <>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <History className="size-3.5" /> Detection Audit Trail (
                    {detail?.detectionLogs.length ?? 0})
                  </h4>
                  <div className="space-y-1.5">
                    {(detail?.detectionLogs || []).map((log) => (
                      <div
                        key={log.id}
                        className="rounded-lg border border-[#263451] bg-[#111A32]/70 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-cyan-300">{log.action}</span>
                          <span className="font-mono text-[10px] text-[#8291AA]">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#B8C4D9] mt-0.5 truncate">
                          Source: {log.source} • {JSON.stringify(log.details)}
                        </p>
                      </div>
                    ))}
                    {(detail?.detectionLogs.length ?? 0) === 0 && (
                      <p className="text-xs text-[#8291AA]">No detection logs recorded yet.</p>
                    )}
                  </div>

                  <Separator className="bg-[#263451]" />

                  <h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="size-3.5" /> Field Enrichment Audit (
                    {detail?.enrichmentAuditLogs.length ?? 0})
                  </h4>
                  <div className="space-y-1.5">
                    {(detail?.enrichmentAuditLogs || []).map((al) => (
                      <div
                        key={al.id}
                        className="rounded-lg border border-[#263451] bg-[#111A32]/70 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#F8FAFC]">
                            {al.platform} ({al.verification_status})
                          </span>
                          <span className="font-mono text-[10px] text-[#8291AA]">
                            {new Date(al.checked_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#B8C4D9] truncate mt-0.5">
                          {al.source}: {al.new_value || "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
