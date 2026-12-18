"use client";

import { motion } from "framer-motion";
import { Music2 } from "lucide-react";
import { SongCard, type Song } from "@/components/shared/SongCard";

interface FeaturedSongsProps {
  songs: Song[];
}

export function FeaturedSongs({ songs }: FeaturedSongsProps) {
  if (songs.length === 0) return null;

  return (
    <section className="mb-12 w-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex items-center gap-3 mb-6"
      >
        <Music2 className="size-7 text-cyan-400" />
        <h2 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-violet-300 via-cyan-300 to-indigo-300 bg-clip-text text-transparent tracking-tight">
          Featured Songs
        </h2>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
        {songs.map((song, index) => (
          <motion.div
            key={song.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.04 }}
            className="min-w-0"
          >
            <SongCard song={song} index={index} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
