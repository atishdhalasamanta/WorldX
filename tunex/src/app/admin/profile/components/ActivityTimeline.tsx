"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Clock, MapPin, Shield, Music2, User, Settings, Lock } from "lucide-react";
import { format, isValid } from "date-fns";

interface ActivityTimelineProps {
  adminId: string;
}

interface ActivityLog {
  id: string;
  activity_type: string;
  activity_description: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

const activityIcons: { [key: string]: React.ElementType } = {
  profile_update: User,
  password_change: Lock,
  two_fa_enabled: Shield,
  two_fa_disabled: Shield,
  login: Activity,
  logout: Activity,
  song_upload: Music2,
  album_created: Music2,
  playlist_created: Music2,
  settings_update: Settings,
  security_event: Shield,
};

const activityColors: { [key: string]: string } = {
  profile_update: "text-blue-400 bg-blue-500/10",
  password_change: "text-cyan-400 bg-cyan-500/10",
  two_fa_enabled: "text-cyan-400 bg-cyan-500/10",
  login: "text-cyan-400 bg-cyan-500/10",
  logout: "text-violet-300/70 bg-violet-950/30",
  song_upload: "text-purple-400 bg-purple-500/10",
  album_created: "text-indigo-400 bg-indigo-500/10",
  playlist_created: "text-lime-400 bg-lime-500/10",
  settings_update: "text-cyan-400 bg-cyan-500/10",
  security_event: "text-cyan-400 bg-cyan-500/10",
};

export default function ActivityTimeline({ adminId }: ActivityTimelineProps) {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  const safeFormat = (dateString: string | null | undefined, formatStr: string, fallback = "Unknown") => {
    if (!dateString) return fallback;
    const date = new Date(dateString);
    return isValid(date) ? format(date, formatStr) : fallback;
  };

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("admin_activity_log")
        .select("*")
        .eq("admin_id", adminId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
       setActivities(data || []);
    } catch (error) {
      console.error("Error loading activities:", error);
    } finally {
      setLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadActivities();

    const channel = supabase
      .channel("activity-updates")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "admin_activity_log",
          filter: `admin_id=eq.${adminId}`,
        },
        (payload) => {
          setActivities((prev) => [payload.new as ActivityLog, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [adminId, loadActivities]);

  if (loading) {
    return (
      <Card className="border-violet-500/20 bg-violet-950/40 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-tx-heading flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Activity Timeline
          </CardTitle>
          <CardDescription className="text-violet-300/70">
            Your recent activities and actions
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
        <CardTitle className="text-tx-heading flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Activity Timeline
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Track your recent activities and actions in the system
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-violet-300/70">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No activity recorded yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, index) => {
              const Icon = activityIcons[activity.activity_type] || Activity;
              const colorClass = activityColors[activity.activity_type] || "text-violet-300/70 bg-violet-950/30";
              
              return (
                <div key={activity.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`p-2 rounded-full ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    {index !== activities.length - 1 && (
                      <div className="w-0.5 h-full bg-violet-950/30 mt-2" />
                    )}
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-tx-primary font-medium">
                          {activity.activity_description || activity.activity_type.replace(/_/g, " ").toUpperCase()}
                        </p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-violet-300/70">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {safeFormat(activity.created_at, "MMM dd, yyyy HH:mm")}
                          </div>
                          {activity.ip_address && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {activity.ip_address}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

