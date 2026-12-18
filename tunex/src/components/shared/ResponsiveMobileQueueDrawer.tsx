"use client";

import { useState } from "react";
import {
  ListMusic,
  Play,
  Pause,
  Trash2,
  X,
  Disc3,
  Shuffle,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AudioVisualizer } from "@/components/shared/AudioVisualizer";
import { ArtworkImage } from "@/components/shared/ArtworkLoadingState";
import { formatDuration, cn } from "@/lib/utils";

export interface ResponsiveMobileQueueDrawerProps {
  trigger?: React.ReactNode;
  className?: string;
}

export function ResponsiveMobileQueueDrawer({
  trigger,
  className,
}: ResponsiveMobileQueueDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const songs = usePlayerStore((s) => s.songs);
  const setSongs = usePlayerStore((s) => s.setSongs);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const { playSong, togglePlay } = usePlaybackAccess();

  const handlePlaySongAt = (index: number) => {
    const selected = songs[index];
    if (selected) {
      void playSong(selected);
    }
  };

  const handleRemoveTrack = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = songs.filter((_, i) => i !== index);
    setSongs(updated);
  };

  const handleClearQueue = () => {
    if (currentSong) {
      setSongs([currentSong]);
    } else {
      setSongs([]);
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>
        {trigger || (
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-8 px-2.5 gap-1.5 rounded-xl border-[#263451] bg-[#111A32] text-xs font-semibold text-[#F8FAFC] hover:bg-[#17213B] hover:text-[#06B6D4] transition-all relative",
              className
            )}
            aria-label="Open Playback Queue"
          >
            <ListMusic className="size-3.5 text-[#06B6D4]" />
            <span>Queue</span>
            {songs.length > 0 && (
              <Badge className="size-4 p-0 rounded-full bg-[#06B6D4] text-[#080B16] font-mono text-[9px] grid place-items-center font-bold">
                {songs.length}
              </Badge>
            )}
          </Button>
        )}
      </DrawerTrigger>

      <DrawerContent className="max-h-[85vh] bg-[#090B1C]/98 border-t border-[#06B6D4]/30 backdrop-blur-3xl text-[#F8FAFC] p-4 sm:p-6 rounded-t-[32px]">
        {/* Top Header */}
        <DrawerHeader className="p-0 pb-3 flex items-center justify-between border-b border-[#263451]/70">
          <div>
            <DrawerTitle className="text-base sm:text-lg font-bold flex items-center gap-2 text-[#F8FAFC]">
              <ListMusic className="size-5 text-[#06B6D4]" />
              Playback Lineup
            </DrawerTitle>
            <DrawerDescription className="text-xs text-[#8291AA]">
              {songs.length} soundscapes in active sequence
            </DrawerDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleShuffle}
              className={cn(
                "h-8 px-2.5 rounded-xl text-xs gap-1",
                isShuffle
                  ? "bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/30"
                  : "text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
              )}
            >
              <Shuffle className="size-3.5" />
              <span className="hidden sm:inline">Shuffle</span>
            </Button>

            {songs.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearQueue}
                className="h-8 px-2 rounded-xl text-xs text-[#8291AA] hover:text-rose-400 hover:bg-rose-500/10"
              >
                Clear
              </Button>
            )}

            <DrawerClose asChild>
              <Button
                variant="ghost"
                size="sm"
                className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
              >
                <X className="size-4" />
              </Button>
            </DrawerClose>
          </div>
        </DrawerHeader>

        {/* Current Playing Track Banner */}
        {currentSong && (
          <div className="my-3 p-3 rounded-2xl border border-[#06B6D4]/30 bg-gradient-to-r from-[#6366F1]/10 via-[#06B6D4]/10 to-transparent flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-11 rounded-xl overflow-hidden shrink-0 border border-[#06B6D4]/30">
                <ArtworkImage
                  src={currentSong.image || currentSong.cover_url}
                  alt={currentSong.title}
                  className="size-full"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Badge className="bg-[#06B6D4]/20 text-[#06B6D4] border border-[#06B6D4]/40 text-[9px] px-1 py-0 h-3.5 font-bold uppercase tracking-wider">
                    Now Playing
                  </Badge>
                </div>
                <p className="text-xs font-bold text-[#F8FAFC] truncate">
                  {currentSong.title}
                </p>
                <p className="text-[11px] text-[#8291AA] truncate">
                  {currentSong.artist}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <AudioVisualizer
                mode="bars"
                barCount={10}
                height={26}
                className="w-16 bg-transparent border-0 p-0 hidden sm:flex"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => togglePlay()}
                className="size-9 rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white p-0 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
              >
                {isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 fill-current ml-0.5" />
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Queue Track List */}
        <ScrollArea className="h-[45vh] pr-2 mt-1">
          {songs.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-[#263451] bg-[#111A32]/30">
              <Disc3 className="size-8 text-[#06B6D4]/40 mx-auto mb-2 animate-spin duration-3000" />
              <p className="text-xs font-semibold text-[#F8FAFC]">Queue is empty</p>
              <p className="text-[10px] text-[#8291AA] mt-0.5">Explore songs and queue tracks to keep the vibe going</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {songs.map((song, index) => {
                const isCurrent = currentSong?.id === song.id;

                return (
                  <div
                    key={`${song.id}-${index}`}
                    onClick={() => handlePlaySongAt(index)}
                    className={cn(
                      "group flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer",
                      isCurrent
                        ? "bg-[#111A32] border-[#06B6D4]/40 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
                        : "bg-[#111A32]/50 border-[#263451]/60 hover:bg-[#17213B] hover:border-[#263451]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <span className="text-xs font-mono text-[#8291AA] w-4 text-center shrink-0">
                        {index + 1}
                      </span>
                      <div className="size-9 rounded-lg overflow-hidden shrink-0 border border-[#263451]">
                        <ArtworkImage
                          src={song.image || song.cover_url}
                          alt={song.title}
                          className="size-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-xs font-semibold truncate",
                            isCurrent ? "text-[#06B6D4]" : "text-[#F8FAFC] group-hover:text-[#06B6D4]"
                          )}
                        >
                          {song.title}
                        </p>
                        <p className="text-[10px] text-[#8291AA] truncate">
                          {song.artist}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {song.duration ? (
                        <span className="text-[10px] font-mono text-[#8291AA]">
                          {formatDuration(song.duration)}
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={(e) => handleRemoveTrack(index, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-[#8291AA] hover:text-rose-400 transition-opacity"
                        aria-label="Remove track from queue"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DrawerContent>
    </Drawer>
  );
}

export default ResponsiveMobileQueueDrawer;
