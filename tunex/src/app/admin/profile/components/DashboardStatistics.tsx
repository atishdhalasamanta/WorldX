"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Disc3, Mic2, ListMusic, Video, Upload, HardDrive, Calendar } from "lucide-react";

interface DashboardStatisticsProps {
  adminId: string;
}

interface Statistics {
  uploads: number;
  albums: number;
  artists: number;
  playlists: number;
  videos: number;
  login_count: number;
  storage_used: number;
  last_login: string | null;
}

export default function DashboardStatistics({ adminId }: DashboardStatisticsProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Statistics>({
    uploads: 0,
    albums: 0,
    artists: 0,
    playlists: 0,
    videos: 0,
    login_count: 0,
    storage_used: 0,
    last_login: null,
  });

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);

      // Get performance stats
      const { data: perfData, error: perfError } = await supabase
        .from("admin_performance_stats")
        .select("*")
        .eq("admin_id", adminId)
        .maybeSingle();

      if (perfError) {
        console.error("Admin performance stats query error:", perfError);
      }

      // Count actual playlists from playlists table
      const { count: playlistCount } = await supabase
        .from("playlists")
        .select("*", { count: "exact", head: true });

      if (perfData) {
        setStats({
          uploads: perfData.songs_uploaded || 0,
          albums: perfData.albums_created || 0,
          artists: 0,
          playlists: playlistCount || 0,
          videos: perfData.videos_uploaded || 0,
          login_count: 0,
          storage_used: perfData.storage_used || 0,
          last_login: null,
        });
      } else {
        setStats((prev) => ({
          ...prev,
          playlists: playlistCount || 0,
        }));
      }

      // Get profile for login count
      const { data: profileData } = await supabase
        .from("admin_profiles")
        .select("login_count, last_login")
        .eq("admin_id", adminId)
        .maybeSingle();

      if (profileData) {
        setStats((prev) => ({
          ...prev,
          login_count: profileData.login_count || 0,
          last_login: profileData.last_login,
        }));
      }

      // Get artist count
      const { count: artistCount } = await supabase
        .from("artists")
        .select("*", { count: "exact", head: true });

      if (artistCount !== null) {
        setStats((prev) => ({ ...prev, artists: artistCount }));
      }
    } catch (error) {
      console.error("Error loading statistics:", error);
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStatistics();
  }, [adminId, loadStatistics]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const statCards = [
    {
      title: "Uploads",
      value: stats.uploads,
      icon: Upload,
      color: "text-blue-400 bg-blue-500/10",
    },
    {
      title: "Albums",
      value: stats.albums,
      icon: Disc3,
      color: "text-purple-400 bg-purple-500/10",
    },
    {
      title: "Artists",
      value: stats.artists,
      icon: Mic2,
      color: "text-indigo-400 bg-indigo-500/10",
    },
    {
      title: "Playlists",
      value: stats.playlists,
      icon: ListMusic,
      color: "text-lime-400 bg-lime-500/10",
    },
    {
      title: "Videos",
      value: stats.videos,
      icon: Video,
      color: "text-cyan-400 bg-cyan-500/10",
    },
    {
      title: "Login Count",
      value: stats.login_count,
      icon: Calendar,
      color: "text-cyan-400 bg-cyan-500/10",
    },
    {
      title: "Storage Used",
      value: formatBytes(stats.storage_used),
      icon: HardDrive,
      color: "text-indigo-400 bg-indigo-500/10",
    },
  ];

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {statCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.title}
            className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl cursor-pointer hover:bg-violet-950/30 transition-colors"
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-300/70">{card.title}</p>
                  <p className="text-2xl font-bold text-tx-heading mt-1">{card.value}</p>
                </div>
                <div className={`p-3 rounded-full ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

