"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Award,
  Globe2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { MediaImage } from "@/components/media/MediaImage";
import type { DnaGenre, DnaArtist, DnaLanguage, DnaVitals } from "@/app/actions/music-dna";
import type { Song } from "@/lib/playerStore";

interface ListeningInsightsGridProps {
  genres: DnaGenre[];
  topArtists: DnaArtist[];
  languages: DnaLanguage[];
  vitals: DnaVitals;
  favoriteTracks?: Song[];
}

export function ListeningInsightsGrid({
  genres,
  topArtists,
  languages,
  vitals,
}: ListeningInsightsGridProps) {
  return (
    <div className="space-y-8">
      {/* Grid container */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card 1: Genre Spectrum Breakdown */}
        <div className="rounded-[28px] border border-cyan-500/20 bg-gradient-to-b from-[#080518]/90 via-[#050312]/95 to-[#02020a] p-6 backdrop-blur-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-40 w-40 bg-cyan-500/10 rounded-full blur-[80px] pointer-events-none" />

          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-tx-heading text-base">Sonic Spectrum</h3>
                  <p className="text-xs text-tx-muted">Acoustic genre distribution</p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                Verified
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {genres.length === 0 ? (
                <p className="text-xs text-tx-disabled py-6 text-center">
                  Like songs or add to playlists to map your genre spectrum.
                </p>
              ) : (
                genres.slice(0, 5).map((genre) => (
                  <div key={genre.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-tx-primary">{genre.name}</span>
                      <div className="flex items-center gap-2 text-tx-muted font-mono">
                        <span>{genre.trackCount} tracks</span>
                        <span className="text-cyan-400 font-bold">{genre.weight}%</span>
                      </div>
                    </div>
                    {/* Glowing progress bar */}
                    <div className="h-2 w-full rounded-full bg-white/[0.04] overflow-hidden p-0.5 border border-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(genre.weight, 6)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={`h-full rounded-full bg-gradient-to-r ${genre.gradient}`}
                        style={{ boxShadow: `0 0 10px ${genre.glowColor}` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-tx-disabled">
            <span>Dominant: <strong className="text-tx-secondary">{vitals.dominantGenre}</strong></span>
            <span>Diversity: <strong className="text-cyan-400 font-mono">{vitals.diversityScore}/100</strong></span>
          </div>
        </div>

        {/* Card 2: Top Artist Affinity Network */}
        <div className="rounded-[28px] border border-violet-500/20 bg-gradient-to-b from-[#080518]/90 via-[#050312]/95 to-[#02020a] p-6 backdrop-blur-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-40 w-40 bg-violet-500/10 rounded-full blur-[80px] pointer-events-none" />

          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-tx-heading text-base">Artist Affinity</h3>
                  <p className="text-xs text-tx-muted">Calculated connection strength</p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20">
                Top 5
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {topArtists.length === 0 ? (
                <p className="text-xs text-tx-disabled py-6 text-center">
                  Follow artists or like songs to rank your top artists.
                </p>
              ) : (
                topArtists.slice(0, 5).map((artist, idx) => (
                  <div
                    key={artist.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.04] transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-tx-disabled w-4 text-center">
                        {idx + 1}
                      </span>
                      <div className="relative h-9 w-9 rounded-full overflow-hidden bg-black/60 shrink-0 border border-white/10">
                        <MediaImage
                          src={artist.photoUrl}
                          alt={artist.name}
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-tx-metadata text-xs truncate flex items-center gap-1.5">
                          <span>{artist.name}</span>
                          {artist.isFollowed && (
                            <UserCheck className="h-3 w-3 text-cyan-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] text-tx-muted truncate">
                          {artist.genres.slice(0, 2).join(" • ") || `${artist.songCount} liked tracks`}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-violet-300">
                        {artist.affinityScore}%
                      </div>
                      <div className="text-[9px] text-tx-disabled uppercase tracking-wider">
                        Affinity
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-tx-disabled flex items-center justify-between">
            <span>Followed Artists: <strong className="text-tx-secondary">{vitals.followedArtistsCount}</strong></span>
            <span>Catalogue Tracks: <strong className="text-violet-400">{vitals.libraryTracksCount}</strong></span>
          </div>
        </div>

        {/* Card 3: Language & Cultural Resonance */}
        <div className="rounded-[28px] border border-fuchsia-500/20 bg-gradient-to-b from-[#080518]/90 via-[#050312]/95 to-[#02020a] p-6 backdrop-blur-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-40 w-40 bg-fuchsia-500/10 rounded-full blur-[80px] pointer-events-none" />

          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400">
                  <Globe2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-tx-heading text-base">Language Horizon</h3>
                  <p className="text-xs text-tx-muted">Cultural sound footprint</p>
                </div>
              </div>
              <span className="text-[10px] font-mono text-fuchsia-400 bg-fuchsia-500/10 px-2 py-0.5 rounded-full border border-fuchsia-500/20">
                Diversity
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {languages.length === 0 ? (
                <p className="text-xs text-tx-disabled py-6 text-center">
                  Language telemetry builds as you explore multicultural tracks.
                </p>
              ) : (
                languages.slice(0, 5).map((lang) => (
                  <div key={lang.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-tx-primary">{lang.name}</span>
                      <span className="font-mono text-fuchsia-400 font-bold">{lang.percentage}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.04] overflow-hidden p-0.5 border border-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(lang.percentage, 8)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-600 to-indigo-600 shadow-[0_0_8px_rgba(217,70,239,0.5)]"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-3 border-t border-white/[0.06] text-[11px] text-tx-disabled flex items-center justify-between">
            <span>Sonic Archetype:</span>
            <strong className="text-fuchsia-300 font-medium">{vitals.sonicArchetype.title}</strong>
          </div>
        </div>
      </div>

      {/* Verified Listening Data Notice */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold text-tx-heading text-xs sm:text-sm">
              Verified Data Transparency Guarantee
            </div>
            <div className="text-tx-muted text-xs mt-0.5">
              TuneX Music DNA synthesizes insights exclusively from authentic Supabase library records,
              liked songs, followed artists, and verified telemetry. No fabricated play counts or simulated minutes.
            </div>
          </div>
        </div>
        <div className="text-xs font-mono text-tx-disabled shrink-0">
          TuneX — Powered by WorldX Team
        </div>
      </div>
    </div>
  );
}
