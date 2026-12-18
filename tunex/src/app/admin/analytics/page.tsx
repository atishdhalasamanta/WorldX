"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import {
  Play,
  TrendingUp,
  Monitor,
  Smartphone,
  Tablet,
  Database,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AreaChart,
  BarChart,
  PieChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Area,
  Bar,
  Pie,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminAuth } from "../components/AdminAuthGuard";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { AdminChartCard } from "../components/AdminChartCard";
import {
  getAnalyticsStreams,
  getAnalyticsTopSongs,
  getAnalyticsTopArtists,
  getAnalyticsDeviceStats,
  getAnalyticsCountries,
  getAnalyticsActiveUsers,
  getPlatformAnalyticsOverview,
} from "../actions/analytics";
import type { AnalyticsSummary } from "@/lib/services/analytics";

const timeRanges = [
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
  { value: "6m", label: "6m" },
  { value: "1y", label: "1y" },
];

const chartColors = ["#06b6d4", "#22d3ee", "#3b82f6", "#6366f1", "#8b5cf6"];
const deviceColors = ["#06b6d4", "#3b82f6", "#8b5cf6"];
const deviceIcons: Record<string, React.ElementType> = {
  Mobile: Smartphone,
  Desktop: Monitor,
  Tablet: Tablet,
};

interface TooltipEntry {
  color?: string;
  name?: string | number;
  value?: number | string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-violet-500/25 bg-[#17152e]/95 p-3 shadow-2xl backdrop-blur-xl">
        <p className="text-xs text-slate-400 font-mono mb-1">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm font-semibold font-mono" style={{ color: entry.color }}>
            {entry.name}: {entry.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

function ChartCard({ title, children, delay = 0, className }: { title: string; children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <AdminChartCard title={title} delay={delay} className={className}>
      {children}
    </AdminChartCard>
  );
}

function AnalyticsEmptyState({ label }: { label: string }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-cyan-500/20 bg-cyan-950/10 px-6 text-center">
      <Database className="size-5 text-cyan-400" aria-hidden="true" />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

function StatBadge({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-cyan-500/20 bg-cyan-950/20 px-3 py-1.5">
      <TrendingUp className="size-3.5 text-cyan-400" />
      <span className="text-xs font-semibold text-cyan-300">{value}</span>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  );
}

function StreamRow({
  index,
  title,
  artist,
  plays,
  coverUrl,
}: {
  index: number;
  title: string;
  artist: string;
  plays: number;
  coverUrl?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className="flex items-center gap-3 rounded-xl border border-cyan-500/15 bg-[#090b18] p-3 transition-all hover:border-cyan-500/30 hover:bg-[#04091d]"
    >
      {coverUrl ? (
        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-cyan-500/20">
          <SafeImage src={coverUrl} alt={title} fill sizes="40px" className="object-cover" />
        </div>
      ) : (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-xs font-bold text-cyan-300 border border-cyan-500/20">
          {index + 1}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-100">{title}</p>
        <p className="truncate text-xs text-slate-400">{artist}</p>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono">
        <Play className="size-3" />
        {plays.toLocaleString()} plays
      </div>
    </motion.div>
  );
}

function ArtistRow({
  index,
  name,
  plays,
  photoUrl,
}: {
  index: number;
  name: string;
  plays: number;
  photoUrl?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className="flex items-center gap-3 rounded-xl border border-cyan-500/15 bg-[#090b18] p-3 transition-all hover:border-cyan-500/30 hover:bg-[#04091d]"
    >
      <Avatar className="size-10 border border-cyan-500/20">
        {photoUrl ? (
          <SafeImage src={photoUrl} alt={name} fill sizes="40px" className="object-cover" />
        ) : (
          <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-blue-600 text-white text-sm font-bold">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-100">{name}</p>
        <p className="truncate text-xs text-slate-400">{plays.toLocaleString()} unique listeners</p>
      </div>
      <Badge variant="outline" className="bg-cyan-500/10 text-cyan-300 border-cyan-500/30 text-xs font-mono">
        #{index + 1}
      </Badge>
    </motion.div>
  );
}

function DeviceRow({ device, count, total, index }: { device: string; count: number; total: number; index: number }) {
  const Icon = deviceIcons[device] || Monitor;
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className="flex items-center gap-3 rounded-xl border border-cyan-500/15 bg-[#090b18] p-3 transition-all hover:border-cyan-500/30 hover:bg-[#04091d]"
    >
      <div className="grid size-10 place-items-center rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-cyan-400">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-200">{device}</p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.2 + index * 0.05 }}
            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
            style={{ width: `${Math.min(percentage, 100)}%`, transformOrigin: "left" }}
          />
        </div>
      </div>
      <span className="text-xs font-mono font-bold text-cyan-400">{percentage}%</span>
    </motion.div>
  );
}

function UserRow({ user, index }: { user: { name: string; email: string; avatar: string; streams: number }; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * index }}
      className="flex items-center gap-3 rounded-xl border border-cyan-500/15 bg-[#090b18] p-3 transition-all hover:border-cyan-500/30 hover:bg-[#04091d]"
    >
      <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-cyan-950/40 border border-cyan-500/20">
        <Avatar className="size-10">
          {user.avatar ? (
             <SafeImage src={user.avatar} alt={user.name} fill sizes="40px" />
          ) : (
            <AvatarFallback className="bg-gradient-to-br from-cyan-500 to-blue-600 text-white text-sm font-bold">
              {user.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          )}
        </Avatar>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-100">{user.name}</p>
        <p className="truncate text-xs text-slate-400 font-mono">{user.email}</p>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
        <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
        Online
      </div>
    </motion.div>
  );
}

export default function AdminAnalyticsPage() {
  useAdminAuth();
  const [timeRange, setTimeRange] = useState("7d");
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [streams, setStreams] = useState<{ date: string; streams: number }[]>([]);
  const [topSongs, setTopSongs] = useState<{ id?: string; title: string; artist: string; plays: number; cover_url?: string }[]>([]);
  const [topArtists, setTopArtists] = useState<{ name: string; plays: number; photo_url?: string }[]>([]);
  const [deviceStats, setDeviceStats] = useState<{ device: string; count: number }[]>([]);
  const [countries, setCountries] = useState<{ country: string; count: number }[]>([]);
  const [activeUsers, setActiveUsers] = useState<{ name: string; email: string; avatar: string; streams: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [overviewData, streamsData, songsData, artistsData, devicesData, countriesData, usersData] = await Promise.all([
          getPlatformAnalyticsOverview(timeRange),
          getAnalyticsStreams(timeRange),
          getAnalyticsTopSongs(),
          getAnalyticsTopArtists(),
          getAnalyticsDeviceStats(),
          getAnalyticsCountries(),
          getAnalyticsActiveUsers(5),
        ]);
        setSummary(overviewData);
        setStreams(
          overviewData?.streamsByDate?.some((point) => point.streams > 0)
            ? overviewData.streamsByDate
            : streamsData,
        );
        setTopSongs(overviewData?.topSongs?.length ? overviewData.topSongs : songsData);
        setTopArtists(overviewData?.topArtists?.length ? overviewData.topArtists : artistsData);
        setDeviceStats(devicesData);
        setCountries(countriesData);
        setActiveUsers(usersData);
      } catch (err) {
        console.error("Failed to load analytics data:", err);
        setError("Analytics could not be loaded. Please try again.");
      } finally {
        setLoading(false);
      }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
    // loadData deliberately uses the selected range from this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange]);

  const totalStreams = summary?.totalPlays || streams.reduce((sum, s) => sum + s.streams, 0);
  const deviceTotal = deviceStats.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Analytics"
        description="Monitor platform performance, legitimate stream events, and listener engagement"
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Analytics" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-[120px] border-cyan-500/20 bg-[#111A32] text-slate-100">
                <SelectValue placeholder="Range" />
              </SelectTrigger>
              <SelectContent className="border-cyan-500/25 bg-[#111A32] text-slate-200">
                {timeRanges.map((range) => (
                  <SelectItem key={range.value} value={range.value} className="text-slate-200 focus:bg-cyan-950/40 focus:text-cyan-300">
                    {range.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <StatBadge value={totalStreams.toLocaleString()} label="streams" />
            <StatBadge value={`${summary?.uniqueListeners ?? 0}`} label="listeners" />
            <StatBadge value={`${summary?.completionRate ?? 0}%`} label="completed" />
            <StatBadge value={`${summary?.skipRate ?? 0}%`} label="skip rate" />
          </div>
        }
      />

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadData()} className="border-rose-400/30 bg-transparent text-rose-100 hover:bg-rose-500/10 hover:text-rose-50">
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      )}

      <Tabs defaultValue="streams" className="space-y-6">
        <TabsList className="bg-[#111A32]/90 border border-cyan-500/20 p-1 rounded-xl">
          <TabsTrigger value="streams" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Streams
          </TabsTrigger>
          <TabsTrigger value="songs" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Top Songs
          </TabsTrigger>
          <TabsTrigger value="artists" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Top Artists
          </TabsTrigger>
          <TabsTrigger value="devices" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Devices
          </TabsTrigger>
          <TabsTrigger value="countries" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Countries
          </TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-cyan-500/15 data-[state=active]:text-cyan-300 data-[state=active]:shadow-sm text-slate-400 hover:text-slate-200 transition-colors">
            Active Users
          </TabsTrigger>
        </TabsList>

        <TabsContent value="streams" className="space-y-6">
          <ChartCard title="Total Streams Over Time" delay={0.2}>
            {loading ? (
              <div className="h-[300px] w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
            ) : streams.length === 0 ? (
              <AnalyticsEmptyState label="No stream events have been recorded for this period." />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={streams}>
                  <defs>
                    <linearGradient id="streamGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,228,230,0.05)" />
                  <XAxis dataKey="date" stroke="#818cf8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#818cf8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="streams"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    fill="url(#streamGradient)"
                    name="Streams"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </TabsContent>

        <TabsContent value="songs" className="space-y-6">
          <ChartCard title="Top Songs by Plays" delay={0.2}>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : topSongs.length === 0 ? (
              <AnalyticsEmptyState label="No published songs have playback data yet." />
            ) : (
              <div className="space-y-3">
                {topSongs.map((song, index) => (
                  <StreamRow
                    key={index}
                    index={index}
                    title={song.title}
                    artist={song.artist}
                    plays={song.plays}
                    coverUrl={song.cover_url}
                  />
                ))}
              </div>
            )}
          </ChartCard>
        </TabsContent>

        <TabsContent value="artists" className="space-y-6">
          <ChartCard title="Top Artists by Plays" delay={0.2}>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : topArtists.length === 0 ? (
              <AnalyticsEmptyState label="No artist playback data is available yet." />
            ) : (
              <div className="space-y-3">
                {topArtists.map((artist, index) => (
                  <ArtistRow
                    key={index}
                    index={index}
                    name={artist.name}
                    plays={artist.plays}
                    photoUrl={artist.photo_url}
                  />
                ))}
              </div>
            )}
          </ChartCard>
        </TabsContent>

        <TabsContent value="devices" className="space-y-6">
          <ChartCard title="Device Statistics" delay={0.2}>
            {loading ? (
              <div className="h-[300px] w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
            ) : deviceStats.length === 0 ? (
              <AnalyticsEmptyState label="No device activity has been recorded yet." />
            ) : (
              <div className="flex flex-col items-center gap-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={deviceStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="count"
                      nameKey="device"
                      stroke="none"
                    >
                      {deviceStats.map((_, index) => (
                        <Cell key={index} fill={deviceColors[index % deviceColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
                    {deviceStats.map((device, index) => (
                    <DeviceRow key={device.device} device={device.device} count={device.count} total={deviceTotal} index={index} />
                  ))}
                </div>
              </div>
            )}
          </ChartCard>
        </TabsContent>

        <TabsContent value="countries" className="space-y-6">
          <ChartCard title="Country Statistics" delay={0.2}>
            {loading ? (
              <div className="h-[300px] w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
            ) : countries.length === 0 ? (
              <AnalyticsEmptyState label="No country activity has been recorded yet." />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={countries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,228,230,0.05)" />
                  <XAxis dataKey="country" stroke="#818cf8" fontSize={12} tickLine={false} axisLine={false} angle={-15} textAnchor="end" height={60} />
                  <YAxis stroke="#818cf8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Listeners">
                    {countries.map((_, index) => (
                      <Cell key={index} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <ChartCard title="Most Active Users" delay={0.2}>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 w-full bg-[#8b5cf6]/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : activeUsers.length === 0 ? (
              <AnalyticsEmptyState label="There are no active users right now." />
            ) : (
              <div className="space-y-3">
                {activeUsers.map((user, index) => (
                  <UserRow key={index} user={user} index={index} />
                ))}
              </div>
            )}
          </ChartCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}

