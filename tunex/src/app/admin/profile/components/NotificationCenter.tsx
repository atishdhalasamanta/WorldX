"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, CheckCircle, AlertTriangle, Info, Check, Trash2 } from "lucide-react";
import { format, isValid } from "date-fns";
import { toast } from "sonner";

interface NotificationCenterProps {
  adminId: string;
}

interface Notification {
  id: string;
  notification_type: string;
  title: string;
  message: string;
  metadata: unknown;
  is_read: boolean;
  priority: string;
  created_at: string;
  read_at: string | null;
}

export default function NotificationCenter({ adminId }: NotificationCenterProps) {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("admin_notifications")
        .select("*")
        .eq("admin_id", adminId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error("Error loading notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  const safeFormat = (dateString: string | null | undefined, formatStr: string, fallback = "Unknown") => {
    if (!dateString) return fallback;
    const date = new Date(dateString);
    return isValid(date) ? format(date, formatStr) : fallback;
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNotifications();

    const channel = supabase
      .channel("notification-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "admin_notifications",
          filter: `admin_id=eq.${adminId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setNotifications((prev) => [payload.new as Notification, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setNotifications((prev) =>
              prev.map((n) => (n.id === payload.new.id ? payload.new as Notification : n))
            );
          } else if (payload.eventType === "DELETE") {
            setNotifications((prev) => prev.filter((n) => n.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [adminId, loadNotifications]);

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from("admin_notifications")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("id", notificationId);

      if (error) throw error;
      toast.success("Notification marked as read");
    } catch (error) {
      console.error("Error marking notification as read:", error);
      toast.error("Failed to mark notification as read");
    }
  };

  const markAllAsRead = async () => {
    try {
      const { error } = await supabase
        .from("admin_notifications")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("admin_id", adminId)
        .eq("is_read", false);

      if (error) throw error;
      toast.success("All notifications marked as read");
     loadNotifications();
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("Failed to mark all as read");
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from("admin_notifications")
        .delete()
        .eq("id", notificationId);

      if (error) throw error;
      toast.success("Notification deleted");
    } catch (error) {
      console.error("Error deleting notification:", error);
      toast.error("Failed to delete notification");
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "security_alert":
        return <AlertTriangle className="w-5 h-5 text-cyan-400" />;
      case "system_update":
        return <Info className="w-5 h-5 text-blue-400" />;
      case "admin_message":
        return <Bell className="w-5 h-5 text-purple-400" />;
      case "approval_request":
        return <CheckCircle className="w-5 h-5 text-lime-400" />;
      default:
        return <Bell className="w-5 h-5 text-violet-300/70" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return <Badge className="bg-cyan-600">Urgent</Badge>;
      case "high":
        return <Badge className="bg-cyan-600">High</Badge>;
      case "low":
        return <Badge variant="secondary">Low</Badge>;
      default:
        return <Badge variant="outline">Normal</Badge>;
    }
  };

  const filteredNotifications = notifications.filter((n) =>
    filter === "all" ? true : !n.is_read
  );

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notification Center
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            View and manage your notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-tx-heading flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Center
            </CardTitle>
            <CardDescription className="text-violet-300/70">
              {unreadCount > 0 && `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("all")}
              className={filter === "all" ? "bg-cyan-600" : "border-violet-500/20/20"}
            >
              All
            </Button>
            <Button
              variant={filter === "unread" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("unread")}
              className={filter === "unread" ? "bg-cyan-600" : "border-violet-500/20/20"}
            >
              Unread
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                className="border-violet-500/20/20 hover:bg-violet-950/30"
              >
                Mark All Read
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredNotifications.length === 0 ? (
          <div className="text-center py-8 text-violet-300/70">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No notifications {filter === "unread" ? "to display" : "yet"}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 rounded-lg border transition-colors ${
                  notification.is_read
                    ? "bg-violet-950/40 border-violet-500/20 opacity-60"
                    : "bg-violet-950/30 border-violet-500/20/20"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1">{getNotificationIcon(notification.notification_type)}</div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-tx-heading font-medium">{notification.title}</p>
                          {getPriorityBadge(notification.priority)}
                          {!notification.is_read && (
                            <Badge className="bg-blue-600">New</Badge>
                          )}
                        </div>
                        <p className="text-sm text-violet-300/70 mt-1">{notification.message}</p>
                        <p className="text-xs text-violet-300/50 mt-2">
                           {safeFormat(notification.created_at, "MMM dd, yyyy HH:mm")}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {!notification.is_read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                             className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteNotification(notification.id)}
                          className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

