"use client";

import dynamic from "next/dynamic";
import { useAuth } from "@clerk/nextjs";
import { useShouldShowMusicPlayer } from "@/lib/hooks/useShouldShowMusicPlayer";
import { usePlaybackAuthFlush } from "@/lib/hooks/usePlaybackAuthFlush";
import { PlaybackAuthDialog } from "@/app/components/PlaybackAuthDialog";
import { AudioLabModal } from "@/components/player/AudioLab";
import { KeyboardShortcutsModal } from "@/components/player/KeyboardShortcutsModal";
import { SongCreditsDialog } from "@/components/player/SongCreditsDialog";
import { ConnectDeviceModal } from "@/components/connect/ConnectDeviceModal";

const MusicPlayer = dynamic(
  () => import("@/app/components/MusicPlayer").then((mod) => mod.default),
  { ssr: false }
);

export default function GlobalPlayer() {
  const shouldShow = useShouldShowMusicPlayer();
  const { isLoaded, isSignedIn } = useAuth();

  usePlaybackAuthFlush();

  return (
    <>
      {shouldShow && <MusicPlayer />}
      <PlaybackAuthDialog />
      {isLoaded && isSignedIn && (
        <>
          <AudioLabModal />
          <KeyboardShortcutsModal />
          <SongCreditsDialog />
          <ConnectDeviceModal />
        </>
      )}
    </>
  );
}
