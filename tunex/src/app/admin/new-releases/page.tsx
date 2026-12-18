"use client";

import React, { useState, useEffect } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Radio,
  Search,
  Calendar,
  Disc,
} from "lucide-react";
import { toast } from "sonner";
import {
  getAdminNewReleasesData,
  toggleSongNewReleaseStatus,
  type AdminReleaseSong,
} from "@/app/admin/actions/platform-features";

export default function AdminNewReleasesPage() {
  const [songs, setSongs] = useState<AdminReleaseSong[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [_isLoading, setIsLoading] = useState(true);

  const loadReleases = async () => {
    setIsLoading(true);
    try {
      const data = await getAdminNewReleasesData();
      setSongs(data);
    } catch {
      toast.error("Failed to load releases");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadReleases();
    });
  }, []);

  const handleToggle = async (songId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    try {
      const res = await toggleSongNewReleaseStatus(songId, nextStatus);
      if (res.success) {
        toast.success(nextStatus ? "Added to Release Radar" : "Removed from Release Radar");
        setSongs((prev) =>
          prev.map((s) => (s.id === songId ? { ...s, is_new: nextStatus } : s))
        );
      } else {
        toast.error("Failed to update status");
      }
    } catch {
      toast.error("Error updating status");
    }
  };

  const filteredSongs = songs.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.artist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Radio className="size-6 text-cyan-400" />
              New Release Radar Management
            </h1>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs font-mono">
              Release Curation
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Curate fresh song releases showcased in the Personalized Release Radar and homepage carousels
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-500" />
          <Input
            placeholder="Search releases..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-[#0b0f19] border-slate-800 text-xs text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Grid of Releases */}
      <Card className="bg-[#0b0f19]/80 border-slate-800/80 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-base text-white">Catalog Songs & Release Radar Flags</CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Toggle &ldquo;Release Radar&rdquo; flag to spotlight tracks in personalized listener feeds
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-800/60">
            {filteredSongs.map((song: AdminReleaseSong) => (
              <div
                key={song.id}
                className="flex items-center justify-between p-4 hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative size-12 rounded-xl overflow-hidden shrink-0 border border-slate-800 bg-slate-900">
                    {song.cover_url ? (
                      <SafeImage src={song.cover_url} alt={song.title} fill className="object-cover" />
                    ) : (
                      <div className="size-full flex items-center justify-center text-slate-600">
                        <Disc className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate flex items-center gap-2">
                      <span>{song.title}</span>
                      {song.is_new && (
                        <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30 text-[9px] uppercase font-mono">
                          RADAR
                        </Badge>
                      )}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{song.artist}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="hidden sm:inline-flex text-xs text-slate-400 font-mono items-center gap-1">
                    <Calendar className="size-3 text-slate-500" />
                    {song.release_date || "Catalog Release"}
                  </span>

                  <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                    <span className="text-[11px] font-medium text-slate-300">Radar Feature</span>
                    <Switch
                      checked={Boolean(song.is_new)}
                      onCheckedChange={() => handleToggle(song.id, Boolean(song.is_new))}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
