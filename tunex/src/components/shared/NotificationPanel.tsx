"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Music2,
  Radio,
  Sparkles,
  Info,
  Flame,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";

interface NotificationPanelProps {
  onClose: () => void;
  onUnreadChange: (count: number) => void;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  action_url?: string;
  action_text?: string;
}

type TabType = "all" | "unread" | "releases" | "system";

function getNotificationIcon(type: string) {
  switch (type?.toLowerCase()) {
    case "release":
    case "song":
      return <Radio className="size-3.5 text-cyan-400" />;
    case "playlist":
      return <Music2 className="size-3.5 text-indigo-400" />;
    case "recommendation":
    case "party":
      return <Sparkles className="size-3.5 text-cyan-300" />;
    case "trending":
    case "social":
      return <Flame className="size-3.5 text-indigo-300" />;
    default:
      return <Info className="size-3.5 text-cyan-200" />;
  }
}

function formatRelativeTime(dateStr: string): string {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(dateStr).toLocaleDateString();
  } catch {
    return "Recently";
  }
}

export function NotificationPanel({ onClose, onUnreadChange }: NotificationPanelProps) {
  const { user } = useUser();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const hasLoaded = useRef(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/notifications?limit=25");
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.data || [];
        setNotifications(list);
        const unread = list.filter((n: Notification) => !n.is_read).length;
        onUnreadChange(unread);
      }
    } catch {
      console.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [user, onUnreadChange]);

  useEffect(() => {
    if (!hasLoaded.current) {
      hasLoaded.current = true;
      loadNotifications();
    }

    const channel = supabase
      .channel("notifications-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user?.id}`,
        },
        loadNotifications
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, loadNotifications]);

  const markAllRead = async () => {
    try {
      const res = await fetch("/api/notifications/mark-read", { method: "POST" });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        onUnreadChange(0);
        toast.success("All notifications marked as read");
      }
    } catch {
      toast.error("Failed to mark notifications as read");
    }
  };

  const handleNotificationClick = (n: Notification) => {
    if (!n.is_read) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
      );
      onUnreadChange(Math.max(0, notifications.filter((item) => !item.is_read).length - 1));
    }

    if (n.action_url) {
      window.location.assign(n.action_url);
    }
    onClose();
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    switch (activeTab) {
      case "unread":
        return notifications.filter((n) => !n.is_read);
      case "releases":
        return notifications.filter((n) =>
          ["release", "song", "playlist", "trending"].includes(n.type?.toLowerCase())
        );
      case "system":
        return notifications.filter(
          (n) => !["release", "song", "playlist", "trending"].includes(n.type?.toLowerCase())
        );
      default:
        return notifications;
    }
  }, [notifications, activeTab]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-14 w-[350px] sm:w-[400px] rounded-2xl border border-[#263451] bg-[#111A32]/95 p-3.5 shadow-[0_0_35px_rgba(0,0,0,0.7)] backdrop-blur-2xl z-50 flex flex-col max-h-[82vh]"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#263451]">
        <div className="flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-lg bg-[#17213B] text-[#06B6D4] border border-[#263451]">
            <Bell className="size-3.5" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
            Notifications
          </h3>
          {unreadCount > 0 && (
            <Badge
              variant="neon"
              className="text-[10px] font-mono font-bold px-1.5 py-0.2 bg-[#06B6D4]/20 text-[#06B6D4] border border-[#06B6D4]/30"
            >
              {unreadCount} NEW
            </Badge>
          )}
        </div>

        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={markAllRead}
            className="h-7 px-2 text-[11px] text-[#06B6D4] hover:text-cyan-100 hover:bg-[#17213B] cursor-pointer"
          >
            <CheckCheck className="size-3 mr-1 text-[#06B6D4]" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 mb-2.5 p-1 rounded-xl bg-[#0D1224] border border-[#263451]">
        {(
          [
            { id: "all", label: "All", count: notifications.length },
            { id: "unread", label: "Unread", count: unreadCount },
            {
              id: "releases",
              label: "Releases",
              count: notifications.filter((n) =>
                ["release", "song", "playlist", "trending"].includes(n.type?.toLowerCase())
              ).length,
            },
            {
              id: "system",
              label: "System",
              count: notifications.filter(
                (n) => !["release", "song", "playlist", "trending"].includes(n.type?.toLowerCase())
              ).length,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 py-1 px-2 rounded-lg text-[11px] font-medium transition-all text-center flex items-center justify-center gap-1 select-none",
              activeTab === tab.id
                ? "bg-gradient-to-r from-violet-600/80 to-indigo-600/80 text-white shadow-sm font-semibold"
                : "text-violet-300/70 hover:text-white hover:bg-violet-500/10"
            )}
          >
            <span>{tab.label}</span>
            {tab.count > 0 && (
              <span
                className={cn(
                  "text-[9px] px-1 rounded-full font-mono",
                  activeTab === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-violet-500/20 text-violet-300"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Notifications List inside ScrollArea */}
      <ScrollArea className="flex-1 max-h-[52vh] pr-2">
        <div className="space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl bg-violet-500/[0.08]" />
            ))
          ) : filteredNotifications.length === 0 ? (
            <div className="py-8">
              <EmptyState
                icon={Bell}
                title={
                  activeTab === "unread"
                    ? "All caught up!"
                    : activeTab === "releases"
                    ? "No new releases yet"
                    : "No notifications"
                }
                description={
                  activeTab === "unread"
                    ? "You have read all your notifications."
                    : "Music releases, updates, and alerts will appear here."
                }
                className="py-4 border-none bg-transparent"
              />
            </div>
          ) : (
            filteredNotifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleNotificationClick(n)}
                className={cn(
                  "group relative w-full text-left rounded-xl p-3 transition-all cursor-pointer border select-none",
                  n.is_read
                    ? "bg-[#090b18]/40 border-violet-500/10 opacity-75 hover:opacity-100 hover:bg-[#17152e]/50 hover:border-violet-500/20"
                    : "bg-gradient-to-r from-violet-950/40 via-[#17152e]/80 to-cyan-950/30 border-violet-500/35 hover:border-cyan-400/50 shadow-[0_0_15px_rgba(139,92,246,0.12)]"
                )}
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 shrink-0 rounded-lg p-1.5 border border-violet-500/25 bg-[#090b18]/70">
                    {getNotificationIcon(n.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <p className="text-xs font-bold text-slate-100 truncate">
                        {n.title}
                      </p>
                      <span className="text-[10px] font-mono text-cyan-300/60 shrink-0">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>

                    <p className="text-[11px] text-violet-200/70 line-clamp-2 leading-relaxed">
                      {n.message}
                    </p>

                    {n.action_url && (
                      <div className="flex items-center gap-1 mt-1 text-[10px] font-semibold text-cyan-400 group-hover:text-cyan-300">
                        <span>{n.action_text || "Open"}</span>
                        <ExternalLink className="size-2.5" />
                      </div>
                    )}
                  </div>

                  {!n.is_read && (
                    <span className="mt-1 size-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4] shrink-0" />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
}
