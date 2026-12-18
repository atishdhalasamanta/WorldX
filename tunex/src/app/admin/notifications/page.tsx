"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { getNotifications, createNotification, sendNotification, getNotificationStats, getUserSegments, Notification } from "../actions/notifications";

interface UserSegment {
  id: string;
  name: string;
  count: number;
}

interface NotificationStats {
  draft: number;
  scheduled: number;
  sent: number;
  failed: number;
  total: number;
}
import { useToast } from "@/components/ui/use-toast";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
   Bell,
   Send,
   Clock,
   Search,
   Plus,
   Megaphone,
   MessageSquare,
   Smartphone,
} from "lucide-react";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};


export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "scheduled" | "sent" | "failed">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "push" | "email" | "in_app">("all");
  const [stats, setStats] = useState<NotificationStats>({ draft: 0, scheduled: 0, sent: 0, failed: 0, total: 0 });
  const [segments, setSegments] = useState<UserSegment[]>([]);
  const { toast } = useToast();

  const [form, setForm] = useState({
    title: "",
    body: "",
    type: "in_app" as "push" | "email" | "in_app",
    target_type: "all" as "all" | "specific" | "segment",
    target_segment: "",
    target_user_ids: "",
  });
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [notificationsData, statsData, segmentsData] = await Promise.all([
          getNotifications({ status: statusFilter === "all" ? undefined : statusFilter, type: typeFilter === "all" ? undefined : typeFilter }),
          getNotificationStats(),
          getUserSegments(),
        ]);
        setNotifications(notificationsData);
        setStats(statsData);
        setSegments(segmentsData);
      } catch (err) {
        console.error("Failed to load notifications:", err);
        toast({ title: "Error", description: "Failed to load notifications", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up real-time subscription
    const channel = supabase
      .channel('notifications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
   }, [statusFilter, typeFilter, toast]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const scheduledAt = scheduleEnabled && scheduledDate && scheduledTime 
        ? new Date(`${scheduledDate}T${scheduledTime}`).toISOString()
        : undefined;

      const notification = await createNotification({
        ...form,
        status: scheduleEnabled ? "scheduled" : "draft",
        scheduled_at: scheduledAt,
        target_user_ids: form.target_type === "specific" && form.target_user_ids ? form.target_user_ids.split(",").map(id => id.trim()) : undefined,
        created_by: "admin-id",
      }, "admin-id", "Admin Name", "admin@tunex.com");

      // If not scheduled, send immediately
      if (!scheduleEnabled) {
        await sendNotification(notification.id, "admin-id", "Admin Name", "admin@tunex.com");
      }

      setNotifications((prev) => [notification, ...prev]);
      setForm({ title: "", body: "", type: "in_app", target_type: "all", target_segment: "", target_user_ids: "" });
      setScheduleEnabled(false);
      setScheduledDate("");
      setScheduledTime("");
      toast({
        title: scheduleEnabled ? "Notification scheduled" : "Notification sent",
        description: scheduleEnabled ? "Your notification has been scheduled." : "Your notification has been sent successfully.",
      });
    } catch (err) {
      console.error("Failed to send notification:", err);
      toast({
        title: "Error",
        description: "Failed to send notification",
        variant: "destructive",
      });
    }

    setIsSubmitting(false);
  }

  const filtered = notifications.filter((n) =>
    n.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.body?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge className="bg-violet-950/40 text-violet-300/70">Draft</Badge>;
      case "scheduled":
        return <Badge className="bg-blue-500/20 text-blue-400">Scheduled</Badge>;
      case "sent":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Sent</Badge>;
      case "failed":
        return <Badge className="bg-cyan-500/20 text-cyan-400">Failed</Badge>;
      default:
        return <Badge className="bg-violet-950/40 text-violet-300/70">{status}</Badge>;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center size-12 rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-600/20 border border-violet-500/20">
          <Bell className="size-6 text-violet-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-950 to-violet-300 bg-clip-text text-transparent">
            Notifications
          </h1>
          <p className="text-violet-300/70 mt-1">
            Send and manage push, email, and in-app notifications
          </p>
        </div>
      </div>

      <Tabs defaultValue="send" className="space-y-4">
        <TabsList className="bg-violet-950/40 border border-violet-500/20">
          <TabsTrigger
            value="send"
            className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300"
          >
            <Plus className="mr-2 size-4" />
            Send Notification
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300"
          >
            <Clock className="mr-2 size-4" />
            History
          </TabsTrigger>
          <TabsTrigger
            value="scheduled"
            className="data-[state=active]:bg-violet-500/20 data-[state=active]:text-violet-300"
          >
            <Smartphone className="mr-2 size-4" />
            Scheduled
          </TabsTrigger>
        </TabsList>

        <TabsContent value="send" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-sm transition-all hover:bg-[#0f021a]/[0.06] hover:border-violet-500/20/20">
              <CardHeader>
                <CardTitle className="text-tx-heading flex items-center gap-2">
                  <Megaphone className="size-5 text-violet-400" />
                  New Notification
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-violet-200/90">Title</Label>
                      <Input
                        value={form.title}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="Notification title"
                        className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
                        required
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-violet-200/90">Message</Label>
                      <Textarea
                        value={form.body}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, body: e.target.value }))
                        }
                        placeholder="Write your notification message..."
                        rows={4}
                        className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 resize-none"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-violet-200/90">Notification Type</Label>
                      <Select
                        value={form.type}
                        onValueChange={(value) =>
                          setForm((prev) => ({ ...prev, type: value as "push" | "email" | "in_app" }))
                        }
                      >
                        <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                          <SelectItem value="in_app">
                            <span className="flex items-center gap-2">
                              <MessageSquare className="size-4" /> In-App
                            </span>
                          </SelectItem>
                          <SelectItem value="push">
                            <span className="flex items-center gap-2">
                              <Smartphone className="size-4" /> Push
                            </span>
                          </SelectItem>
                          <SelectItem value="email">
                            <span className="flex items-center gap-2">
                              <Send className="size-4" /> Email
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-violet-200/90">Target Type</Label>
                      <Select
                        value={form.target_type}
                        onValueChange={(value) =>
                          setForm((prev) => ({ ...prev, target_type: value as "all" | "specific" | "segment" }))
                        }
                      >
                        <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                          <SelectValue placeholder="Select target" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                          <SelectItem value="all">All Users</SelectItem>
                          <SelectItem value="segment">Segment</SelectItem>
                          <SelectItem value="specific">Specific Users</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {form.target_type === "segment" && (
                      <div className="space-y-2">
                        <Label className="text-violet-200/90">Segment</Label>
                        <Select
                          value={form.target_segment}
                          onValueChange={(value) =>
                            setForm((prev) => ({ ...prev, target_segment: value }))
                          }
                        >
                          <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                            <SelectValue placeholder="Select segment" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#111A32] border-violet-500/20 text-tx-primary">
                            {segments.map((seg) => (
                              <SelectItem key={seg.id} value={seg.id}>{seg.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {form.target_type === "specific" && (
                      <div className="space-y-2">
                        <Label className="text-violet-200/90">User IDs (comma-separated)</Label>
                        <Textarea
                          value={form.target_user_ids}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, target_user_ids: e.target.value }))
                          }
                          placeholder="user-id-1, user-id-2, ..."
                          rows={2}
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 resize-none"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-violet-500/20 bg-violet-950/40 p-4">
                    <div className="flex items-center gap-3">
                      <Clock className="size-5 text-cyan-400" />
                      <div>
                        <Label className="text-tx-primary">Schedule for later</Label>
                        <p className="text-xs text-violet-300/70">
                          Send this notification at a specific time
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={scheduleEnabled}
                      onCheckedChange={setScheduleEnabled}
                      className="data-[state=checked]:bg-violet-600"
                    />
                  </div>

                  {scheduleEnabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="grid gap-4 sm:grid-cols-2"
                    >
                      <div className="space-y-2">
                        <Label className="text-violet-200/90">Date</Label>
                        <Input
                          type="date"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                          required={scheduleEnabled}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-violet-200/90">Time</Label>
                        <Input
                          type="time"
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="bg-violet-950/40 border-violet-500/20 text-tx-primary"
                          required={scheduleEnabled}
                        />
                      </div>
                    </motion.div>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-gradient-to-r from-violet-500 to-cyan-600 hover:from-violet-600 hover:to-cyan-700 text-tx-primary shadow-lg shadow-violet-500/20"
                    >
                      <Send className="mr-2 size-4" />
                      {isSubmitting ? "Sending..." : "Send Notification"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setForm({
                          title: "",
                          body: "",
                          type: "in_app",
                          target_type: "all",
                          target_segment: "",
                          target_user_ids: "",
                        })
                      }
                      className="border-violet-500/20 text-violet-200/90 hover:bg-violet-950/30"
                    >
                      Clear
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-violet-300/70" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                className="pl-9 bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "draft" | "scheduled" | "sent" | "failed")}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary px-3 py-2 rounded-md focus:ring-violet-500"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | "push" | "email" | "in_app")}
              className="border-violet-500/20 bg-violet-950/40 text-tx-primary px-3 py-2 rounded-md focus:ring-violet-500"
            >
              <option value="all">All Types</option>
              <option value="push">Push</option>
              <option value="email">Email</option>
              <option value="in_app">In-App</option>
            </select>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.03] backdrop-blur-sm overflow-hidden"
          >
            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full bg-violet-950/30" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto scrollbar-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-violet-500/20">
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Title
                      </th>
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Type
                      </th>
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Target
                      </th>
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Status
                      </th>
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Created At
                      </th>
                      <th className="text-left p-4 text-sm font-medium text-violet-300/70">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <motion.tbody
                    variants={{
                      hidden: { opacity: 0 },
                      show: { opacity: 1, transition: { staggerChildren: 0.05 } },
                    }}
                    initial="hidden"
                    animate="show"
                  >
                    {filtered.length > 0 ? (
                      filtered.map((notification, index) => (
                        <motion.tr
                          key={notification.id}
                           variants={itemVariants}
                           transition={{ delay: index * 0.03 }}
                          className="border-b border-violet-500/15 hover:bg-violet-950/40 transition-colors"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center size-8 rounded-lg bg-violet-950/40">
                                <MessageSquare className="size-4 text-violet-300/70" />
                              </div>
                              <div>
                                <p className="text-tx-primary font-medium">
                                  {notification.title}
                                </p>
                                <p className="text-xs text-violet-300/50 truncate max-w-xs">
                                  {notification.body}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              {notification.type === "in_app" && <MessageSquare className="size-4 text-blue-400" />}
                              {notification.type === "push" && <Smartphone className="size-4 text-purple-400" />}
                              {notification.type === "email" && <Send className="size-4 text-cyan-400" />}
                              <span className="text-violet-200/90 text-sm capitalize">{notification.type}</span>
                            </div>
                          </td>
                          <td className="p-4 text-violet-200/90 text-sm">
                            {notification.target_type === "all" ? "All Users" : 
                             notification.target_type === "segment" ? notification.target_segment : 
                             "Specific"}
                          </td>
                          <td className="p-4">{getStatusBadge(notification.status)}</td>
                          <td className="p-4 text-violet-300/70 text-sm whitespace-nowrap">
                            {new Date(notification.created_at).toLocaleString()}
                          </td>
                          <td className="p-4">
                            {(notification.status === "draft" || notification.status === "scheduled") && (
                              <Button
                                size="sm"
                                onClick={() => sendNotification(notification.id, "admin-id", "Admin Name", "admin@tunex.com").then(() => {
                                  toast({ title: "Notification sent" });
                                  getNotifications().then(setNotifications);
                                })}
                                 className="bg-cyan-600 hover:bg-cyan-700"
                              >
                                Send Now
                              </Button>
                            )}
                          </td>
                        </motion.tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center text-violet-300/70 py-12">
                          <div className="flex flex-col items-center gap-3">
                            <Bell className="size-10 text-violet-300/45" />
                            <p>No notifications found</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </motion.tbody>
                </table>
              </div>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="scheduled" className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col items-center justify-center py-16"
          >
            <div className="flex items-center justify-center size-16 rounded-full bg-violet-950/40 border border-violet-500/20 mb-4">
              <Clock className="size-8 text-violet-300/50" />
            </div>
            <h3 className="text-xl font-semibold text-tx-heading mb-2">
              No scheduled notifications
            </h3>
            <p className="text-violet-300/70 text-center max-w-md mb-6">
              Scheduled notifications will appear here. Enable scheduling when sending
              a notification to queue it for later delivery.
            </p>
            <Card className="border-violet-500/20 bg-[#0f021a]/[0.03] max-w-lg w-full">
              <CardHeader>
                <CardTitle className="text-tx-heading text-lg flex items-center gap-2">
                  <Bell className="size-5 text-cyan-400" />
                  Scheduled Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 p-4">
                  <Bell className="size-5 text-cyan-400 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-cyan-300">
                      How scheduling works
                    </p>
                    <p className="text-xs text-violet-300/70 leading-relaxed">
                      When sending a notification, enable the &quot;Schedule for later&quot;
                      option and pick a date and time. It will be delivered automatically.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <div className="text-center p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
                    <p className="text-2xl font-bold text-violet-300/70">{stats.draft || 0}</p>
                    <p className="text-xs text-violet-300/70 mt-1">Draft</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
                    <p className="text-2xl font-bold text-blue-400">{stats.scheduled || 0}</p>
                    <p className="text-xs text-violet-300/70 mt-1">Scheduled</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
                    <p className="text-2xl font-bold text-cyan-400">{stats.sent || 0}</p>
                    <p className="text-xs text-violet-300/70 mt-1">Sent</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-violet-950/40 border border-violet-500/20">
                    <p className="text-2xl font-bold text-tx-heading">{stats.total || 0}</p>
                    <p className="text-xs text-violet-300/70 mt-1">Total</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}

