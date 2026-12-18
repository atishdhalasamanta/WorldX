"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ShieldX,
  Crown,
  Users,
  Search,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";
import { AdminPageHeader } from "../components/AdminPageHeader";
import { cn } from "@/lib/utils";
import {
  getPremiumStats,
  getPremiumUsers,
  updateUserPremiumStatus,
  type PremiumStats,
} from "@/app/admin/actions/premium";

type FilterOption = "all" | "premium" | "free";

export default function AdminPremiumPage() {
  useAdminAuth();

  const [stats, setStats] = useState<PremiumStats | null>(null);
  const [users, setUsers] = useState<Awaited<ReturnType<typeof getPremiumUsers>>["data"]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const pageSize = 20;
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getPremiumStats();
      setStats(data);
    } catch {
      toast.error("Failed to load premium stats");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getPremiumUsers({
        search,
        filter,
        page,
        pageSize,
      });
      setUsers(result.data);
    } catch {
      setError("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [search, filter, page, pageSize]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => loadStats());
    return () => cancelAnimationFrame(raf);
  }, [loadStats]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => loadUsers());
    return () => cancelAnimationFrame(raf);
  }, [loadUsers]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      loadUsers();
    }, 400);
  };

  const handleFilterChange = (value: string) => {
    setFilter(value as FilterOption);
    setPage(1);
  };

  const handleTogglePremium = async (userId: string, currentStatus: boolean) => {
    setUpdatingId(userId);
    try {
      const result = await updateUserPremiumStatus(userId, !currentStatus);
      if (result.success) {
        toast.success(currentStatus ? "Premium access revoked" : "Premium access granted");
        await loadUsers();
        await loadStats();
      } else {
        toast.error(result.error || "Failed to update premium status");
      }
    } catch {
      toast.error("Failed to update premium status");
    } finally {
      setUpdatingId(null);
    }
  };

  const statCards = [
    {
      title: "Total Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      gradient: "from-blue-500/80 to-cyan-500/80",
    },
    {
      title: "Premium Users",
      value: stats?.premiumUsers ?? 0,
      icon: Crown,
      gradient: "from-purple-500/80 to-indigo-500/80",
    },
    {
      title: "Active Premium",
      value: stats?.activePremiumUsers ?? 0,
      icon: ShieldCheck,
      gradient: "from-cyan-500/80 to-cyan-500/80",
    },
    {
      title: "Free Users",
      value: stats?.freeUsers ?? 0,
      icon: ShieldX,
      gradient: "from-violet-500/80 to-cyan-400/80",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Premium Access & Entitlements"
        description="Manage premium tier memberships, user VIP entitlements, and subscription health."
        breadcrumb={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Premium" },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
            >
              <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] transition-all duration-300 hover:bg-[#0f021a]/[0.06]">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-[10px] font-medium uppercase tracking-wider text-violet-300/70 sm:text-xs">
                    {stat.title}
                  </CardTitle>
                  <div
                    className={cn(
                      "grid size-8 place-items-center rounded-xl bg-gradient-to-br shadow-lg sm:size-10",
                      stat.gradient
                    )}
                  >
                    <Icon className="size-4 text-tx-primary sm:size-5" />
                  </div>
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Skeleton className="h-8 w-20 bg-violet-950/30" />
                  ) : (
                    <div className="text-xl font-bold text-tx-heading sm:text-2xl">
                      {(stat.value as number).toLocaleString()}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        <Card className="border-violet-500/20 bg-[#0f021a]/[0.03]">
          <CardHeader>
            <CardTitle className="text-sm font-medium uppercase tracking-wider text-violet-300/70">
              Premium Users
            </CardTitle>
            <CardDescription className="text-violet-300/50">
              Manage user premium access and entitlements
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/50" />
                <Input
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search by email or name..."
                  className="h-10 pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                />
              </div>
              <Select value={filter} onValueChange={handleFilterChange}>
                <SelectTrigger className="h-10 w-full sm:w-[140px] bg-violet-950/40 border-violet-500/20 text-tx-primary">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-full bg-violet-950/40" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-48 rounded bg-violet-950/40" />
                      <Skeleton className="h-3 w-32 rounded bg-violet-950/40" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded bg-violet-950/40" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-16">
                <div className="size-14 mx-auto mb-4 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
                  <AlertTriangle className="size-7 text-cyan-400" />
                </div>
                <h3 className="text-lg font-semibold text-tx-heading mb-2">Something went wrong</h3>
                <p className="text-violet-300/70 mb-4">{error}</p>
                <Button onClick={loadUsers} className="bg-violet-950/40 border border-violet-500/20 text-tx-heading hover:bg-violet-950/30">
                  Try Again
                </Button>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-16">
                <div className="size-14 mx-auto mb-4 rounded-full bg-violet-950/40 flex items-center justify-center border border-violet-500/20">
                  <Users className="size-7 text-violet-300/50" />
                </div>
                <h3 className="text-lg font-semibold text-tx-heading mb-2">No users found</h3>
                <p className="text-violet-300/70">Try adjusting your search or filters.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {users.map((user: Awaited<ReturnType<typeof getPremiumUsers>>["data"][number]) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06] hover:bg-[#0f021a]/[0.04] transition-all"
                  >
                    <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-violet-500/20 flex items-center justify-center">
                      <span className="text-sm font-bold text-tx-primary">
                        {(user.full_name || user.email || "?").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-tx-primary">
                        {user.full_name || "No name"}
                      </p>
                      <p className="truncate text-xs text-violet-300/70">{user.email}</p>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-violet-300/50">
                        {user.is_premium ? (
                          <>
                            <CheckCircle2 className="size-3 text-emerald-400" />
                            <span className="text-emerald-400">Premium</span>
                            {user.premium_since && (
                              <>
                                <span>•</span>
                                <span>Since {new Date(user.premium_since).toLocaleDateString()}</span>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            <XCircle className="size-3 text-violet-300/50" />
                            <span>Free Plan</span>
                          </>
                        )}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleTogglePremium(user.id, user.is_premium)}
                      disabled={updatingId === user.id}
                      className={cn(
                        "rounded-xl text-xs",
                        user.is_premium
                          ? "text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                          : "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
                      )}
                    >
                      {updatingId === user.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : user.is_premium ? (
                        "Revoke"
                      ) : (
                        "Grant"
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

