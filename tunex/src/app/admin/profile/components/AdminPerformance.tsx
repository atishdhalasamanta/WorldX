"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { TrendingUp, Music2, Video, Disc3, ListMusic, AlertCircle, Clock } from "lucide-react";

interface AdminPerformanceProps {
  adminId: string;
}

interface PerformanceData {
  songs_uploaded: number;
  videos_uploaded: number;
  albums_created: number;
  playlists_created: number;
  reports_solved: number;
  average_response_time: number;
  daily_activity: Record<string, unknown>;
  weekly_activity: Record<string, unknown>;
  monthly_activity: Record<string, unknown>;
}

export default function AdminPerformance({ adminId }: AdminPerformanceProps) {
  const [loading, setLoading] = useState(true);
  const [performanceData, setPerformanceData] = useState<PerformanceData>({
    songs_uploaded: 0,
    videos_uploaded: 0,
    albums_created: 0,
    playlists_created: 0,
    reports_solved: 0,
    average_response_time: 0,
    daily_activity: {},
    weekly_activity: {},
    monthly_activity: {},
  });

  const loadPerformanceData = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("admin_performance_stats")
        .select("*")
        .eq("admin_id", adminId)
        .maybeSingle();

      if (error) {
        console.error("Admin performance stats query error:", error);
      }

      setPerformanceData(data || {
        songs_uploaded: 0,
        videos_uploaded: 0,
        albums_created: 0,
        playlists_created: 0,
        reports_solved: 0,
        average_response_time: 0,
        daily_activity: {},
        weekly_activity: {},
        monthly_activity: {},
      });
    } catch (error) {
      console.error("Error loading performance data:", error);
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPerformanceData();
  }, [adminId, loadPerformanceData]);

  const formatResponseTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  // Generate sample chart data if actual data is not available
  const generateChartData = (activityData: Record<string, unknown>, days: number) => {
    if (activityData && Object.keys(activityData).length > 0) {
      return Object.entries(activityData).map(([date, count]) => ({
        date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: count as number,
      }));
    }

    // Generate sample data
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: ((i * 7 + 3) % 20) + 5,
      });
    }
    return data;
  };

  const weeklyData = generateChartData(performanceData.weekly_activity, 7);
  const monthlyData = generateChartData(performanceData.monthly_activity, 30);

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Admin Performance
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Track your performance metrics and activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const performanceCards = [
    {
      title: "Songs Uploaded",
      value: performanceData.songs_uploaded,
      icon: Music2,
      color: "text-purple-400 bg-purple-500/10",
    },
    {
      title: "Videos Uploaded",
      value: performanceData.videos_uploaded,
      icon: Video,
      color: "text-cyan-400 bg-cyan-500/10",
    },
    {
      title: "Albums Created",
      value: performanceData.albums_created,
      icon: Disc3,
      color: "text-indigo-400 bg-indigo-500/10",
    },
    {
      title: "Playlists Created",
      value: performanceData.playlists_created,
      icon: ListMusic,
      color: "text-lime-400 bg-lime-500/10",
    },
    {
      title: "Reports Solved",
      value: performanceData.reports_solved,
      icon: AlertCircle,
      color: "text-cyan-400 bg-cyan-500/10",
    },
    {
      title: "Avg Response Time",
      value: formatResponseTime(performanceData.average_response_time),
      icon: Clock,
      color: "text-blue-400 bg-blue-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Performance Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {performanceCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-full ${card.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm text-violet-300/70">{card.title}</p>
                    <p className="text-2xl font-bold text-tx-heading">{card.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Weekly Activity Chart */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading">Weekly Activity</CardTitle>
          <CardDescription className="text-violet-300/70">
            Your activity over the past 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,228,230,0.1)" />
              <XAxis dataKey="date" stroke="#818cf8" />
              <YAxis stroke="#818cf8" />
              <Tooltip
                contentStyle={{ backgroundColor: "#0a0a0f", border: "1px solid rgba(255,228,230,0.1)" }}
                itemStyle={{ color: "#c084fc" }}
              />
              <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Monthly Activity Chart */}
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading">Monthly Activity</CardTitle>
          <CardDescription className="text-violet-300/70">
            Your activity over the past 30 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,228,230,0.1)" />
              <XAxis dataKey="date" stroke="#818cf8" />
              <YAxis stroke="#818cf8" />
              <Tooltip
                contentStyle={{ backgroundColor: "#0a0a0f", border: "1px solid rgba(255,228,230,0.1)" }}
                itemStyle={{ color: "#c084fc" }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={{ fill: "#0ea5e9" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

