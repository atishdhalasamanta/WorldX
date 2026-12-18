"use client";

import { motion } from "framer-motion";
import {
  Clock,
  TrendingUp,
  Flame,
  Music2,
  Disc3,
  BarChart3,
  Sparkles,
  Calendar,
  Activity,
  Headphones,
  Edit3,
  Save,
  ExternalLink,
  Users,
  Check,
  Copy,
} from "lucide-react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AuthLoadingSkeleton, AuthSessionErrorState } from "@/components/auth/AuthLoadingUI";
import { fetchWithAuthRetry } from "@/lib/auth/fetch-with-auth";
import { performExplicitLogout } from "@/lib/auth/logout";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Empty, EmptyDescription, EmptyIcon, EmptyTitle } from "@/components/ui/empty";
import { toast } from "sonner";

interface UserStats {
  total_listening_time: number;
  top_songs: Array<{ id: string; title: string; artist: string; cover_url?: string; plays: number }>;
  top_artists: Array<{ id: string; name: string; photo_url?: string; plays: number }>;
  top_albums: Array<{ id: string; title: string; artist: string; cover_url?: string; plays: number }>;
  top_movies: Array<{ id: string; title: string; cover_url?: string; plays: number }>;
  top_genres: Array<{ genre: string; plays: number }>;
  listening_streak: number;
  weekly_activity: Array<{ day: string; minutes: number }>;
  monthly_activity: Array<{ month: string; minutes: number }>;
  new_discoveries: number;
}

function ProfileContent() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [publicProfile, setPublicProfile] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const userId = user?.id ?? null;
  const userFullName = user?.fullName ?? "";

  const fetchStatsAndSettings = useCallback(async (showSpinner = false) => {
    if (!isLoaded || !userId) return;
    if (showSpinner) {
      setLoading(true);
    }
    setFetchError(null);
    try {
      const [statsRes, settingsRes] = await Promise.all([
        fetchWithAuthRetry(`/api/user/stats?userId=${encodeURIComponent(userId)}`),
        fetchWithAuthRetry("/api/user/settings", { credentials: "include" }),
      ]);
      if (statsRes.response.ok) {
        const data = await statsRes.response.json();
        setStats(data.data || data);
      } else if (statsRes.isTransientError) {
        setFetchError("Unable to reach TuneX servers right now. Please retry.");
      }
      if (settingsRes.response.ok) {
        const sJson = await settingsRes.response.json();
        const s = sJson.data;
        if (s) {
          setDisplayName(s.full_name || userFullName || "");
          setBio(s.bio || "");
          setPublicProfile(Boolean(s.public_profile));
          setShowActivity(s.show_activity !== false);
          setShowOnlineStatus(s.show_online_status !== false);
        }
      }
    } catch {
      setFetchError("Temporary connection issue while loading your profile.");
    } finally {
      setLoading(false);
    }
  }, [isLoaded, userId, userFullName]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchStatsAndSettings(false);
    }, 0);
    return () => clearTimeout(id);
  }, [fetchStatsAndSettings]);

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          full_name: displayName,
          bio,
          public_profile: publicProfile,
          show_activity: showActivity,
          show_online_status: showOnlineStatus,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Profile & social privacy updated");
    } catch {
      toast.error("Failed to save profile settings");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopyProfileLink = async () => {
    if (!user?.id) return;
    const url = `${window.location.origin}/u/${encodeURIComponent(user.id)}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success("Public profile link copied!");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <AuthLoadingSkeleton
        title="Loading Profile"
        subtitle="Synchronizing your TuneX identity and listening stats..."
      />
    );
  }

  if (fetchError && !stats) {
    return (
      <AuthSessionErrorState
        title="Unable to Load Profile"
        description={fetchError}
        isOffline={typeof navigator !== "undefined" && !navigator.onLine}
        onRetry={() => void fetchStatsAndSettings(true)}
      />
    );
  }

  if (!stats) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <Empty>
          <EmptyIcon>
            <Headphones className="size-6 text-cyan-400" />
          </EmptyIcon>
          <EmptyTitle>No listening statistics yet</EmptyTitle>
          <EmptyDescription>
            Start playing tracks and exploring artists to generate your personal audio dashboard.
          </EmptyDescription>
        </Empty>
      </div>
    );
  }

  const maxWeeklyMinutes = Math.max(1, ...stats.weekly_activity.map((d) => d.minutes));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8 select-none">
      {/* Header Profile Identity */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-20 border-2 border-cyan-400/40 shadow-[0_0_25px_rgba(6,182,212,0.25)]">
            {user?.imageUrl && <AvatarImage src={user.imageUrl} alt={user.fullName || "User"} />}
            <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-indigo-600 text-white font-bold text-xl">
              {(displayName || user?.fullName || "U").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-cyan-100">{displayName || user?.fullName || "User"}</h1>
              <Badge variant="outline" className="border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono">
                {publicProfile ? "PUBLIC PROFILE" : "PRIVATE PROFILE"}
              </Badge>
            </div>
            <p className="text-xs text-cyan-300/60 mt-0.5">{bio || "Streaming Metrics, Social Identity & Audio Profile"}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.id && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyProfileLink()}
                className="rounded-xl border-[#263451] bg-[#111A32] text-xs gap-1.5"
              >
                {copiedLink ? <Check className="size-3.5 text-cyan-400" /> : <Copy className="size-3.5 text-cyan-400" />}
                Share Profile
              </Button>
              <Link href={`/u/${encodeURIComponent(user.id)}`}>
                <Button variant="outline" size="sm" className="rounded-xl border-[#263451] bg-[#111A32] text-xs gap-1.5">
                  <ExternalLink className="size-3.5 text-indigo-400" />
                  Public View
                </Button>
              </Link>
              <Link href="/social">
                <Button size="sm" className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs gap-1.5">
                  <Users className="size-3.5" />
                  Social Hub
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void performExplicitLogout({
                    signOut,
                    userId: user.id,
                    redirectTo: "/user/login",
                    onNavigate: (path) => router.push(path),
                  });
                }}
                className="rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs gap-1.5 cursor-pointer"
              >
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Edit Profile & Social Privacy Controls */}
      <Card className="border-[#263451] bg-[#111A32]/85 backdrop-blur-xl">
        <CardHeader className="pb-3 border-b border-[#263451]">
          <CardTitle className="text-base font-display text-[#F8FAFC] flex items-center gap-2">
            <Edit3 className="size-4 text-cyan-400" />
            Profile Identity &amp; Social Privacy
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-display-name" className="text-xs text-[#B8C4D9]">Display Name</Label>
              <Input
                id="profile-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your display name"
                className="bg-[#080b16]/70 border-[#263451] text-sm text-[#F8FAFC]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-bio" className="text-xs text-[#B8C4D9]">Bio</Label>
              <Textarea
                id="profile-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell fellow listeners about your favorite genres or artists..."
                rows={2}
                className="bg-[#080b16]/70 border-[#263451] text-sm text-[#F8FAFC] resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#080b16]/60 p-3">
              <div>
                <p className="text-xs font-semibold text-[#F8FAFC]">Public Profile</p>
                <p className="text-[10px] text-[#8291AA]">Allow anyone to view bio &amp; playlists</p>
              </div>
              <Switch checked={publicProfile} onCheckedChange={setPublicProfile} />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#080b16]/60 p-3">
              <div>
                <p className="text-xs font-semibold text-[#F8FAFC]">Recently Played</p>
                <p className="text-[10px] text-[#8291AA]">Share listening activity with friends</p>
              </div>
              <Switch checked={showActivity} onCheckedChange={setShowActivity} />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#263451] bg-[#080b16]/60 p-3">
              <div>
                <p className="text-xs font-semibold text-[#F8FAFC]">Online Status</p>
                <p className="text-[10px] text-[#8291AA]">Show active badge in social &amp; rooms</p>
              </div>
              <Switch checked={showOnlineStatus} onCheckedChange={setShowOnlineStatus} />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              disabled={savingProfile}
              onClick={() => void handleSaveProfile()}
              className="rounded-xl bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white text-xs font-semibold gap-1.5"
            >
              <Save className="size-3.5" />
              {savingProfile ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        <Card className="border-cyan-500/20 bg-gradient-to-b from-white/[0.03] to-cyan-950/20 backdrop-blur-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="size-4 text-cyan-400" />
              <span className="text-xs text-cyan-300/70 font-mono">Total Time</span>
            </div>
            <p className="text-2xl font-bold text-cyan-100 font-mono">{formatTime(stats.total_listening_time)}</p>
          </CardContent>
        </Card>

        <Card className="border-cyan-500/20 bg-gradient-to-b from-white/[0.03] to-cyan-950/20 backdrop-blur-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="size-4 text-cyan-400" />
              <span className="text-xs text-cyan-300/70 font-mono">Streak</span>
            </div>
            <p className="text-2xl font-bold text-cyan-100 font-mono">{stats.listening_streak} days</p>
          </CardContent>
        </Card>

        <Card className="border-cyan-500/20 bg-gradient-to-b from-white/[0.03] to-cyan-950/20 backdrop-blur-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="size-4 text-purple-400" />
              <span className="text-xs text-cyan-300/70 font-mono">Discoveries</span>
            </div>
            <p className="text-2xl font-bold text-cyan-100 font-mono">{stats.new_discoveries}</p>
          </CardContent>
        </Card>

        <Card className="border-cyan-500/20 bg-gradient-to-b from-white/[0.03] to-cyan-950/20 backdrop-blur-xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="size-4 text-emerald-400" />
              <span className="text-xs text-cyan-300/70 font-mono">This Week</span>
            </div>
            <p className="text-2xl font-bold text-cyan-100 font-mono">
              {formatTime(stats.weekly_activity.reduce((acc, d) => acc + d.minutes * 60, 0))}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Top Songs */}
      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="flex items-center gap-2 mb-3">
          <Music2 className="size-4.5 text-cyan-400" />
          <h2 className="text-base font-bold text-cyan-100 tracking-tight">Top Songs</h2>
        </div>
        <div className="space-y-2">
          {stats.top_songs.slice(0, 5).map((song, i) => (
            <div
              key={song.id}
              className="flex items-center gap-3 rounded-2xl border border-cyan-500/15 bg-white/[0.02] hover:bg-white/[0.04] p-3 transition-colors"
            >
              <span className="text-xs font-mono font-bold text-cyan-400/60 w-5">{i + 1}</span>
              <div className="relative size-10 rounded-xl overflow-hidden bg-[#060a1a] shrink-0 border border-white/5">
                {song.cover_url ? (
                  <SafeImage src={song.cover_url} alt={song.title} fill className="size-full object-cover" sizes="40px" />
                ) : (
                  <div className="w-full h-full bg-cyan-950/40 flex items-center justify-center">
                    <Music2 className="size-4 text-cyan-400/40" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-cyan-100 truncate">{song.title}</p>
                <p className="text-xs text-cyan-300/60 truncate">{song.artist}</p>
              </div>
              <Badge variant="outline" className="border-cyan-500/25 bg-cyan-500/10 text-cyan-300 text-[10px] font-mono">
                {song.plays} plays
              </Badge>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Top Artists */}
      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="size-4.5 text-cyan-400" />
          <h2 className="text-base font-bold text-cyan-100 tracking-tight">Top Artists</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.top_artists.slice(0, 4).map((artist) => (
            <div
              key={artist.id}
              className="flex flex-col items-center gap-2 rounded-2xl border border-cyan-500/15 bg-white/[0.02] p-4 text-center hover:border-cyan-400/30 transition-all"
            >
              <div className="relative size-16 rounded-full overflow-hidden bg-[#060a1a] border border-cyan-500/20 shadow-md">
                {artist.photo_url ? (
                  <SafeImage src={artist.photo_url} alt={artist.name} fill className="size-full object-cover" sizes="64px" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-cyan-900/40 to-indigo-900/40 flex items-center justify-center font-bold text-cyan-300">
                    {artist.name.charAt(0)}
                  </div>
                )}
              </div>
              <p className="text-xs font-semibold text-cyan-100 truncate w-full">{artist.name}</p>
              <span className="text-[10px] font-mono text-cyan-300/60">{artist.plays} plays</span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Top Albums */}
      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="flex items-center gap-2 mb-3">
          <Disc3 className="size-4.5 text-cyan-400" />
          <h2 className="text-base font-bold text-cyan-100 tracking-tight">Top Albums</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.top_albums.slice(0, 4).map((album) => (
            <div
              key={album.id}
              className="flex flex-col items-center gap-2 rounded-2xl border border-cyan-500/15 bg-white/[0.02] p-4 text-center hover:border-cyan-400/30 transition-all"
            >
              <div className="relative size-16 rounded-xl overflow-hidden bg-[#060a1a] border border-cyan-500/20 shadow-md">
                {album.cover_url ? (
                  <SafeImage src={album.cover_url} alt={album.title} fill className="size-full object-cover" sizes="64px" />
                ) : (
                  <div className="w-full h-full bg-cyan-950/40 flex items-center justify-center">
                    <Disc3 className="size-6 text-cyan-400/40" />
                  </div>
                )}
              </div>
              <p className="text-xs font-semibold text-cyan-100 truncate w-full">{album.title}</p>
              <p className="text-[10px] text-cyan-300/60 truncate w-full">{album.artist}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Top Genres */}
      {stats.top_genres.length > 0 && (
        <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="size-4.5 text-cyan-400" />
            <h2 className="text-base font-bold text-cyan-100 tracking-tight">Top Genres</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.top_genres.map((g) => (
              <Badge
                key={g.genre}
                variant="outline"
                className="rounded-full border-cyan-500/25 bg-cyan-950/30 px-3 py-1 text-xs font-medium text-cyan-200"
              >
                {g.genre} • {g.plays} plays
              </Badge>
            ))}
          </div>
        </motion.section>
      )}

      {/* Weekly Activity Visualizer */}
      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="size-4.5 text-cyan-400" />
          <h2 className="text-base font-bold text-cyan-100 tracking-tight">Weekly Activity</h2>
        </div>
        <Card className="border-cyan-500/20 bg-gradient-to-b from-white/[0.02] to-cyan-950/20 p-5">
          <div className="flex items-end justify-between gap-3 h-32 pt-2">
            {stats.weekly_activity.map((day) => {
              const heightPercent = Math.max(8, (day.minutes / maxWeeklyMinutes) * 100);
              return (
                <div key={day.day} className="flex flex-col items-center gap-1.5 flex-1 h-full justify-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-cyan-600 via-indigo-500 to-purple-500 shadow-[0_0_12px_rgba(6,182,212,0.3)] transition-all"
                    style={{ height: `${heightPercent}%` }}
                    title={`${day.minutes} minutes`}
                  />
                  <span className="text-[11px] font-mono text-cyan-300/60">{day.day.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </motion.section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard
      title="Verifying Profile Session"
      subtitle="Securing your TuneX personal profile..."
    >
      <ProfileContent />
    </AuthGuard>
  );
}
