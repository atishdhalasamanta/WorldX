"use client";

import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { UserCheck, UserPlus, Users, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { toggleArtistFollow } from "@/app/actions/artist-follow";

interface ArtistItem {
  id: string;
  name: string;
  slug: string;
  photoUrl?: string;
  isFollowed: boolean;
}

interface FollowedArtistsFilterProps {
  artists: ArtistItem[];
  selectedArtistId?: string;
  onSelectArtist: (artistId?: string) => void;
  onArtistsChanged: () => void;
}

export function FollowedArtistsFilter({
  artists,
  selectedArtistId,
  onSelectArtist,
  onArtistsChanged,
}: FollowedArtistsFilterProps) {
  const { user } = useUser();

  const handleToggleFollow = async (e: React.MouseEvent, artist: ArtistItem) => {
    e.stopPropagation();
    if (!user?.id) {
      toast.error("Please sign in to follow artists");
      return;
    }

    try {
      const res = await toggleArtistFollow(artist.id, user.id);
      if (res.success) {
        toast.success(
          res.isFollowing
            ? `Now following ${artist.name}`
            : `Unfollowed ${artist.name}`
        );
        onArtistsChanged();
      }
    } catch {
      toast.error("Failed to update artist follow status");
    }
  };

  if (artists.length === 0) {
    return null;
  }

  const followedCount = artists.filter((a) => a.isFollowed).length;

  return (
    <div className="rounded-2xl border border-white/5 bg-black/30 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-purple-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-tx-metadata">
            Artist Radar Circle
          </span>
          <span className="text-[10px] text-tx-muted">
            ({followedCount} followed)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {selectedArtistId && (
            <button
              type="button"
              onClick={() => onSelectArtist(undefined)}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
            >
              Clear filter
            </button>
          )}
          <Link
            href="/artists"
            className="flex items-center gap-1 text-xs text-tx-muted hover:text-tx-hover transition"
          >
            <span>All Artists</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      {/* Horizontal artist cards list */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-hidden">
        {/* All Artists Option */}
        <button
          type="button"
          onClick={() => onSelectArtist(undefined)}
          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition shrink-0 ${
            !selectedArtistId
              ? "border-cyan-400/50 bg-cyan-500/20 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)]"
              : "border-white/10 bg-white/[0.02] text-tx-muted hover:border-white/20 hover:text-tx-hover"
          }`}
        >
          <div className="grid size-7 place-items-center rounded-full bg-white/10 text-tx-primary text-xs font-bold">
            All
          </div>
          <span className="text-xs font-bold">All Artists</span>
        </button>

        {artists.map((artist) => {
          const isSelected = selectedArtistId === artist.id;

          return (
            <div
              key={artist.id}
              onClick={() => onSelectArtist(isSelected ? undefined : artist.id)}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 cursor-pointer transition shrink-0 ${
                isSelected
                  ? "border-fuchsia-400/60 bg-fuchsia-500/20 text-tx-metadata shadow-[0_0_15px_rgba(217,70,239,0.2)]"
                  : artist.isFollowed
                  ? "border-purple-500/30 bg-purple-950/20 text-tx-primary hover:border-purple-400/50"
                  : "border-white/10 bg-white/[0.02] text-tx-muted hover:border-white/20 hover:text-tx-hover"
              }`}
            >
              <div className="relative size-7 rounded-full overflow-hidden border border-white/10 bg-black/40">
                <SafeImage
                  src={artist.photoUrl || "/images/default-avatar.png"}
                  alt={artist.name}
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="28px"
                />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold truncate max-w-[110px]">
                  {artist.name}
                </p>
                <p className="text-[10px] text-tx-muted">
                  {artist.isFollowed ? "Followed" : "Artist"}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => handleToggleFollow(e, artist)}
                title={artist.isFollowed ? "Unfollow artist" : "Follow artist"}
                className={`ml-1 grid size-6 place-items-center rounded-lg border transition ${
                  artist.isFollowed
                    ? "border-purple-400/40 bg-purple-500/20 text-purple-300 hover:bg-red-500/20 hover:border-red-400/40 hover:text-red-300"
                    : "border-white/15 bg-white/5 text-tx-muted hover:bg-white/15 hover:text-tx-hover"
                }`}
              >
                {artist.isFollowed ? (
                  <UserCheck className="size-3" />
                ) : (
                  <UserPlus className="size-3" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
