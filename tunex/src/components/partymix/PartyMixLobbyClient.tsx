"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Plus,
  Radio,
  ArrowRight,
  Disc3,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PartyMixRoom } from "@/types/partymix";
import { CreateRoomModal } from "./CreateRoomModal";
import { toast } from "sonner";

interface PartyMixLobbyClientProps {
  initialRooms: PartyMixRoom[];
  userId: string | null;
}

export function PartyMixLobbyClient({
  initialRooms,
  userId,
}: PartyMixLobbyClientProps) {
  const router = useRouter();
  const [rooms] = useState<PartyMixRoom[]>(initialRooms);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "my">("all");

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) {
      toast.error("Please enter a room code or invite link");
      return;
    }

    // Extract code if user pasted a full URL
    let parsedCode = code;
    if (code.includes("/party-mix/")) {
      const parts = code.split("/party-mix/");
      parsedCode = parts[1]?.split("?")[0] || code;
    }

    router.push(`/party-mix/${parsedCode}`);
  };

  const filteredRooms = rooms.filter((r) => {
    if (activeTab === "my") {
      return r.hostId === userId;
    }
    return true;
  });

  return (
    <div className="relative min-h-screen px-4 py-8 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Background Glows */}
      <div className="pointer-events-none fixed top-20 left-1/4 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
      <div className="pointer-events-none fixed top-40 right-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />

      {/* Hero Header */}
      <div className="relative rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 via-[#0a0218]/90 to-cyan-950/20 p-8 lg:p-12 shadow-[0_0_60px_rgba(139,92,246,0.15)] backdrop-blur-2xl overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
            <Radio className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
            TuneX PartyMix — Real-Time Collaborative Queue
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading leading-tight">
            Stream together. <br />
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              Vote on what plays next.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-violet-200/70 max-w-2xl leading-relaxed">
            Create an interactive PartyMix room with friends. Add tracks from the TuneX catalogue,
            upvote your favorites democratically, and listen in synchronized harmony.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <Button
              onClick={() => {
                if (!userId) {
                  toast.error("Please sign in to create a PartyMix room.");
                  return;
                }
                setIsCreateOpen(true);
              }}
              className="rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 px-6 py-3 font-semibold text-tx-primary shadow-[0_0_25px_rgba(139,92,246,0.5)] hover:opacity-95 transition flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> Create PartyMix Room
            </Button>

            {/* Quick Join By Code */}
            <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
              <Input
                placeholder="Enter Code (e.g. PMX-7K9A)"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                className="w-56 rounded-2xl border-violet-500/30 bg-violet-950/30 text-tx-primary placeholder:text-violet-400/40 text-xs py-2.5 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
              />
              <Button
                type="submit"
                variant="outline"
                className="rounded-2xl border-violet-500/30 bg-violet-900/30 text-violet-200 hover:text-tx-hover hover:bg-violet-800/40 text-xs px-4"
              >
                Join <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </form>
          </div>
        </div>

        {/* Decorative Graphic Element */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden xl:block opacity-70 pointer-events-none">
          <div className="relative h-64 w-64">
            <div className="absolute inset-0 rounded-full border border-violet-500/20 animate-spin-slow" />
            <div className="absolute inset-4 rounded-full border border-cyan-500/20" />
            <div className="absolute inset-8 rounded-full border border-fuchsia-500/20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Disc3 className="h-28 w-28 text-violet-400/60 animate-spin-slow" />
            </div>
          </div>
        </div>
      </div>

      {/* Lobby Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-violet-500/15 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === "all"
                ? "bg-violet-600/30 border border-violet-500/40 text-tx-primary shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                : "text-violet-300/60 hover:text-tx-hover"
            }`}
          >
            Live Public Sessions ({rooms.length})
          </button>
          {userId && (
            <button
              onClick={() => setActiveTab("my")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                activeTab === "my"
                  ? "bg-violet-600/30 border border-violet-500/40 text-tx-primary shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                  : "text-violet-300/60 hover:text-tx-hover"
              }`}
            >
              My Hosted Rooms ({rooms.filter((r) => r.hostId === userId).length})
            </button>
          )}
        </div>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="rounded-3xl border border-violet-500/15 bg-violet-950/10 p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-600/10 border border-violet-500/20 text-violet-400 mx-auto">
            <Radio className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-tx-heading">No active PartyMix rooms right now</h3>
          <p className="text-xs text-violet-300/60">
            Be the pioneer! Create a room, share the invite code with your friends, and start
            collaborative queuing with live voting.
          </p>
          <Button
            onClick={() => {
              if (!userId) {
                toast.error("Please sign in to create a PartyMix room.");
                return;
              }
              setIsCreateOpen(true);
            }}
            className="rounded-xl bg-violet-600 hover:bg-violet-500 text-tx-primary text-xs px-5 py-2"
          >
            Create the First Room
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room) => {
            const isPlaying = room.playbackState === "playing";
            return (
              <motion.div
                key={room.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="group relative flex flex-col justify-between rounded-3xl border border-violet-500/20 bg-gradient-to-b from-[#0f0422]/90 to-[#080214]/90 p-6 shadow-xl hover:border-violet-500/50 hover:shadow-[0_0_30px_rgba(139,92,246,0.25)] transition-all"
              >
                <div>
                  {/* Top Bar in Card */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                      LIVE
                    </span>
                    <span className="flex items-center gap-1 text-xs text-violet-300/70 font-mono bg-violet-950/40 px-2 py-0.5 rounded-lg border border-violet-500/20">
                      {room.joinCode}
                    </span>
                  </div>

                  {/* Room Name & Host */}
                  <h3 className="text-lg font-bold text-tx-heading group-hover:text-cyan-300 transition truncate">
                    {room.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-2 text-xs text-violet-300/60">
                    <span className="truncate">Hosted by {room.hostName}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-cyan-400">
                      <Users className="h-3 w-3" /> {room.activeMembersCount} listener
                      {room.activeMembersCount === 1 ? "" : "s"}
                    </span>
                  </div>

                  {/* Now Playing Preview */}
                  <div className="mt-5 p-3 rounded-2xl border border-violet-500/15 bg-violet-950/30 flex items-center gap-3">
                    <div className="relative h-12 w-12 flex-shrink-0 rounded-xl overflow-hidden bg-violet-900 border border-violet-500/20">
                      <SafeImage
                        src={room.currentSong?.image || "/covers/default.png"}
                        alt={room.currentSong?.title || "Track"}
                        fill
                        className="object-cover"
                      />
                      {isPlaying && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <Disc3 className="h-5 w-5 text-cyan-400 animate-spin-slow" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                        {isPlaying ? "Now Playing" : "Current Song"}
                      </div>
                      <div className="text-xs font-semibold text-tx-metadata truncate">
                        {room.currentSong?.title || "Waiting for track..."}
                      </div>
                      <div className="text-[11px] text-violet-300/60 truncate">
                        {room.currentSong?.artist || "PartyMix queue open"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action */}
                <div className="mt-6 pt-4 border-t border-violet-500/10 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[11px] text-violet-300/60">
                    {room.queueSettings.allowVoting && <span>✓ Voting</span>}
                    {room.queueSettings.preventDuplicates && <span>✓ Fair Queue</span>}
                  </div>
                  <Link href={`/party-mix/${room.id}`}>
                    <Button
                      size="sm"
                      className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-tx-link font-semibold text-xs px-4 hover:opacity-95 shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                    >
                      Join Room
                    </Button>
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <CreateRoomModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
    </div>
  );
}
