"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Calendar,
  User,
  LogIn,
  LogOut,
  UserCheck,
  UserX,
  Music,
  Film,
  List,
  Settings,
  Shield,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Globe,
  Monitor,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { cn } from "@/lib/utils";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { supabase } from "@/lib/supabase/client";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface AdminAccount {
  full_name: string | null;
  email: string | null;
  role: string | null;
}

interface ActivityRecord {
  id: string;
  admin_id: string;
  activity_type: string;
  activity_description: string | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  admin_accounts: AdminAccount | null;
}

interface ActivityStats {
  totalEvents: number;
  todayEvents: number;
  activeAdmins: number;
  recentActions: number;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AdminFilter {
  id: string;
  full_name: string | null;
  email: string | null;
}

interface ApiResponse {
  success: boolean;
  data: ActivityRecord[];
  pagination: PaginationInfo;
  stats: ActivityStats;
  filters: {
    activityTypes: string[];
    admins: AdminFilter[];
  };
  error?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Activity configuration
// ─────────────────────────────────────────────────────────────────────────────

const activityTypeConfig: Record<
  string,
  {
    label: string;
    icon: React.ElementType;
    color: string;
    bg: string;
  }
> = {
  login: {
    label: "Login",
    icon: LogIn,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  logout: {
    label: "Logout",
    icon: LogOut,
    color: "text-violet-300/70",
    bg: "bg-violet-950/30 border-violet-500/20",
  },

  account_approved: {
    label: "Admin Approved",
    icon: UserCheck,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/20",
  },

  account_rejected: {
    label: "Admin Rejected",
    icon: UserX,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  song_uploaded: {
    label: "Song Uploaded",
    icon: Music,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
  },

  song_updated: {
    label: "Song Updated",
    icon: Music,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  song_deleted: {
    label: "Song Deleted",
    icon: Music,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  movie_created: {
    label: "Movie Song Created",
    icon: Film,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
  },

  movie_updated: {
    label: "Movie Song Updated",
    icon: Film,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  movie_deleted: {
    label: "Movie Song Deleted",
    icon: Film,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  playlist_created: {
    label: "Playlist Created",
    icon: List,
    color: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
  },

  settings_changed: {
    label: "Settings Changed",
    icon: Settings,
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },

  password_change: {
    label: "Password Changed",
    icon: Shield,
    color: "text-violet-400",
    bg: "bg-violet-500/10 border-violet-500/20",
  },

  secret_code_change: {
    label: "Secret Code Changed",
    icon: Shield,
    color: "text-violet-400",
    bg: "bg-violet-500/10 border-violet-500/20",
  },
};

function getActivityConfig(type: string) {
  return (
    activityTypeConfig[type] || {
      label: type
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      icon: Activity,
      color: "text-violet-300/70",
      bg: "bg-violet-950/30 border-violet-500/20",
    }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Date helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const now = Date.now();
  const diff = Math.floor((now - date.getTime()) / 1000);

  if (diff < 0) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;

  return `${Math.floor(diff / 86400)}d ago`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Summary Card
// ─────────────────────────────────────────────────────────────────────────────

interface SummaryCardProps {
  title: string;
  value: number | string;
  icon: React.ElementType;
  gradient: string;
  loading: boolean;
  delay: number;
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  gradient,
  loading,
  delay,
}: SummaryCardProps) {
  const displayValue =
    typeof value === "number" ? value.toLocaleString() : value;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay,
        duration: 0.4,
        ease: "easeOut",
      }}
      className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] p-5 backdrop-blur-sm"
    >
      <div
        className={cn(
          "absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl",
          gradient,
          "opacity-10"
        )}
      />

      <div className="relative flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-widest text-violet-300/50">
            {title}
          </p>

          {loading ? (
            <Skeleton className="h-8 w-20 bg-violet-950/30" />
          ) : (
            <p className="text-3xl font-bold text-tx-heading">{displayValue}</p>
          )}
        </div>

        <div
          className={cn(
            "grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br shadow-lg",
            gradient
          )}
        >
          <Icon className="h-5 w-5 text-tx-primary" />
        </div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function AdminActivityPage() {
  const [data, setData] = useState<ActivityRecord[]>([]);

  const [stats, setStats] = useState<ActivityStats>({
    totalEvents: 0,
    todayEvents: 0,
    activeAdmins: 0,
    recentActions: 0,
  });

  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 1,
  });

  const [activityTypes, setActivityTypes] = useState<string[]>([]);
  const [adminsList, setAdminsList] = useState<AdminFilter[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [adminFilter, setAdminFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);

  // ───────────────────────────────────────────────────────────────────────────
  // Build API URL
  // ───────────────────────────────────────────────────────────────────────────

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();

    if (debouncedSearch.trim()) {
      params.set("search", debouncedSearch.trim());
    }

    if (adminFilter !== "all") {
      params.set("admin_id", adminFilter);
    }

    if (typeFilter !== "all") {
      params.set("activity_type", typeFilter);
    }

    if (dateFrom) {
      params.set("date_from", dateFrom);
    }

    if (dateTo) {
      params.set("date_to", dateTo);
    }

    if (sort === "asc") {
      params.set("sort", "asc");
    }

    params.set("page", String(page));
    params.set("limit", "50");

    return `/api/admin/activity?${params.toString()}`;
  }, [
    debouncedSearch,
    adminFilter,
    typeFilter,
    dateFrom,
    dateTo,
    sort,
    page,
  ]);

  // ───────────────────────────────────────────────────────────────────────────
  // Fetch activity
  // ───────────────────────────────────────────────────────────────────────────

  const fetchActivity = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await fetch(buildUrl(), {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Unauthorized. Please log in again.");
          }

          throw new Error(`HTTP ${response.status}`);
        }

        const json: ApiResponse = await response.json();

        if (!json.success) {
          throw new Error(json.error || "Failed to load activity");
        }

        setData(Array.isArray(json.data) ? json.data : []);

        setStats(
          json.stats || {
            totalEvents: 0,
            todayEvents: 0,
            activeAdmins: 0,
            recentActions: 0,
          }
        );

        setPagination(
          json.pagination || {
            total: 0,
            page: 1,
            limit: 50,
            totalPages: 1,
          }
        );

        if (json.filters) {
          setActivityTypes(
            Array.isArray(json.filters.activityTypes)
              ? json.filters.activityTypes
              : []
          );

          setAdminsList(
            Array.isArray(json.filters.admins) ? json.filters.admins : []
          );
        }
      } catch (err) {
        console.error("[AdminActivity] Fetch error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Network error. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildUrl]
  );

  // ───────────────────────────────────────────────────────────────────────────
  // Initial/filter/page fetch
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setError(null);

      try {
        const response = await fetch(buildUrl(), {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error("Unauthorized. Please log in again.");
          }

          throw new Error(`HTTP ${response.status}`);
        }

        const json: ApiResponse = await response.json();

        if (!json.success) {
          throw new Error(json.error || "Failed to load activity");
        }

        if (cancelled) {
          return;
        }

        setData(Array.isArray(json.data) ? json.data : []);

        setStats(
          json.stats || {
            totalEvents: 0,
            todayEvents: 0,
            activeAdmins: 0,
            recentActions: 0,
          }
        );

        setPagination(
          json.pagination || {
            total: 0,
            page: 1,
            limit: 50,
            totalPages: 1,
          }
        );

        if (json.filters) {
          setActivityTypes(
            Array.isArray(json.filters.activityTypes)
              ? json.filters.activityTypes
              : []
          );

          setAdminsList(
            Array.isArray(json.filters.admins)
              ? json.filters.admins
              : []
          );
        }

        setError(null);
      } catch (err) {
        if (cancelled) {
          return;
        }

        console.error("[AdminActivity] Initial fetch error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Network error. Please try again."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [buildUrl]);

  // ───────────────────────────────────────────────────────────────────────────
  // Manual refresh
  // ───────────────────────────────────────────────────────────────────────────

  const handleRefresh = useCallback(() => {
    void fetchActivity(true);
  }, [fetchActivity]);

  // ───────────────────────────────────────────────────────────────────────────
  // Realtime subscription
  //
  // IMPORTANT:
  // No useRef and no `ref.current = ...` during render.
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    const channel = supabase
      .channel("admin_activity_realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "admin_activity_log",
        },
        () => {
          if (!cancelled) {
            void fetchActivity(false);
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log("[AdminActivity] Realtime subscription active");
        }

        if (status === "CHANNEL_ERROR") {
          console.error(
            "[AdminActivity] Realtime channel error"
          );
        }

        if (status === "TIMED_OUT") {
          console.error(
            "[AdminActivity] Realtime subscription timed out"
          );
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [fetchActivity]);

  // ───────────────────────────────────────────────────────────────────────────
  // Automatic refresh + browser focus refresh
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchActivity(false);
    }, 30_000);

    const handleFocus = () => {
      void fetchActivity(false);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchActivity]);

  // ───────────────────────────────────────────────────────────────────────────
  // Summary cards
  // ───────────────────────────────────────────────────────────────────────────

  const summaryCards = [
    {
      title: "Total Events",
      value: stats.totalEvents,
      icon: Activity,
      gradient: "from-violet-500 to-cyan-700",
      delay: 0.1,
    },
    {
      title: "Today's Events",
      value: stats.todayEvents,
      icon: Calendar,
      gradient: "from-cyan-500 to-cyan-700",
      delay: 0.15,
    },
    {
      title: "Active Admins (7d)",
      value: stats.activeAdmins,
      icon: User,
      gradient: "from-blue-500 to-indigo-700",
      delay: 0.2,
    },
    {
      title: "Current View",
      value: pagination.total,
      icon: Filter,
      gradient: "from-purple-500 to-purple-700",
      delay: 0.25,
    },
  ];

  // ───────────────────────────────────────────────────────────────────────────
  // Render
  // ───────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-700 shadow-lg shadow-violet-500/25">
              <Activity className="h-[18px] w-[18px] text-tx-heading" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-tx-heading sm:text-3xl">
              Admin Activity
            </h1>
          </div>

          <p className="text-sm text-violet-300/70">
            Monitor administrator actions and account activity.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          className="mt-3 w-fit border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30 hover:text-tx-hover sm:mt-0"
        >
          <RefreshCw
            className={cn(
              "mr-2 h-4 w-4",
              refreshing && "animate-spin"
            )}
          />

          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <SummaryCard
            key={card.title}
            {...card}
            loading={loading}
          />
        ))}
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: 0.3,
          duration: 0.4,
        }}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/50" />

            <Input
              id="activity-search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search activity…"
              className="h-9 border-violet-500/20 bg-violet-950/40 pl-9 text-tx-primary placeholder:text-violet-300/45"
            />
          </div>

          {/* Admin Filter */}
          <Select
            value={adminFilter}
            onValueChange={(value) => {
              setAdminFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger
              id="admin-filter"
              className="h-9 w-[180px] border-violet-500/20 bg-violet-950/40 text-tx-primary"
            >
              <SelectValue placeholder="All Admins" />
            </SelectTrigger>

            <SelectContent className="border-violet-500/20 bg-[#0d0d12] text-tx-primary">
              <SelectItem value="all">
                All Admins
              </SelectItem>

              {adminsList.map((admin) => (
                <SelectItem
                  key={admin.id}
                  value={admin.id}
                >
                  {admin.full_name ||
                    admin.email ||
                    admin.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Activity Type */}
          <Select
            value={typeFilter}
            onValueChange={(value) => {
              setTypeFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger
              id="type-filter"
              className="h-9 w-[180px] border-violet-500/20 bg-violet-950/40 text-tx-primary"
            >
              <SelectValue placeholder="All Types" />
            </SelectTrigger>

            <SelectContent className="border-violet-500/20 bg-[#0d0d12] text-tx-primary">
              <SelectItem value="all">
                All Types
              </SelectItem>

              {activityTypes.map((type) => {
                const config = getActivityConfig(type);

                return (
                  <SelectItem
                    key={type}
                    value={type}
                  >
                    {config.label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          {/* Sort */}
          <Button
            id="sort-toggle"
            variant="outline"
            size="sm"
            onClick={() => {
              setSort((current) =>
                current === "desc" ? "asc" : "desc"
              );
              setPage(1);
            }}
            className="h-9 border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30 hover:text-tx-hover"
          >
            {sort === "desc" ? (
              <>
                <ArrowDown className="mr-1.5 h-3.5 w-3.5" />
                Newest
              </>
            ) : (
              <>
                <ArrowUp className="mr-1.5 h-3.5 w-3.5" />
                Oldest
              </>
            )}
          </Button>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-violet-300/50" />

            <Input
              id="date-from"
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
              className="h-9 w-40 border-violet-500/20 bg-violet-950/40 text-tx-primary [color-scheme:dark]"
            />

            <span className="text-xs text-violet-300/50">
              to
            </span>

            <Input
              id="date-to"
              type="date"
              value={dateTo}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              className="h-9 w-40 border-violet-500/20 bg-violet-950/40 text-tx-primary [color-scheme:dark]"
            />

            {(dateFrom || dateTo) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  setPage(1);
                }}
                className="h-9 text-violet-300/50 hover:text-tx-hover"
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: 0.35,
          duration: 0.4,
        }}
        className="overflow-hidden rounded-2xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-sm"
      >
        <AnimatePresence mode="wait">
          {/* Error */}
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center gap-3 py-16 text-center"
            >
              <div className="grid h-12 w-12 place-items-center rounded-full bg-cyan-500/10">
                <AlertCircle className="h-6 w-6 text-cyan-400" />
              </div>

              <div>
                <p className="text-sm font-medium text-tx-primary">
                  {error}
                </p>

                <p className="mt-1 text-xs text-violet-300/50">
                  Check your connection and try again.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30"
              >
                Try Again
              </Button>
            </motion.div>
          )}

          {/* Loading */}
          {!error && loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="space-y-px">
                {Array.from({ length: 8 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-4 px-6 py-4"
                    >
                      <Skeleton className="h-8 w-8 shrink-0 rounded-lg bg-violet-950/30" />

                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-48 bg-violet-950/30" />
                        <Skeleton className="h-3 w-32 bg-violet-950/30" />
                      </div>

                      <Skeleton className="h-4 w-24 bg-violet-950/30" />
                      <Skeleton className="h-4 w-20 bg-violet-950/30" />
                      <Skeleton className="h-4 w-28 bg-violet-950/30" />
                    </div>
                  )
                )}
              </div>
            </motion.div>
          )}

          {/* Empty */}
          {!error && !loading && data.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center gap-3 py-20 text-center"
            >
              <div className="grid h-14 w-14 place-items-center rounded-2xl border border-violet-500/10 bg-gradient-to-br from-violet-500/10 to-cyan-700/10">
                <Activity className="h-7 w-7 text-violet-400/50" />
              </div>

              <div>
                <p className="text-sm font-medium text-violet-200/90">
                  No activity found
                </p>

                <p className="mt-1 text-xs text-violet-300/45">
                  {search ||
                  adminFilter !== "all" ||
                  typeFilter !== "all" ||
                  dateFrom ||
                  dateTo
                    ? "Try adjusting your filters."
                    : "Admin actions will appear here once recorded."}
                </p>
              </div>
            </motion.div>
          )}

          {/* Data */}
          {!error && !loading && data.length > 0 && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Desktop */}
               <div className="hidden overflow-x-auto lg:block scrollbar-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-violet-500/20 bg-[#0f021a]/[0.02]">
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/50">
                        Type
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/50">
                        Admin
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/50">
                        Description
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/50">
                        IP / Device
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-violet-300/50">
                        Time
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-violet-500/15">
                    {data.map((record, index) => {
                      const config = getActivityConfig(
                        record.activity_type
                      );

                      const Icon = config.icon;
                      const admin = record.admin_accounts;

                      return (
                        <motion.tr
                          key={record.id}
                          initial={{
                            opacity: 0,
                            x: -8,
                          }}
                          animate={{
                            opacity: 1,
                            x: 0,
                          }}
                          transition={{
                            delay: index * 0.02,
                            duration: 0.25,
                          }}
                          className="group transition-colors hover:bg-[#0f021a]/[0.03]"
                        >
                          {/* Type */}
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={cn(
                                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
                                  config.bg
                                )}
                              >
                                <Icon
                                  className={cn(
                                    "h-4 w-4",
                                    config.color
                                  )}
                                />
                              </div>

                              <Badge
                                className={cn(
                                  "border text-[10px] font-medium",
                                  config.bg,
                                  config.color
                                )}
                              >
                                {config.label}
                              </Badge>
                            </div>
                          </td>

                          {/* Admin */}
                          <td className="px-5 py-3.5">
                            {admin ? (
                              <div className="flex items-center gap-2.5">
                                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-700 text-[10px] font-bold text-tx-primary shadow-md shadow-violet-700/20">
                                  {(
                                    admin.full_name ||
                                    admin.email ||
                                    "A"
                                  )
                                    .charAt(0)
                                    .toUpperCase()}
                                </div>

                                <div className="min-w-0">
                                  <p className="max-w-[140px] truncate text-xs font-medium text-tx-primary">
                                    {admin.full_name || "—"}
                                  </p>

                                  <p className="max-w-[140px] truncate text-[11px] text-violet-300/50">
                                    {admin.email || "—"}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-violet-300/45">
                                System
                              </span>
                            )}
                          </td>

                          {/* Description */}
                          <td className="max-w-[260px] px-5 py-3.5">
                            <p className="truncate text-xs text-violet-200/90">
                              {record.activity_description ||
                                "—"}
                            </p>
                          </td>

                          {/* IP / Device */}
                          <td className="px-5 py-3.5">
                            <div className="space-y-0.5">
                              {record.ip_address && (
                                <div className="flex items-center gap-1">
                                  <Globe className="h-3 w-3 shrink-0 text-violet-300/45" />

                                  <span className="font-mono text-[11px] text-violet-300/70">
                                    {record.ip_address}
                                  </span>
                                </div>
                              )}

                              {record.user_agent && (
                                <div className="flex items-center gap-1">
                                  <Monitor className="h-3 w-3 shrink-0 text-violet-300/45" />

                                  <span className="max-w-[120px] truncate text-[11px] text-violet-300/50">
                                    {record.user_agent.split(
                                      " "
                                    )[0] || "Unknown"}
                                  </span>
                                </div>
                              )}

                              {!record.ip_address &&
                                !record.user_agent && (
                                  <span className="text-[11px] text-violet-300/35">
                                    —
                                  </span>
                                )}
                            </div>
                          </td>

                          {/* Time */}
                          <td className="whitespace-nowrap px-5 py-3.5">
                            <div className="space-y-0.5">
                              <p className="text-xs text-violet-200/90">
                                {timeAgo(record.created_at)}
                              </p>

                              <p className="text-[11px] text-violet-300/45">
                                {formatDateTime(
                                  record.created_at
                                )}
                              </p>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet */}
              <div className="divide-y divide-violet-500/15 lg:hidden">
                {data.map((record, index) => {
                  const config = getActivityConfig(
                    record.activity_type
                  );

                  const Icon = config.icon;
                  const admin = record.admin_accounts;

                  return (
                    <motion.div
                      key={record.id}
                      initial={{
                        opacity: 0,
                        y: 8,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay: index * 0.025,
                        duration: 0.25,
                      }}
                      className="p-4 transition-colors hover:bg-[#0f021a]/[0.03]"
                    >
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "grid h-9 w-9 shrink-0 place-items-center rounded-lg border",
                              config.bg
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4",
                                config.color
                              )}
                            />
                          </div>

                          <div>
                            <Badge
                              className={cn(
                                "border text-[10px] font-medium",
                                config.bg,
                                config.color
                              )}
                            >
                              {config.label}
                            </Badge>

                            {record.activity_description && (
                              <p className="mt-1 line-clamp-2 text-xs text-violet-300/70">
                                {record.activity_description}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="shrink-0 whitespace-nowrap text-[11px] text-violet-300/50">
                          {timeAgo(record.created_at)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {admin && (
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-violet-300/45">
                              Admin
                            </span>

                            <p className="truncate text-violet-200/90">
                              {admin.full_name ||
                                admin.email ||
                                "—"}
                            </p>
                          </div>
                        )}

                        {record.ip_address && (
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-violet-300/45">
                              IP
                            </span>

                            <p className="font-mono text-violet-300/70">
                              {record.ip_address}
                            </p>
                          </div>
                        )}

                        <div className="col-span-2">
                          <span className="text-[10px] uppercase tracking-wider text-violet-300/45">
                            Time
                          </span>

                          <p className="text-violet-300/70">
                            {formatDateTime(
                              record.created_at
                            )}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Pagination */}
      {!loading &&
        !error &&
        pagination.totalPages > 1 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-between"
          >
            <p className="text-xs text-violet-300/50">
              Showing{" "}
              {(pagination.page - 1) * pagination.limit + 1}
              –
              {Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )}{" "}
              of {pagination.total.toLocaleString()} events
            </p>

            <div className="flex items-center gap-2">
              <Button
                id="prev-page"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() =>
                  setPage((current) =>
                    Math.max(1, current - 1)
                  )
                }
                className="h-8 border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <span className="min-w-[100px] text-center text-xs text-violet-300/70">
                Page {pagination.page} of{" "}
                {pagination.totalPages}
              </span>

              <Button
                id="next-page"
                variant="outline"
                size="sm"
                disabled={
                  page >= pagination.totalPages
                }
                onClick={() =>
                  setPage((current) =>
                    Math.min(
                      pagination.totalPages,
                      current + 1
                    )
                  )
                }
                className="h-8 border-violet-500/20 bg-violet-950/40 text-violet-200/90 hover:bg-violet-950/30 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
    </div>
  );
}
