"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Link2,
  Link2Off,
  Loader2,
  Search,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SafeImage from "@/components/ui/SafeImage";
import { cn } from "@/lib/utils";
import {
  normalizeCreditContributorName,
  type SongCreditRecord,
} from "@/lib/credits/types";
import {
  createOrLinkArtistForCredit,
  type AdminArtistDirectoryItem,
} from "@/app/admin/actions/song-credits";
import { toast } from "sonner";

interface ArtistCreditLinkerProps {
  artists: AdminArtistDirectoryItem[];
  contributorName: string;
  selectedArtistId: string | null;
  allowUnlinked: boolean;
  onChange: (next: {
    contributorName: string;
    artistId: string | null;
    allowUnlinked: boolean;
    createdArtist?: AdminArtistDirectoryItem;
  }) => void;
  onArtistCreated?: (artist: AdminArtistDirectoryItem) => void;
  placeholder?: string;
}

export function ArtistCreditLinker({
  artists,
  contributorName,
  selectedArtistId,
  allowUnlinked,
  onChange,
  onArtistCreated,
  placeholder = "Search existing artists or type contributor name...",
}: ArtistCreditLinkerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const selectedArtist = useMemo(
    () => artists.find((a) => a.id === selectedArtistId) || null,
    [artists, selectedArtistId],
  );

  const normalizedInput = useMemo(
    () => normalizeCreditContributorName(contributorName),
    [contributorName],
  );

  const exactMatch = useMemo(() => {
    if (!normalizedInput) return null;
    return (
      artists.find(
        (a) =>
          a.normalized_name === normalizedInput ||
          normalizeCreditContributorName(a.name) === normalizedInput ||
          (a.display_name &&
            normalizeCreditContributorName(a.display_name) === normalizedInput) ||
          a.aliases.some(
            (al) => normalizeCreditContributorName(al) === normalizedInput,
          ),
      ) || null
    );
  }, [artists, normalizedInput]);

  const matchingArtists = useMemo(() => {
    const q = normalizedInput;
    if (!q) return artists.slice(0, 12);
    return artists
      .filter((a) => {
        if (a.normalized_name.includes(q)) return true;
        if (a.name.toLowerCase().includes(q)) return true;
        if (a.display_name && a.display_name.toLowerCase().includes(q))
          return true;
        return a.aliases.some((al) => al.toLowerCase().includes(q));
      })
      .slice(0, 20);
  }, [artists, normalizedInput]);

  const handleSelectArtist = (artist: AdminArtistDirectoryItem) => {
    onChange({
      contributorName: artist.name,
      artistId: artist.id,
      allowUnlinked: false,
    });
    setIsOpen(false);
  };

  const handleUnlink = () => {
    onChange({
      contributorName: contributorName || selectedArtist?.name || "",
      artistId: null,
      allowUnlinked: true,
    });
  };

  const handleCreateAndLink = async () => {
    const clean = contributorName.replace(/\s+/g, " ").trim();
    if (!clean) {
      toast.error("Enter a contributor name first");
      return;
    }
    setIsCreating(true);
    try {
      const res = await createOrLinkArtistForCredit(clean);
      if (!res.success || !res.artist) {
        toast.error(res.error || "Failed to link or create artist");
        return;
      }
      if (res.createdNew) {
        onArtistCreated?.(res.artist);
        toast.success(`Created & linked artist profile "${res.artist.name}"`);
      } else {
        toast.success(`Matched existing artist "${res.artist.name}"`);
      }
      onChange({
        contributorName: res.artist.name,
        artistId: res.artist.id,
        allowUnlinked: false,
        createdArtist: res.createdNew ? res.artist : undefined,
      });
      setIsOpen(false);
    } catch {
      toast.error("Failed to create artist profile");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-2 relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-cyan-400/70" />
        <Input
          value={contributorName}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            const nextVal = e.target.value;
            onChange({
              contributorName: nextVal,
              // Clear linked artist if admin diverges from linked artist name unless they re-pick
              artistId:
                selectedArtist &&
                normalizeCreditContributorName(nextVal) ===
                  normalizeCreditContributorName(selectedArtist.name)
                  ? selectedArtistId
                  : null,
              allowUnlinked: false,
            });
            setIsOpen(true);
          }}
          placeholder={placeholder}
          className="pl-9 pr-20 h-9 bg-[#080B16]/90 border-[#263451] text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60"
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {contributorName && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  contributorName: "",
                  artistId: null,
                  allowUnlinked: false,
                })
              }
              className="p-1 text-slate-400 hover:text-slate-200 rounded"
              title="Clear contributor"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-[#263451] bg-[#17213B] text-cyan-300 hover:bg-[#1e2b4d]"
          >
            {isOpen ? "Hide" : "Browse"}
          </button>
        </div>
      </div>

      {/* Current Link State Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {selectedArtist ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
            <Link2 className="size-3 shrink-0" />
            <span className="font-medium">
              Linked to Artist: {selectedArtist.name}
            </span>
            {selectedArtist.is_verified && (
              <CheckCircle2 className="size-3 text-emerald-400" />
            )}
            <button
              type="button"
              onClick={handleUnlink}
              className="ml-1 text-[10px] underline text-slate-300 hover:text-white"
            >
              Unlink
            </button>
          </div>
        ) : exactMatch && !allowUnlinked ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-cyan-200">
            <Sparkles className="size-3 text-cyan-400 shrink-0" />
            <span>
              Existing artist found: <strong>{exactMatch.name}</strong>
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => handleSelectArtist(exactMatch)}
              className="h-5 px-2 text-[10px] bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200"
            >
              Link Now
            </Button>
          </div>
        ) : contributorName.trim() ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-300">
              <Link2Off className="size-3" />
              {allowUnlinked ? "Marked Unlinked Contributor" : "Not linked to an artist profile"}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isCreating}
              onClick={handleCreateAndLink}
              className="h-6 px-2 text-[10px] border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
            >
              {isCreating ? (
                <Loader2 className="size-3 mr-1 animate-spin" />
              ) : (
                <UserPlus className="size-3 mr-1" />
              )}
              Create & Link Artist
            </Button>
            {!allowUnlinked && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    contributorName,
                    artistId: null,
                    allowUnlinked: true,
                  })
                }
                className="text-[10px] text-slate-400 hover:text-slate-200 underline"
              >
                Keep unlinked
              </button>
            )}
          </div>
        ) : (
          <span className="text-slate-500">
            Select from {artists.length.toLocaleString()} artists to link contributor
          </span>
        )}
      </div>

      {/* Dropdown Search Results */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-[#263451] bg-[#0D1224] shadow-2xl shadow-black/80 divide-y divide-[#1E2A47]">
          {matchingArtists.length === 0 ? (
            <div className="p-3 text-center space-y-2">
              <p className="text-xs text-slate-400">
                No existing artist matched &ldquo;{contributorName}&rdquo;
              </p>
              {contributorName.trim() && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isCreating}
                  onClick={handleCreateAndLink}
                  className="h-7 text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold"
                >
                  {isCreating ? (
                    <Loader2 className="size-3.5 mr-1 animate-spin" />
                  ) : (
                    <UserPlus className="size-3.5 mr-1" />
                  )}
                  Create Artist &ldquo;{contributorName.trim()}&rdquo;
                </Button>
              )}
            </div>
          ) : (
            matchingArtists.map((artist) => {
              const isSelected = artist.id === selectedArtistId;
              return (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => handleSelectArtist(artist)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors",
                    isSelected
                      ? "bg-cyan-500/15 text-white"
                      : "hover:bg-[#17213B]/80 text-slate-200",
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative size-7 rounded-full overflow-hidden border border-[#263451] bg-[#17213B] shrink-0">
                      {artist.photo_url ? (
                        <SafeImage
                          src={artist.photo_url}
                          alt={artist.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="size-full flex items-center justify-center text-[10px] font-bold text-cyan-300">
                          {artist.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">
                        {artist.name}
                      </p>
                      {artist.aliases.length > 0 && (
                        <p className="text-[10px] text-slate-400 truncate">
                          aka {artist.aliases.slice(0, 2).join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {artist.is_verified && (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/30 text-emerald-300 text-[9px] px-1.5 py-0"
                      >
                        Verified
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className="border-cyan-500/30 text-cyan-300 text-[9px] px-1.5 py-0"
                    >
                      {isSelected ? "Linked" : "Link"}
                    </Badge>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export function CreditVerificationBadge({
  status,
}: {
  status: SongCreditRecord["verification_status"];
}) {
  if (status === "verified") {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/35 bg-emerald-500/15 text-emerald-300 text-[10px] px-1.5 py-0"
      >
        Verified
      </Badge>
    );
  }
  if (status === "pending_review") {
    return (
      <Badge
        variant="outline"
        className="border-cyan-500/35 bg-cyan-500/15 text-cyan-300 text-[10px] px-1.5 py-0"
      >
        Pending Review
      </Badge>
    );
  }
  if (status === "disputed") {
    return (
      <Badge
        variant="outline"
        className="border-rose-500/35 bg-rose-500/15 text-rose-300 text-[10px] px-1.5 py-0"
      >
        Disputed
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-amber-500/35 bg-amber-500/15 text-amber-300 text-[10px] px-1.5 py-0"
    >
      Unverified
    </Badge>
  );
}
