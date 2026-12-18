"use client";

import Navbar from "@/app/components/Navbar";
import Sidebar from "@/app/components/Sidebar";
import BottomNav from "@/app/components/BottomNav";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import MainLayoutFooter from "@/app/components/MainLayoutFooter";
import { LyricsPanel } from "@/components/player/LyricsPanel";
import { SidebarProvider } from "@/components/ui/sidebar";
import { usePlayerStore } from "@/lib/playerStore";
import { useShouldShowMusicPlayer } from "@/lib/hooks/useShouldShowMusicPlayer";
import { seekActiveMedia } from "@/lib/playback/timeline";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const shouldShowPlayer = useShouldShowMusicPlayer();
  const showLyrics = usePlayerStore((state) => state.showLyrics);
  const currentSong = usePlayerStore((state) => state.currentSong);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const setShowLyrics = usePlayerStore((state) => state.setShowLyrics);

  const canShowLyrics = Boolean(shouldShowPlayer && showLyrics && currentSong);

  const handleSeek = (time: number) => {
    seekActiveMedia(time);
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="relative min-h-dvh w-full bg-[#080b16] flex text-tx-primary">
        {/* Futuristic atmospheric ambient lighting */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.12),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(6,182,212,0.08),transparent_50%),linear-gradient(135deg,#080b16,#0d1224)] pointer-events-none" />

        {/* Collapsible Persistent Sidebar */}
        <Sidebar collapsible="icon" />

        {/* Main Content Area - dynamically adapts to sidebar collapse and lyrics panel */}
        <div
          className={`flex flex-1 flex-col min-w-0 transition-all duration-300 ease-in-out ${
            canShowLyrics ? "xl:mr-[420px]" : ""
          }`}
        >
          {/* Top Navbar */}
          <Navbar />

          {/* Page Body Content */}
          <main className="flex-1 min-w-0 flex flex-col overflow-y-auto overflow-x-hidden scrollbar-hidden">
            <div className="flex-1 w-full pb-8 md:pb-12">
              <ErrorBoundary>{children}</ErrorBoundary>
            </div>

            {/* Footer with dynamic spacing: only reserve player clearance when player is visible */}
            <div
              className={`mt-auto shrink-0 ${
                shouldShowPlayer ? "pb-[120px] md:pb-[96px]" : "pb-[76px] md:pb-0"
              }`}
            >
              <MainLayoutFooter />
            </div>
          </main>
        </div>

        {/* Mobile Fixed Bottom Navigation */}
        <BottomNav />

        {/* Lyrics Sidebar (fixed right panel when active and authenticated) */}
        {canShowLyrics && currentSong && (
          <LyricsPanel
            song={currentSong}
            currentTime={currentTime}
            isOpen={showLyrics}
            onClose={() => setShowLyrics(false)}
            onSeek={handleSeek}
            variant="sidebar"
          />
        )}
      </div>
    </SidebarProvider>
  );
}
