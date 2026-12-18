"use client";

import SafeImage from "@/components/ui/SafeImage";
import { motion } from "framer-motion";
import { Music } from "lucide-react";

interface Genre {
  id: string;
  name: string;
  color: string;
  gradient_from: string;
  gradient_to: string;
  cover_url?: string;
  song_count: number;
}

interface GenresSectionProps {
  genres: Genre[];
}

export function GenresSection({ genres }: GenresSectionProps) {
  if (genres.length === 0) return null;

  return (
    <section className="py-12 px-4 md:px-8 bg-surface">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex items-center gap-3 mb-8"
        >
          <Music className="w-8 h-8 text-primary" />
          <h2 className="text-2xl md:text-3xl font-bold text-primary-text">Browse by Genre</h2>
        </motion.div>
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {genres.map((genre, index) => (
            <motion.div
              key={genre.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.05 }}
              className="relative aspect-square rounded-xl overflow-hidden cursor-pointer group"
            >
              {genre.cover_url ? (
                <SafeImage
                  src={genre.cover_url}
                  alt={genre.name}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                className="object-cover"
              />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${genre.gradient_from}, ${genre.gradient_to})`,
                  }}
                >
                  <Music className="w-8 h-8 text-primary-text/50" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <h3 className="text-primary-text font-semibold">{genre.name}</h3>
                <p className="text-secondary-text text-xs">{genre.song_count} songs</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
