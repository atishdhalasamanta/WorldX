"use client";

import {
  Download,
  Heart,
  ListMusic,
  Loader2,
  Share2,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { usePlayerStore } from "@/lib/playerStore";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/playerStore";
import type { DownloadChoice } from "@/lib/hooks/useSongDownloader";
import { FullscreenThreeDotMenu } from "./FullscreenThreeDotMenu";

type FeatureActionsProps = {
  song: Song;
  isLiked: boolean;
  onLike: () => void;
  onQueue: () => void;
  onShare: () => void;
  onDownload: () => void;
  onDownloadChoice: (kind: DownloadChoice) => void | Promise<void>;
  canDownloadAudio: boolean;
  canDownloadVideo: boolean;
  isDownloading: "audio" | "video" | null;
  variant?: "row" | "compact";
  onOpenQueue?: () => void;
  onOpenShortcuts?: () => void;
  onOpenDetails?: () => void;
  container?: HTMLElement | null;
};

export function FeatureActions({
  song,
  isLiked,
  onLike,
  onQueue,
  onShare,
  onDownload,
  onDownloadChoice,
  canDownloadAudio,
  canDownloadVideo,
  isDownloading,
  variant = "row",
  onOpenQueue,
  onOpenShortcuts,
  onOpenDetails,
  container,
}: FeatureActionsProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2",
        variant === "row" && "mt-6 flex-wrap justify-center",
        variant === "compact" && "gap-1.5",
      )}
    >
      <ActionButton
        onClick={onLike}
        active={isLiked}
        activeColor="text-magenta-400"
        label={isLiked ? "Liked" : "Like"}
        icon={<Heart className={cn("size-4", isLiked && "fill-current")} />}
      />
      <ActionButton
        onClick={onQueue}
        label="Add to queue"
        icon={<ListMusic className="size-4" />}
      />
      <ActionButton
        onClick={() => {
          if (song) {
            usePlayerStore.getState().startTuneXFlow(song);
            toast.success("Started Song Radio", {
              description: `TuneX Flow is discovering tracks like "${song.title}"`,
            });
          }
        }}
        label="Song Radio"
        icon={<Radio className="size-4 text-cyan-400" />}
      />

      {(() => {
        const downloadDisabled = !canDownloadAudio && !canDownloadVideo;
        return (
          <>
            {downloadDisabled ? (
              <ActionButton
                onClick={() => undefined}
                disabled
                label="Download"
                icon={<Download className="size-4" />}
              />
            ) : canDownloadAudio && canDownloadVideo ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <ActionButton
                    onClick={() => undefined}
                    label="Download"
                    icon={
                      isDownloading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Download className="size-4" />
                      )
                    }
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="center"
                  sideOffset={8}
                  container={container}
                  className="min-w-[200px] border-white/10 bg-[#0A0B14]/95 text-tx-primary backdrop-blur-2xl"
                >
                  <DropdownMenuLabel className="text-[10px] uppercase tracking-[0.3em] text-tx-muted">
                    Download
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => void onDownloadChoice("audio")}
                    className="focus:bg-white/10 cursor-pointer"
                  >
                    <Download className="mr-2 size-4" /> Audio
                    {isDownloading === "audio" ? <Loader2 className="ml-auto size-3.5 animate-spin" /> : null}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => void onDownloadChoice("video")}
                    className="focus:bg-white/10 cursor-pointer"
                  >
                    <Download className="mr-2 size-4" /> Video
                    {isDownloading === "video" ? <Loader2 className="ml-auto size-3.5 animate-spin" /> : null}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <ActionButton
                onClick={onDownload}
                label="Download"
                icon={
                  isDownloading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Download className="size-4" />
                  )
                }
                disabled={isDownloading !== null}
              />
            )}
          </>
        );
      })()}

      <ActionButton
        onClick={onShare}
        label="Share"
        icon={<Share2 className="size-4" />}
      />

      <FullscreenThreeDotMenu
        song={song}
        isLiked={isLiked}
        onToggleLike={onLike}
        onOpenDetails={onOpenDetails}
        onOpenShortcuts={onOpenShortcuts}
        onOpenQueue={onOpenQueue}
        container={container}
        align="center"
        side="bottom"
        idPrefix="feature-actions"
      />
    </div>
  );
}

function ActionButton({
  onClick,
  active = false,
  activeColor = "text-violet-300",
  label,
  icon,
  disabled,
}: {
  onClick: () => void;
  active?: boolean;
  activeColor?: string;
  label: string;
  icon: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          variant="ghost"
          size="sm"
          className={cn(
            "h-10 gap-2 rounded-full border border-cyan-500/20 bg-cyan-950/20 px-4 text-xs font-semibold uppercase tracking-[0.15em] text-cyan-200/75 backdrop-blur-xl transition hover:bg-cyan-500/10 hover:text-cyan-100",
            active && activeColor,
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          {icon}
          <span className="hidden sm:inline">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

export default FeatureActions;
