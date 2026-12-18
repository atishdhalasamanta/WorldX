"use client";

import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { Music2, ListMusic, Heart, Clock, BarChart3, MessageSquare, FileWarning } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  variant?: "default" | "compact" | "fullscreen";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  variant = "default",
}: EmptyStateProps) {
  const sizeClasses = {
    default: "p-8",
    compact: "p-4",
    fullscreen: "min-h-[60vh] p-8",
  };

  const iconSizes = {
    default: "size-16",
    compact: "size-10",
    fullscreen: "size-20",
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#263451] bg-[#0D1426]/70 backdrop-blur-xl text-center",
        sizeClasses[variant],
        className
      )}
    >
      {Icon && (
        <div className={cn("mb-4 grid place-items-center rounded-2xl bg-gradient-to-br from-[#6366F1]/15 to-[#06B6D4]/15 border border-[#06B6D4]/30 shadow-[0_0_20px_rgba(6,182,212,0.15)]", iconSizes[variant])}>
          <Icon className={cn("text-[#06B6D4]", variant === "default" ? "size-8" : variant === "compact" ? "size-5" : "size-10")} />
        </div>
      )}
      <h3 className={cn("font-display font-bold text-[#F8FAFC]", variant === "compact" ? "text-sm mb-1" : "text-lg mb-2")}>{title}</h3>
      {description && (
        <p className={cn("text-[#8291AA] max-w-md", variant === "compact" ? "text-xs" : "text-sm")}>{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface EmptyStateListProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  items?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyStateList({ icon: Icon, title, description, items, action }: EmptyStateListProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-violet-500/20 bg-[#0f021a]/[0.02] p-8 text-center">
      {Icon && (
        <div className="mb-4 grid size-16 place-items-center rounded-full bg-violet-950/40">
          <Icon className="size-8 text-violet-300/50" />
        </div>
      )}
      <h3 className="mb-2 text-lg font-semibold text-tx-heading">{title}</h3>
      {description && <p className="mb-4 max-w-md text-sm text-violet-300/70">{description}</p>}
      {items && <div className="w-full max-w-md space-y-2 mb-4">{items}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export const EmptySongState = (props: { onCreate?: () => void }) => (
  <EmptyState icon={Music2} title="No songs yet" description="Start building your music collection" action={props.onCreate ? <button onClick={props.onCreate} className="...">Create</button> : undefined} />
);

export const EmptyPlaylistState = (props: { onCreate?: () => void }) => (
  <EmptyState icon={ListMusic} title="No playlists" description="Create your first playlist to get started" action={props.onCreate ? <button onClick={props.onCreate} className="...">Create Playlist</button> : undefined} />
);

export const EmptyFavoritesState = () => (
  <EmptyState icon={Heart} title="No favorites yet" description="Songs you like will appear here" />
);

export const EmptyHistoryState = () => (
  <EmptyState icon={Clock} title="No listening history" description="Songs you play will show up here" />
);

export const EmptyQueueState = () => (
  <EmptyState icon={ListMusic} title="Queue is empty" description="Add songs to your queue to start listening" />
);

export const EmptyReportsState = () => (
  <EmptyState icon={BarChart3} title="No reports yet" description="Reported content will appear here" />
);

export const EmptyFusionMessagesState = () => (
  <EmptyState icon={MessageSquare} title="No messages yet" description="Start a conversation in your fusion" />
);

export const EmptyErrorState = ({ message }: { message?: string }) => (
  <EmptyState icon={FileWarning} title="Something went wrong" description={message || "An unexpected error occurred"} />
);
