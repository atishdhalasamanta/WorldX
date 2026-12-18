"use client";

import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import {
  Radio,
  Plus,
  KeyRound,
  Users,
  Lock,
  Globe,
  Sparkles,
  Music2,
  Play,
  Flame,
  Search,
  Shield,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ListeningRoom } from "@/types/listening-party";
import { CreateRoomModal } from "./CreateRoomModal";
import { JoinCodeModal } from "./JoinCodeModal";

interface ListeningPartyLobbyClientProps {
  initialRooms: ListeningRoom[];
  userId?: string | null;
}

export function ListeningPartyLobbyClient({
  initialRooms,
  userId,
}: ListeningPartyLobbyClientProps) {
  const [rooms] = useState<ListeningRoom[]>(initialRooms);
  const [filter, setFilter] = useState<"all" | "public" | "my_rooms">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);

  const filteredRooms = rooms.filter((room) => {
    if (filter === "public" && room.isPrivate) return false;
    if (filter === "my_rooms" && room.hostId !== userId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        room.name.toLowerCase().includes(q) ||
        room.hostName.toLowerCase().includes(q) ||
        room.currentSong?.title.toLowerCase().includes(q) ||
        room.currentSong?.artist.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="relative min-h-screen px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto space-y-8">
      {/* Hero Banner with Dark Neon Cosmic Aura */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-r from-[#111A32] via-[#081226] to-[#040814] p-8 lg:p-12 shadow-[0_0_80px_rgba(6,182,212,0.15)]">
        {/* Ambient Glow Orbs */}
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-500/15 blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                <Radio className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
                TUNEX SYNCHRONIZED FREQUENCIES
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live Rooms Available
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading">
              TuneX <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-400">Listening Party</span>
            </h1>

            <p className="text-sm sm:text-base text-cyan-200/70 leading-relaxed">
              Listen together with friends and music fans across the world. Synchronized playback, shared democratic song queue, live emoji reactions, and host-controlled audio rooms.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="h-12 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-blue-500 text-tx-active font-bold text-sm shadow-[0_0_25px_rgba(6,182,212,0.35)] hover:scale-105 active:scale-95 transition-all gap-2"
            >
              <Plus className="h-4 w-4" /> Start Party Room
            </Button>
            <Button
              onClick={() => setJoinModalOpen(true)}
              variant="outline"
              className="h-12 px-5 rounded-2xl border-cyan-500/30 bg-cyan-950/20 text-cyan-300 font-semibold text-sm hover:bg-cyan-500/10 gap-2"
            >
              <KeyRound className="h-4 w-4" /> Join with Code
            </Button>
          </div>
        </div>
      </div>

      {/* Toolbar: Search & Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl border border-cyan-500/20 bg-cyan-950/20 backdrop-blur-md">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              filter === "all"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "text-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5"
            }`}
          >
            All Live Parties
          </button>
          <button
            onClick={() => setFilter("public")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              filter === "public"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                : "text-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5"
            }`}
          >
            Public Lounges
          </button>
          {userId && (
            <button
              onClick={() => setFilter("my_rooms")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                filter === "my_rooms"
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                  : "text-cyan-400/60 hover:text-cyan-300 hover:bg-cyan-500/5"
              }`}
            >
              My Hosted Parties
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search party rooms, hosts..."
            className="border-cyan-500/20 bg-cyan-950/20 pl-9 text-xs text-cyan-100 placeholder:text-cyan-500/30 focus-visible:border-cyan-400"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-cyan-400/50" />
        </div>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-cyan-500/15 bg-gradient-to-b from-[#060c18]/80 to-[#03060d]/90 p-12 text-center shadow-[0_0_50px_rgba(6,182,212,0.05)]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 mb-4">
            <Radio className="h-8 w-8 animate-pulse" />
          </div>
          <h3 className="text-lg font-bold text-tx-heading">No active listening parties right now</h3>
          <p className="text-xs text-cyan-300/60 max-w-sm mt-1 mb-6 leading-relaxed">
            Be the first to start a listening party! Host your private jam or open a public frequency for the entire TuneX community.
          </p>
          <Button
            onClick={() => setCreateModalOpen(true)}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-6 font-semibold text-tx-primary shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:opacity-95"
          >
            <Plus className="mr-2 h-4 w-4" /> Start Party Room
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room) => {
            const cover =
              room.currentSong?.image ||
              room.currentSong?.cover_url ||
              "/covers/default.png";

            return (
              <div
                key={room.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#070e1e]/90 via-[#040813]/95 to-[#02050b] p-5 backdrop-blur-xl shadow-[0_0_30px_rgba(6,182,212,0.08)] transition-all hover:border-cyan-500/40 hover:shadow-[0_0_40px_rgba(6,182,212,0.18)]"
              >
                {/* Top Details */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {room.isPrivate ? (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-violet-300 bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 rounded-full">
                            <Lock className="h-2.5 w-2.5" /> Private
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                            <Globe className="h-2.5 w-2.5" /> Public
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Live
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-tx-heading mt-1.5 line-clamp-1 group-hover:text-cyan-300 transition-colors">
                        {room.name}
                      </h3>
                      <p className="text-xs text-cyan-300/50 line-clamp-1">
                        Hosted by <span className="text-cyan-200">{room.hostName}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-cyan-950/40 border border-cyan-500/20 px-2.5 py-1 rounded-xl text-xs font-mono font-semibold text-cyan-300 shrink-0">
                      <Users className="h-3.5 w-3.5 text-cyan-400" />
                      {room.activeParticipantsCount}
                    </div>
                  </div>

                  {/* Now Playing Banner in Card */}
                  <div className="flex items-center gap-3 rounded-xl border border-cyan-500/15 bg-cyan-950/25 p-2.5">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-cyan-500/30 bg-cyan-950/50">
                      {room.currentSong ? (
                        <SafeImage
                          src={cover}
                          alt={room.currentSong.title}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-cyan-500/40">
                          <Music2 className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-mono text-cyan-400/60 uppercase">
                        Now Playing
                      </span>
                      <p className="text-xs font-bold text-tx-metadata line-clamp-1">
                        {room.currentSong ? room.currentSong.title : "Waiting for track"}
                      </p>
                      <p className="text-[11px] text-cyan-300/60 line-clamp-1">
                        {room.currentSong ? room.currentSong.artist : "Tune into the lounge"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Join Button */}
                <div className="pt-4 mt-3 border-t border-cyan-500/10 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400/70">
                    {room.joinCode}
                  </span>
                  <Link href={`/listening-party/${room.id}`}>
                    <Button
                      size="sm"
                      className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-4 text-xs font-semibold text-tx-active shadow-[0_0_15px_rgba(6,182,212,0.25)] hover:scale-105 active:scale-95 transition-all gap-1.5"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Join Party
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
        <div className="rounded-2xl border border-cyan-500/15 bg-cyan-950/10 p-4 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Zap className="h-4 w-4" />
          </div>
          <h4 className="text-xs font-bold text-tx-heading">Sub-Second Audio Sync</h4>
          <p className="text-[11px] text-cyan-300/50 leading-relaxed">
            Realtime drift compensation synchronizes track position across all listeners with high precision.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/15 bg-cyan-950/10 p-4 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <h4 className="text-xs font-bold text-tx-heading">Democratic Song Voting</h4>
          <p className="text-[11px] text-cyan-300/50 leading-relaxed">
            Everyone can suggest upcoming tracks. Top-voted songs automatically play next.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/15 bg-cyan-950/10 p-4 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
            <Shield className="h-4 w-4" />
          </div>
          <h4 className="text-xs font-bold text-tx-heading">Secure Passcodes & Links</h4>
          <p className="text-[11px] text-cyan-300/50 leading-relaxed">
            Host private listening sessions for your inner circle with PIN codes and tokenized invite URLs.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/15 bg-cyan-950/10 p-4 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400">
            <Flame className="h-4 w-4" />
          </div>
          <h4 className="text-xs font-bold text-tx-heading">Live Reaction Barrage</h4>
          <p className="text-[11px] text-cyan-300/50 leading-relaxed">
            Send real-time floating emoji bursts, hype messages, and track discussions directly into the room.
          </p>
        </div>
      </div>

      {/* Modals */}
      <CreateRoomModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
      <JoinCodeModal
        isOpen={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
      />
    </div>
  );
}
