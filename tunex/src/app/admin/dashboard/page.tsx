"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { useRouter } from "next/navigation";
import {
  Users,
  UserCheck,
  Music2,
  Mic2,
  Film,
  Heart,
  HardDrive,
  RefreshCw,
  Activity,
  Globe,
  Database,
  CircleCheck,
  TriangleAlert,
  CircleX,
  ArrowUpRight,
  AlertCircle,
  ListMusic,
  Server,
  ChevronRight,
  Clock,
  CalendarIcon,
  PartyPopper,
  Sparkles,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/Logo";
import { useAdminAuth } from "../components/AdminAuthGuard";
import {
  getDashboardCounts,
  getDashboardCharts,
  getRecentActivity,
  getRecentUsers,
  getSystemHealth,
  getDashboardCalendarStats,
} from "../actions/dashboard";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TooltipEntry {
  color?: string;
  name?: string | number;
  value?: string | number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-violet-500/25 bg-[#17152e] p-3 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <p className="text-[10px] text-violet-400/70 uppercase tracking-wider mb-1.5">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm font-semibold" style={{ color: entry.color }}>
            {entry.name}: {entry.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

function HealthStatusIcon({ status }: { status: string | undefined }) {
  if (status === "online") return <CircleCheck className="size-4 text-emerald-400 shrink-0" />;
  if (status === "degraded") return <TriangleAlert className="size-4 text-amber-400 shrink-0" />;
  if (status === "offline") return <CircleX className="size-4 text-red-400 shrink-0" />;
  return <CircleCheck className="size-4 text-violet-400/40 shrink-0" />;
}

function HealthStatusText({ status }: { status: string | undefined }) {
  if (status === "online") return <span className="text-emerald-400 text-xs font-medium">Online</span>;
  if (status === "degraded") return <span className="text-amber-400 text-xs font-medium">Degraded</span>;
  if (status === "offline") return <span className="text-red-400 text-xs font-medium">Offline</span>;
  return <span className="text-violet-400/50 text-xs">Checking...</span>;
}

/* ------------------------------------------------------------------ */
/*  Count-up animation hook                                           */
/* ------------------------------------------------------------------ */

function useCountUp(target: number): number {
  return target;
}

/* ------------------------------------------------------------------ */
/*  KPI Card component                                                */
/* ------------------------------------------------------------------ */

interface KPICardProps {
  title: string;
  value: number | string;
  icon: React.ElementType;
  gradient: string;
  iconColor: string;
  onClick?: () => void;
  delay?: number;
}

function KPICard({ title, value, icon: Icon, gradient, iconColor, onClick, delay = 0 }: KPICardProps) {
  const numericValue = typeof value === "number" ? value : 0;
  const displayValue = useCountUp(numericValue);
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.5, delay }}
      whileHover={{ y: -3, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card
        onClick={onClick}
        className={cn(
          "group relative overflow-hidden cursor-pointer",
          "border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl",
          "transition-all duration-300 hover:border-violet-500/25 hover:bg-[#17152e]/80",
          "hover:shadow-[0_0_30px_rgba(139,92,246,0.06)]",
          onClick && "hover:border-violet-500/30"
        )}
      >
        {/* Hover gradient */}
        <div
          className={cn(
            "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none",
            gradient
          )}
        />

        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-violet-400/60 mb-1.5">
                {title}
              </p>
              <p className="text-[22px] font-bold text-tx-primary tracking-tight leading-none">
                {typeof displayValue === "number" ? displayValue.toLocaleString() : displayValue}
              </p>
            </div>
            <div
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-xl",
                "bg-gradient-to-br shadow-lg transition-transform duration-300 group-hover:scale-110",
                gradient
              )}
            >
              <Icon className={cn("size-[18px]", iconColor)} />
            </div>
          </div>
        </CardContent>

        {/* Bottom glow line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Dashboard Page                                                */
/* ------------------------------------------------------------------ */

export default function AdminDashboardPage() {
  const { session, admin } = useAdminAuth();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion() ?? false;

  const [counts, setCounts] = useState<Awaited<ReturnType<typeof getDashboardCounts>> | null>(null);
  const [charts, setCharts] = useState<Awaited<ReturnType<typeof getDashboardCharts>> | null>(null);
  const [recentActivity, setRecentActivity] = useState<Awaited<ReturnType<typeof getRecentActivity>> | null>(null);
  const [recentUsers, setRecentUsers] = useState<Awaited<ReturnType<typeof getRecentUsers>> | null>(null);
  const [systemHealth, setSystemHealth] = useState<Awaited<ReturnType<typeof getSystemHealth>> | null>(null);
  const [calendarStats, setCalendarStats] = useState<Awaited<ReturnType<typeof getDashboardCalendarStats>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState("7d");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const loadDataRef = useRef<(() => void) | null>(null);

  const pageTransition = shouldReduceMotion ? { duration: 0 } : { duration: 0.5 };
  const pageInitial = shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 };

  /* ── Redirect if not fully verified ── */
  useEffect(() => {
    if (session && session.authMethod !== "google" && (!session.secret_verified || !session.first_login_completed)) {
      router.replace("/admin/verify-secret");
    }
  }, [session, router]);

  /* ── Load dashboard data ── */
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setError(null);
        setLoading(true);
        const [countsData, chartsData, activityData, usersData, healthData, calendarStatsData] = await Promise.all([
          getDashboardCounts(),
          getDashboardCharts(timeRange),
          getRecentActivity(),
          getRecentUsers(),
          getSystemHealth(),
          getDashboardCalendarStats(),
        ]);
        if (isMounted) {
          setCounts(countsData);
          setCharts(chartsData);
          setRecentActivity(activityData);
          setRecentUsers(usersData);
          setSystemHealth(healthData);
          setCalendarStats(calendarStatsData);
          setLastUpdated(new Date());
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard data");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDataRef.current = loadData;
    loadData();
    const interval = setInterval(() => loadData(), 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [timeRange]);

  const handleRefresh = useCallback(() => {
    loadDataRef.current?.();
  }, []);

  const handleRetry = useCallback(() => {
    loadDataRef.current?.();
  }, []);

  /* ── Derived values ── */
  const adminFirstName = admin?.name?.split(" ")[0] || "Admin";

  const lastLogin = session?.last_login_at
    ? new Date(session.last_login_at).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "First login";

  const formattedLastUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "Loading...";

  const overallStatus = useMemo(() => {
    if (!systemHealth) return "checking";
    if (systemHealth.supabase === "offline" || systemHealth.database === "offline" || systemHealth.storage === "offline") return "offline";
    if (systemHealth.supabase === "degraded" || systemHealth.database === "degraded" || systemHealth.storage === "degraded") return "degraded";
    return "online";
  }, [systemHealth]);
  const kpiCards: Array<{
    title: string;
    value: number | string;
    icon: React.ElementType;
    gradient: string;
    iconColor: string;
    onClick?: () => void;
  }> = [
    { title: "Total Users", value: counts?.totalUsers ?? 0, icon: Users, gradient: "from-blue-500/30 to-cyan-500/30", iconColor: "text-blue-300", onClick: () => router.push("/admin/users") },
    { title: "Active Users", value: counts?.activeUsers ?? 0, icon: UserCheck, gradient: "from-cyan-500/30 to-teal-500/30", iconColor: "text-cyan-300", onClick: () => router.push("/admin/users?filter=active") },
    { title: "Total Songs", value: counts?.totalSongs ?? 0, icon: Music2, gradient: "from-indigo-500/30 to-cyan-500/30", iconColor: "text-cyan-300", onClick: () => router.push("/admin/songs") },
    { title: "Total Artists", value: counts?.totalArtists ?? 0, icon: Mic2, gradient: "from-purple-500/30 to-indigo-500/30", iconColor: "text-purple-300", onClick: () => router.push("/admin/artists") },
    { title: "Total Playlists", value: counts?.totalPlaylists ?? 0, icon: ListMusic, gradient: "from-cyan-500/30 to-blue-500/30", iconColor: "text-cyan-300", onClick: () => router.push("/admin/playlists") },
    { title: "Movie Songs", value: counts?.totalMovieSongs ?? 0, icon: Film, gradient: "from-cyan-500/30 to-blue-500/30", iconColor: "text-cyan-300", onClick: () => router.push("/admin/movie-songs") },
    { title: "Total Likes", value: counts?.totalLikes ?? 0, icon: Heart, gradient: "from-pink-500/30 to-rose-500/30", iconColor: "text-pink-300", onClick: () => router.push("/admin/analytics") },
    { title: "Storage Used", value: counts?.storageUsed ?? "0 B", icon: HardDrive, gradient: "from-amber-500/30 to-orange-500/30", iconColor: "text-amber-300", onClick: () => router.push("/admin/storage") },
  ];

  /* ── Quick Actions ── */
  const quickActions = [
    { title: "AI Studio", description: "Audio intelligence & smart curation", icon: Sparkles, gradient: "from-cyan-500/20 to-violet-500/20", iconColor: "text-cyan-400", href: "/admin/ai" },
    { title: "Upload Song", description: "Add new master track", icon: Music2, gradient: "from-cyan-500/20 to-blue-500/20", iconColor: "text-cyan-400", href: "/admin/upload-song" },
    { title: "Songs Studio", description: "Manage song catalogue", icon: Music2, gradient: "from-violet-500/20 to-purple-500/20", iconColor: "text-violet-400", href: "/admin/songs" },
    { title: "Create Playlist", description: "Build a new playlist", icon: ListMusic, gradient: "from-cyan-500/20 to-violet-500/20", iconColor: "text-cyan-400", href: "/admin/playlists" },
    { title: "Add Artist", description: "Register new artist", icon: Mic2, gradient: "from-indigo-500/20 to-violet-500/20", iconColor: "text-indigo-400", href: "/admin/artists" },
    { title: "Movie Songs", description: "Manage soundtrack releases", icon: Film, gradient: "from-cyan-500/20 to-blue-500/20", iconColor: "text-cyan-400", href: "/admin/movie-songs" },
    { title: "Manage Users", description: "View and moderate users", icon: Users, gradient: "from-blue-500/20 to-cyan-500/20", iconColor: "text-blue-400", href: "/admin/users" },
    { title: "Telemetry", description: "Platform live analytics", icon: Activity, gradient: "from-violet-500/20 to-purple-500/20", iconColor: "text-violet-400", href: "/admin/analytics" },
    { title: "Activity Logs", description: "System audit logs", icon: ListMusic, gradient: "from-amber-500/20 to-orange-500/20", iconColor: "text-amber-400", href: "/admin/activity-logs" },
  ];

  /* ── Health Items ── */
  const healthItems = [
    { label: "Supabase", status: systemHealth?.supabase, icon: Globe },
    { label: "Database", status: systemHealth?.database, icon: Database },
    { label: "Storage", status: systemHealth?.storage, icon: HardDrive },
    { label: "API", status: systemHealth?.api, icon: Server },
  ];

  /* ══════════════════════════════════════════════════════════════════ */
  /*  RENDER                                                           */
  /* ══════════════════════════════════════════════════════════════════ */

  return (
    <div className="relative space-y-6">
      {/* Ambient grid background */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: `
            linear-gradient(rgba(139,92,246,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139,92,246,0.03) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at 30% 20%, black 20%, transparent 60%)",
          WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, black 20%, transparent 60%)",
        }}
      />

      {/* ── Welcome Section ───────────────────── */}
        <motion.div
          initial={pageInitial}
          animate={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
          transition={pageTransition}
          className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-[#17152e] via-[#111A32] to-[#090b18] backdrop-blur-xl p-5 sm:p-6 shadow-xl"
        >
          {/* Subtle ambient lighting */}
          <div
            className="absolute -top-24 -right-24 size-64 rounded-full opacity-20 pointer-events-none"
            style={{
              background: "radial-gradient(circle, rgba(6,182,212,0.4) 0%, transparent 70%)",
            }}
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-20 -left-20 size-56 rounded-full opacity-15 pointer-events-none"
            style={{
              background: "radial-gradient(circle, rgba(139,92,246,0.3) 0%, transparent 70%)",
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-[#17152e] via-[#111A32] to-[#090b18] border border-cyan-500/30 shadow-lg shadow-cyan-900/30 p-1">
                  <Logo variant="icon" size={36} glow alt="TuneX Logo" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-slate-100">
                      Studio Command &bull; {adminFirstName}
                    </h2>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      Live Stream Telemetry
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Real-time platform activity, catalogue assets, and streaming infrastructure status.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Status Pill */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-cyan-500/20 bg-[#17152e]/70 text-xs">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    overallStatus === "online" && "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]",
                    overallStatus === "degraded" && "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]",
                    overallStatus === "offline" && "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]",
                    overallStatus === "checking" && "bg-cyan-400 animate-pulse"
                  )}
                />
                <span className="text-slate-300 font-medium capitalize">
                  {overallStatus === "checking" ? "Checking systems..." : `Systems ${overallStatus}`}
                </span>
                <span className="text-slate-500">&bull;</span>
                <span className="text-[11px] text-cyan-300/80 font-mono">
                  {formattedLastUpdated}
                </span>
              </div>

              {/* Refresh Action Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={loading}
                className="h-9 px-3 gap-1.5 rounded-xl border-cyan-500/25 bg-[#17152e]/70 text-cyan-300 hover:text-cyan-100 hover:bg-cyan-500/15 transition-all text-xs"
              >
                <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
                <span>Sync Now</span>
              </Button>
            </div>
          </div>
        </motion.div>

        {/* ── Error Alert ───────────────────────── */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4"
          >
            <Alert className="border-red-500/25 bg-red-500/[0.07] backdrop-blur-xl">
              <AlertCircle className="size-4 text-red-400 shrink-0" />
              <AlertTitle className="text-sm font-medium text-red-400">
                Unable to load dashboard
              </AlertTitle>
              <AlertDescription className="text-xs text-red-300/80 flex items-center justify-between gap-3">
                <span className="truncate">{error}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRetry}
                  className="h-7 shrink-0 text-red-300 hover:text-red-100"
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* ── Status Bar ────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-violet-400/50"
        >
          <div className="flex items-center gap-1.5">
            <span className={cn(
              "h-2 w-2 rounded-full transition-colors duration-300",
              overallStatus === "online" && "bg-emerald-400 animate-pulse",
              overallStatus === "degraded" && "bg-amber-400 animate-pulse",
              overallStatus === "offline" && "bg-red-400",
              overallStatus === "checking" && "bg-violet-400/30"
            )} />
            <span className="capitalize">
              {overallStatus === "checking" ? "Checking system..." : `System ${overallStatus}`}
            </span>
          </div>
          <span className="hidden sm:inline text-violet-500/20">|</span>
          <span>Last updated: {formattedLastUpdated}</span>
          <span className="hidden sm:inline text-violet-500/20">|</span>
          <span>Last login: {lastLogin}</span>
        </motion.div>

        {/* ── Calendar Section ──────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-5 grid gap-4 lg:grid-cols-2"
        >
          <CalendarBanner />
          <CalendarPreview />
        </motion.div>

        {/* ── Working Days Summary ───────────────── */}
        {calendarStats?.success && calendarStats.data && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-4"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-violet-300/80 uppercase tracking-[0.12em]">
                This Month
              </h2>
              <Badge variant="secondary" className="bg-cyan-500/20 text-cyan-400">
                {calendarStats.data.workingDayPercentage}% working days
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="grid size-8 place-items-center rounded-lg bg-cyan-500/20">
                      <CalendarIcon className="size-4 text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-violet-400/60">Working Days</p>
                      <p className="text-xl font-bold text-tx-heading">{calendarStats.data.workingDays}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="grid size-8 place-items-center rounded-lg bg-rose-500/20">
                      <span className="text-xs font-bold text-rose-400">W</span>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-violet-400/60">Weekend Off</p>
                      <p className="text-xl font-bold text-tx-heading">
                        {calendarStats.data.totalDays - calendarStats.data.workingDays - calendarStats.data.holidays - calendarStats.data.halfDays - calendarStats.data.companyEvents}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="grid size-8 place-items-center rounded-lg bg-emerald-500/20">
                      <PartyPopper className="size-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-violet-400/60">Office Holidays</p>
                      <p className="text-xl font-bold text-tx-heading">{calendarStats.data.holidays}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-violet-500/20 bg-[#111A32]/80 backdrop-blur-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="grid size-8 place-items-center rounded-lg bg-amber-500/20">
                      <Clock className="size-4 text-amber-400" />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-violet-400/60">Today</p>
                      <p className="text-sm font-bold text-tx-primary capitalize">
                        {calendarStats.data.todayStatus === "working" ? "Working Day" : calendarStats.data.todayStatus === "holiday" ? "Office Holiday" : calendarStats.data.todayStatus === "half_day" ? "Half Day" : calendarStats.data.todayStatus === "weekend_off" ? "Weekend Off" : "Company Event"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}

        {/* ── KPI Grid ──────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-5"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-violet-300/80 uppercase tracking-[0.12em]">
              Platform Overview
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {kpiCards.map((stat, index) => (
              <KPICard key={stat.title} {...stat} delay={0.2 + index * 0.04} />
            ))}
          </div>
        </motion.div>

        {/* ── Analytics Section ─────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-sm font-semibold text-violet-300/80 uppercase tracking-[0.12em]">
              Analytics
            </h2>
            <div className="flex items-center gap-1 rounded-xl border border-violet-500/15 bg-violet-950/20 p-1">
              {[
                { value: "7d", label: "7 Days" },
                { value: "30d", label: "30 Days" },
                { value: "90d", label: "90 Days" },
                { value: "all", label: "All Time" },
              ].map((range) => (
                <Button
                  key={range.value}
                  variant="ghost"
                  size="sm"
                  onClick={() => setTimeRange(range.value)}
                  className={cn(
                    "h-7 rounded-lg px-2.5 text-[11px] font-medium transition-all duration-200",
                    timeRange === range.value
                      ? "bg-violet-500/20 text-violet-200 shadow-sm shadow-violet-500/5"
                      : "text-violet-400/50 hover:text-violet-200 hover:bg-violet-500/8"
                  )}
                >
                  {range.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Streams chart */}
            <AnalyticsCard title="Streams Over Time" delay={0.35}>
              {loading ? (
                <Skeleton className="h-[240px] w-full bg-violet-500/8 rounded-xl" />
              ) : charts?.dailyStreams && charts.dailyStreams.length > 0 ? (
                <ResponsiveContainer width="100%" height={240} minHeight={240}>
                  <AreaChart data={charts.dailyStreams}>
                    <defs>
                      <linearGradient id="streamGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.06)" />
                    <XAxis dataKey="date" stroke="#8B5CF6" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8B5CF6" fontSize={10} tickLine={false} axisLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="streams"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fill="url(#streamGradient)"
                      name="Streams"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={Music2} message="No stream data available" />
              )}
            </AnalyticsCard>

            {/* User registrations chart */}
            <AnalyticsCard title="User Registrations" delay={0.4}>
              {loading ? (
                <Skeleton className="h-[240px] w-full bg-violet-500/8 rounded-xl" />
              ) : charts?.monthlyUsers && charts.monthlyUsers.length > 0 ? (
                <ResponsiveContainer width="100%" height={240} minHeight={240}>
                  <BarChart data={charts.monthlyUsers}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.06)" />
                    <XAxis dataKey="month" stroke="#8B5CF6" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8B5CF6" fontSize={10} tickLine={false} axisLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar dataKey="users" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="New Users" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={Users} message="No registration data available" />
              )}
            </AnalyticsCard>
          </div>
        </motion.div>

        {/* ── User Overview + Music Overview ─────── */}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {/* User Overview */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
          >
            <Card className="h-full border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
                    User Overview
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/admin/users")}
                    className="h-7 text-[11px] text-violet-400/50 hover:text-violet-200"
                  >
                    View All <ArrowUpRight className="ml-1 size-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full bg-violet-500/8 rounded-xl" />
                    ))}
                  </div>
                ) : recentUsers && recentUsers.length > 0 ? (
                  <div className="space-y-2">
                    {recentUsers.slice(0, 5).map((user, index) => (
                      <motion.div
                        key={user.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + index * 0.04 }}
                        className="flex items-center gap-3 rounded-xl border border-violet-500/10 bg-violet-500/[0.03] p-2.5 transition-all hover:bg-violet-500/[0.06]"
                      >
                        <Avatar className="size-9 shrink-0 ring-1 ring-violet-500/15">
                          {user.avatar ? (
                            <SafeImage fill src={user.avatar} alt={user.name} className="object-cover" sizes="36px" />
                          ) : (
                            <AvatarFallback className="bg-gradient-to-br from-violet-600 to-indigo-600 text-tx-primary text-xs font-bold">
                              {user.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          )}
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-tx-primary">{user.name}</p>
                          <p className="truncate text-[10px] text-violet-400/50">{user.email}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            user.is_online ? "bg-emerald-400" : "bg-violet-500/30"
                          )} />
                          <span className="text-[10px] text-violet-400/50 capitalize">{user.status || "active"}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={Users} message="No users found" />
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Music Overview */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <Card className="h-full border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
                    Music Overview
                  </CardTitle>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push("/admin/music")}
                      className="h-7 text-[11px] text-violet-400/50 hover:text-violet-200"
                    >
                      Songs <ArrowUpRight className="ml-1 size-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push("/admin/artists")}
                      className="h-7 text-[11px] text-violet-400/50 hover:text-violet-200"
                    >
                      Artists <ArrowUpRight className="ml-1 size-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full bg-violet-500/8 rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {charts?.mostPlayedSongs && charts.mostPlayedSongs.length > 0 && (
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-violet-400/40 mb-2">
                          Most Played Songs
                        </p>
                        <div className="space-y-2">
                          {charts.mostPlayedSongs.slice(0, 3).map((song, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.6 + index * 0.04 }}
                              className="flex items-center gap-2.5 rounded-xl border border-violet-500/10 bg-violet-500/[0.03] p-2 transition-all hover:bg-violet-500/[0.06]"
                            >
                              <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-[10px] font-bold text-violet-300">
                                {index + 1}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium text-tx-heading">{song.title}</p>
                                <p className="truncate text-[10px] text-violet-400/50">{song.artist}</p>
                              </div>
                              <span className="text-[10px] text-violet-400/50 shrink-0">
                                {song.plays.toLocaleString()} plays
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                    {charts?.topArtists && charts.topArtists.length > 0 && (
                      <div className={charts?.mostPlayedSongs && charts.mostPlayedSongs.length > 0 ? "pt-3 border-t border-violet-500/10" : ""}>
                        <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-violet-400/40 mb-2">
                          Top Artists
                        </p>
                        <div className="space-y-2">
                          {charts.topArtists.slice(0, 3).map((artist, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.65 + index * 0.04 }}
                              className="flex items-center gap-2.5 rounded-xl border border-violet-500/10 bg-violet-500/[0.03] p-2 transition-all hover:bg-violet-500/[0.06]"
                            >
                              <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-[10px] font-bold text-indigo-300">
                                {index + 1}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium text-tx-metadata">{artist.name}</p>
                              </div>
                              <span className="text-[10px] text-violet-400/50 shrink-0">
                                {artist.plays.toLocaleString()} plays
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                    {!charts?.mostPlayedSongs?.length && !charts?.topArtists?.length && (
                      <EmptyState icon={Music2} message="No music data available" />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── Recent Activity + System Health ────── */}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {/* Recent Activity */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="h-full border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
                    Recent Activity
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/admin/activity-logs")}
                    className="h-7 text-[11px] text-violet-400/50 hover:text-violet-200"
                  >
                    View All <ArrowUpRight className="ml-1 size-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-9 w-full bg-violet-500/8 rounded-lg" />
                    ))}
                  </div>
                ) : recentActivity && recentActivity.length > 0 ? (
                  <div className="relative space-y-0">
                    <div className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-violet-500/20 via-violet-500/8 to-transparent" />
                    {recentActivity.slice(0, 6).map((activity, index) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.65 + index * 0.04 }}
                        className="relative flex gap-3 py-2"
                      >
                        <div className="relative z-10 mt-1 size-2 shrink-0 rounded-full bg-violet-400 ring-4 ring-[#111A32]" />
                        <div className="min-w-0 flex-1 pb-2">
                          <p className="text-xs text-tx-primary truncate">{activity.action}</p>
                          <p className="text-[10px] text-violet-400/50 truncate">{activity.entity}</p>
                          <p className="text-[10px] text-violet-400/30 mt-0.5">
                            {formatRelativeTime(activity.timestamp)}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={Activity} message="No recent activity" />
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* System Health */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
          >
            <Card className="h-full border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
                  System Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-11 w-full bg-violet-500/8 rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {healthItems.map((item, index) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 + index * 0.04 }}
                        className="flex items-center justify-between rounded-xl border border-violet-500/10 bg-violet-500/[0.03] p-3 transition-all hover:bg-violet-500/[0.05]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="grid size-8 place-items-center rounded-lg bg-violet-500/10">
                            <item.icon className="size-4 text-violet-400/70" />
                          </div>
                          <span className="text-xs font-medium text-tx-primary">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <HealthStatusText status={item.status} />
                          <HealthStatusIcon status={item.status} />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── Quick Actions ─────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mt-6 space-y-3"
        >
          <h2 className="text-sm font-semibold text-violet-300/80 uppercase tracking-[0.12em]">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
            {quickActions.map((action, index) => (
              <motion.button
                key={action.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75 + index * 0.03 }}
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push(action.href)}
                className="flex flex-col items-start gap-2.5 rounded-xl border border-violet-500/10 bg-[#111A32]/60 p-4 text-left transition-all duration-300 hover:border-violet-500/25 hover:bg-[#17152e]/80 group backdrop-blur-xl"
              >
                <div className={cn(
                  "grid size-10 place-items-center rounded-xl bg-gradient-to-br shadow-lg transition-transform duration-300 group-hover:scale-110",
                  action.gradient
                )}>
                  <action.icon className={cn("size-5", action.iconColor)} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-tx-heading">{action.title}</p>
                  <p className="text-[10px] text-violet-400/50">{action.description}</p>
                </div>
                <ChevronRight className="ml-auto size-3.5 text-violet-500/20 group-hover:text-violet-400/60 transition-colors" />
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

function AnalyticsCard({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.5, delay }}
    >
      <Card className="border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-400/70">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </motion.div>
  );
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="grid size-12 place-items-center rounded-xl bg-violet-500/8 mb-3">
        <Icon className="w-5 h-5 text-violet-400/30" />
      </div>
      <p className="text-xs text-violet-400/40">{message}</p>
    </div>
  );
}

function CalendarBanner() {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/calendar/work-status", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (!cancelled && result?.success) {
          setStatus(result.status);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <Card className="border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full bg-violet-500/8" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-32 bg-violet-500/8" />
              <Skeleton className="h-3 w-48 bg-violet-500/8" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isWorking = !status || status === "working";

  return (
    <Card className={cn(
      "border backdrop-blur-xl",
      isWorking
        ? "border-violet-500/15 bg-[#111A32]/60"
        : status === "holiday"
          ? "border-emerald-500/15 bg-emerald-500/[0.04]"
          : status === "weekend_off"
            ? "border-rose-500/15 bg-rose-500/[0.04]"
            : "border-amber-500/15 bg-amber-500/[0.04]"
    )}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "grid size-10 place-items-center rounded-full",
            isWorking ? "bg-cyan-500/15" : status === "holiday" ? "bg-emerald-500/15" : status === "weekend_off" ? "bg-rose-500/15" : "bg-amber-500/15"
          )}>
            <Clock className={cn("w-5 h-5", isWorking ? "text-cyan-400" : status === "holiday" ? "text-emerald-400" : status === "weekend_off" ? "text-rose-400" : "text-amber-400")} />
          </div>
          <div>
            <p className={cn("text-sm font-medium", isWorking ? "text-tx-primary" : status === "holiday" ? "text-emerald-300" : status === "weekend_off" ? "text-rose-300" : "text-amber-300")}>
              {isWorking ? "Working Day" : status === "holiday" ? "Office Holiday" : status === "weekend_off" ? "Weekend Off" : status === "half_day" ? "Half Day" : "Company Event"}
            </p>
            <p className="text-xs text-violet-400/60">
              {isWorking ? "Today is a regular company working day." : status === "weekend_off" ? "Weekend off — office closed." : "Check calendar for details."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CalendarPreview() {
  // Reuse the existing CalendarPreview component
  // For now, return a placeholder that references the existing component
  // We'll dynamically import it to avoid adding another client component
  const [Component, setComponent] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    import("./components/CalendarPreview").then((mod) => {
      setComponent(() => mod.default);
    });
  }, []);

  if (!Component) {
    return (
      <Card className="border-violet-500/15 bg-[#111A32]/60 backdrop-blur-xl">
        <CardContent className="p-4">
          <Skeleton className="h-[200px] w-full bg-violet-500/8 rounded-xl" />
        </CardContent>
      </Card>
    );
  }

  return <Component />;
}
