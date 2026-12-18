"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { History, RefreshCw, GitMerge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import SongForm from "@/components/admin/SongForm";
import { getSongById, type Song } from "@/app/admin/actions/songs";
import {
  getSongVersions,
  restoreSongVersion,
  type SongVersion,
} from "@/app/admin/actions/versions";
import {
  getActivityLogForSong,
  type ActivityLogEntry,
} from "@/app/admin/actions/activity-log";
import { ActivityTimeline } from "@/components/admin/studio/ActivityTimeline";
import { StudioShell } from "@/components/admin/studio/StudioShell";
import { StudioSection } from "@/components/admin/studio/StudioSection";
import { UnsavedChangesDialog } from "@/components/admin/edit";

interface VersionHistoryItemProps {
  version: SongVersion;
  isActive: boolean;
  onSelect: (version: SongVersion) => void;
  onRestore: (version: SongVersion) => void;
  isRestoring: boolean;
}

function VersionHistoryItem({
  version,
  isActive,
  onSelect,
  onRestore,
  isRestoring,
}: VersionHistoryItemProps) {
  const createdDate = new Date(version.created_at);
  const formattedDate = createdDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const changedFields = (version.changed_fields || []).slice(0, 5);
  const hasMoreFields = (version.changed_fields || []).length > 5;

  const changeReason = version.change_reason;
  const isRestore = changeReason?.startsWith("Restored");

  return (
    <div
      onClick={() => onSelect(version)}
      className={`cursor-pointer rounded-xl border p-4 transition-all ${
        isActive
          ? "border-cyan-500/40 bg-cyan-500/5"
          : "border-violet-500/20 bg-violet-950/20 hover:bg-violet-950/30 hover:border-violet-500/30"
      }}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-cyan-400">
              v{version.version_number}
            </span>
            {isRestore && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-400">
                <GitMerge className="size-3" />
                Restored
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-violet-300/70">{formattedDate}</p>
          {changeReason && !isRestore && (
            <p className="mt-2 text-xs text-violet-300/50 line-clamp-1">
              {changeReason}
            </p>
          )}
          {changedFields.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {changedFields.map((field) => (
                <span
                  key={field}
                  className="rounded-md bg-violet-950/40 px-1.5 py-0.5 text-[10px] text-violet-300/50"
                >
                  {field.replace(/_/g, " ")}
                </span>
              ))}
              {hasMoreFields && (
                <span className="rounded-md bg-violet-950/40 px-1.5 py-0.5 text-[10px] text-violet-400/50">
                  +{(version.changed_fields || []).length - 5} more
                </span>
              )}
            </div>
          )}
        </div>
        {!isRestore && (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              onRestore(version);
            }}
            disabled={isRestoring}
            className="shrink-0 border border-violet-500/20 bg-violet-950/40 text-xs text-violet-200/90 hover:bg-violet-950/30"
          >
            {isRestoring ? (
              <RefreshCw className="size-3 animate-spin" />
            ) : (
              <>
                <RefreshCw className="mr-1 size-3" />
                Restore
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

function VersionsPanel({
  songId,
  onVersionRestored,
}: {
  songId: string;
  onVersionRestored?: () => void;
}) {
  const [versions, setVersions] = useState<SongVersion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;

    async function loadVersions() {
      setIsLoading(true);
      try {
        const data = await getSongVersions(songId);
        if (!cancelled) setVersions(data);
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error ? error.message : "Failed to load versions";
          toast({
            title: "Error",
            description: message,
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadVersions();

    return () => {
      cancelled = true;
    };
  }, [songId, toast]);

  const handleRestore = useCallback(
    async (version: SongVersion) => {
      if (
        !confirm(
          `Restore to version ${version.version_number}? This will create a new version snapshot.`,
        )
      ) {
        return;
      }
      setRestoringId(version.id);
      try {
        const result = await restoreSongVersion(songId, version.id);
        if (result.success) {
          toast({
            title: "Version Restored",
            description: `Successfully restored to version ${version.version_number}`,
          });
          onVersionRestored?.();
          window.location.reload();
        } else {
          throw new Error(result.error || "Restore failed");
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to restore version";
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        });
      } finally {
        setRestoringId(null);
      }
    },
    [songId, toast, onVersionRestored],
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-violet-500/20 bg-violet-950/40 p-4 animate-pulse"
          >
            <div className="h-4 w-24 rounded bg-violet-500/30" />
            <div className="mt-2 h-3 w-full rounded bg-violet-500/20" />
          </div>
        ))}
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="text-center py-8">
        <History className="mx-auto size-8 text-violet-300/50 mb-2" />
        <p className="text-sm text-violet-300/70">No version history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[500px] overflow-y-auto">
      {versions.map((version) => (
        <VersionHistoryItem
          key={version.id}
          version={version}
          isActive={false}
          onSelect={() => {}}
          onRestore={handleRestore}
          isRestoring={restoringId === version.id}
        />
      ))}
    </div>
  );
}

export default function EditSongPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { id } = React.use(params);
  const songId = id;

  const [song, setSong] = useState<Song | null>(null);
  const [isLoadingSong, setIsLoadingSong] = useState(true);
  const [versionsRefreshKey, setVersionsRefreshKey] = useState(0);
  const [activityData, setActivityData] = useState<ActivityLogEntry[]>([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  useEffect(() => {
    if (!songId) return;

    let cancelled = false;

    async function loadSong() {
      setIsLoadingSong(true);
      try {
        const data = await getSongById(songId);
        if (!cancelled && data) {
          setSong(data);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to load song";
          toast({
            title: "Error",
            description: message,
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSong(false);
        }
      }
    }

    async function loadActivity() {
      setIsLoadingActivity(true);
      try {
        const data = await getActivityLogForSong(songId);
        setActivityData(data);
      } catch {
        // Silently fail
      } finally {
        setIsLoadingActivity(false);
      }
    }

    loadSong();
    loadActivity();

    return () => {
      cancelled = true;
    };
  }, [songId, toast]);

  const handleSuccess = (data: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string | null;
    duration?: number | null;
  }) => {
    toast({
      title: "Song updated",
      description: `"${data.title}" has been saved successfully.`,
    });
    router.push("/admin/songs");
  };

  const handleCancel = () => {
    setShowCancelDialog(true);
  };

  if (isLoadingSong) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#111A32] to-[#0d0d2b]">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-cyan-500/30 blur-xl opacity-50 animate-pulse" />
          <div className="size-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!song) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#111A32] to-[#0d0d2b]">
        <div className="max-w-md rounded-2xl border border-violet-500/20 bg-violet-950/40 p-8 text-center">
          <p className="text-violet-300/70">Song not found</p>
          <Button
            onClick={() => router.push("/admin/songs")}
            className="mt-4 bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-600 hover:to-violet-700"
          >
            Back to Songs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <StudioShell
        title={song?.title || "Edit Song"}
        subtitle={song ? `Edit "${song.title}"` : undefined}
        mode="edit"
        status={song?.published ? "Published" : "Draft"}
        onCancel={handleCancel}
        sidebar={
          <div className="space-y-4">
            <StudioSection
              title="Version History"
              icon={<History className="size-5 text-cyan-400" />}
            >
              <VersionsPanel
                songId={songId}
                key={versionsRefreshKey}
                onVersionRestored={() => {
                  setVersionsRefreshKey((k) => k + 1);
                  window.location.reload();
                }}
              />
            </StudioSection>

            <StudioSection
              title="Activity Log"
              icon={<History className="size-5 text-violet-400" />}
            >
              <ActivityTimeline
                activities={activityData}
                loading={isLoadingActivity}
              />
            </StudioSection>
          </div>
        }
      >
        <SongForm
          mode="edit"
          songId={songId}
          initialData={
            song as Partial<Song> & {
              id?: string;
              custom_theme?: string | null;
            }
          }
          onSuccess={handleSuccess}
          onCancel={handleCancel}
          redirectPath="/admin/songs"
        />
      </StudioShell>

      <UnsavedChangesDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={() => router.push("/admin/songs")}
      />
    </>
  );
}
