"use client";

import { useState, useEffect } from "react";
import { Clock, User, FileText, Play, Pause, Edit, Save, Trash2 } from "lucide-react";
import { ActivityLogEntry } from "@/app/admin/actions/activity-log";

export interface ActivityTimelineProps {
  activities: ActivityLogEntry[];
  limit?: number;
  filterActions?: string[];
  showTime?: boolean;
  loading?: boolean;
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  song_created: <FileText className="size-4 text-cyan-400" />,
  song_updated: <Edit className="size-4 text-violet-400" />,
  song_deleted: <Trash2 className="size-4 text-red-400" />,
  song_published: <Play className="size-4 text-emerald-400" />,
  song_unpublished: <Pause className="size-4 text-amber-400" />,
  song_version_restored: <Save className="size-4 text-fuchsia-400" />,
  movie_song_created: <FileText className="size-4 text-cyan-400" />,
  movie_song_updated: <Edit className="size-4 text-violet-400" />,
  movie_song_deleted: <Trash2 className="size-4 text-red-400" />,
  draft_saved: <Save className="size-4 text-amber-400" />,
  default: <FileText className="size-4 text-violet-400" />,
};

const ACTION_LABELS: Record<string, string> = {
  song_created: "Song Created",
  song_updated: "Song Updated",
  song_deleted: "Song Deleted",
  song_published: "Song Published",
  song_unpublished: "Song Unpublished",
  song_version_restored: "Version Restored",
  movie_song_created: "Movie Song Created",
  movie_song_updated: "Movie Song Updated",
  movie_song_deleted: "Movie Song Deleted",
  draft_saved: "Draft Saved",
};

function formatTimeAgo(date: string): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return past.toLocaleDateString();
}

export function ActivityTimeline({
  activities = [],
  limit = 20,
  filterActions,
  showTime = true,
  loading = false,
}: ActivityTimelineProps) {
  const [visibleCount, setVisibleCount] = useState(limit);

  const filtered = filterActions
    ? activities.filter((a) => filterActions.includes(a.activity_type))
    : activities;

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const loadMore = () => {
    setVisibleCount((prev) => Math.min(prev + 10, filtered.length));
  };

  useEffect(() => {
    queueMicrotask(() => setVisibleCount(limit));
  }, [limit, activities]);

  return (
    <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 to-violet-950/20 p-6 backdrop-blur-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600">
          <Clock className="size-5 text-tx-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-tx-heading">Activity Timeline</h2>
          <p className="text-xs text-violet-300/70">Recent actions on this item</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-xl bg-violet-500/10 p-3">
              <div className="flex items-center gap-3">
                <div className="size-4 rounded-full bg-violet-500/30" />
                <div className="flex-1 space-y-1">
                  <div className="h-3 w-3/4 rounded bg-violet-500/30" />
                  <div className="h-2 w-1/2 rounded bg-violet-500/20" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="text-center text-sm text-violet-300/50 py-4">No activity yet</p>
      ) : (
        <div className="space-y-2">
          {visible.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start gap-3 rounded-xl border border-violet-500/10 bg-violet-950/20 p-3 transition-all hover:bg-violet-950/30"
            >
              <div className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-violet-950/40">
                {ACTION_ICONS[activity.activity_type] || ACTION_ICONS.default}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-tx-primary">
                  {ACTION_LABELS[activity.activity_type] || activity.activity_type}
                </p>
                {activity.activity_description && (
                  <p className="text-xs text-violet-300/70 mt-0.5 line-clamp-1">
                    {activity.activity_description}
                  </p>
                )}
                {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {Object.entries(activity.metadata).slice(0, 3).map(([key, value]) => (
                      <span
                        key={key}
                        className="text-[9px] text-violet-300/50 bg-violet-950/40 px-1.5 py-0.5 rounded"
                      >
                        {key}: {String(value).slice(0, 20)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {showTime && (
                <div className="flex items-center gap-1 text-[10px] text-violet-300/50">
                  <User className="size-3" />
                  <span>{formatTimeAgo(activity.created_at)}</span>
                </div>
              )}
            </div>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={loadMore}
              className="w-full rounded-xl border border-violet-500/20 bg-violet-950/30 py-2 text-center text-xs text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
