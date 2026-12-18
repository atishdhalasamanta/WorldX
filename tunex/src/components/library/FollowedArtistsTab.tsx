"use client";

import { useState, useCallback } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { motion } from "framer-motion";
import { Users, UserMinus, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@clerk/nextjs";
import { toggleArtistFollow, type FollowedArtist } from "@/app/actions/artist-follow";

interface FollowedArtistsTabProps {
  artists: FollowedArtist[];
}

export function FollowedArtistsTab({ artists: initialArtists }: FollowedArtistsTabProps) {
  const { user } = useUser();
  const [artists, setArtists] = useState<FollowedArtist[]>(initialArtists);

  const handleUnfollow = useCallback(
    async (artist: FollowedArtist) => {
      if (!user?.id) return;
      try {
        const res = await toggleArtistFollow(artist.id, user.id);
        if (res.success && !res.isFollowing) {
          setArtists((prev) => prev.filter((a) => a.id !== artist.id));
          toast.success(`Unfollowed ${artist.name}`);
        }
      } catch {
        toast.error("Failed to unfollow artist");
      }
    },
    [user]
  );

  if (artists.length === 0) {
    return (
      <div className="text-center py-20 rounded-3xl border border-cyan-500/10 bg-[#060a1a]/30 p-8">
        <Users className="size-16 text-cyan-400/40 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-cyan-100">No followed artists yet</h3>
        <p className="text-cyan-200/50 text-sm mt-1 max-w-sm mx-auto">
          Follow your favorite singers and composers to get their latest releases and recommendations.
        </p>
        <Link
          href="/artists"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-cyan-500 text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-cyan-400 transition-colors"
        >
          <span>Explore Artists</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-cyan-100">Followed Artists</h2>
          <p className="text-sm text-cyan-300/50 mt-0.5">{artists.length} artists in your circle</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {artists.map((artist, index) => (
          <motion.div
            key={artist.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            className="group relative rounded-2xl border border-cyan-500/15 bg-gradient-to-b from-white/[0.03] to-black/40 p-4 hover:border-cyan-400/40 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)] transition-all flex flex-col items-center text-center"
          >
            <Link
              href={`/artists/${artist.slug || artist.id}`}
              className="relative size-24 sm:size-28 rounded-full overflow-hidden mb-3 border-2 border-cyan-500/20 group-hover:border-cyan-400 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all"
            >
              <SafeImage
                src={artist.photo_url || "/images/default-avatar.png"}
                alt={artist.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform"
                sizes="(max-width: 768px) 50vw, 20vw"
              />
            </Link>

            <Link href={`/artists/${artist.slug || artist.id}`}>
              <h3 className="font-bold text-sm text-cyan-100 group-hover:text-cyan-300 transition-colors truncate max-w-[140px]">
                {artist.name}
              </h3>
            </Link>

            <p className="text-[11px] text-cyan-300/50 mt-0.5">
              {artist.followers ? `${artist.followers.toLocaleString()} followers` : "Artist"}
            </p>

            <button
              onClick={() => handleUnfollow(artist)}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-red-500/20 bg-red-500/10 text-[11px] font-semibold text-red-300 hover:bg-red-500/20 hover:border-red-500/40 transition-all"
            >
              <UserMinus className="size-3" />
              <span>Unfollow</span>
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
