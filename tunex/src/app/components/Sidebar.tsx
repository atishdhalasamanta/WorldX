"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUser, useClerk, UserButton } from "@clerk/nextjs";
import { performExplicitLogout } from "@/lib/auth/logout";
import { LogOut } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Home,
  Compass,
  Library,
  Heart,
  Clock,
  ListMusic,
  Disc3,
  Users,
  Settings,
  Plus,
  Shield,
  PanelLeftClose,
  ChevronDown,
  ChevronRight,
  Music,
  Sparkle,
  Play,
  Pause,
  BarChart3,
  Radio,
  Download,
  UserCheck,
} from "lucide-react";

import {
  Sidebar as ShadcnSidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TuneXBrand, TuneXIcon } from "@/components/ui/TuneXBrand";
import { CreatePlaylistDialog } from "@/components/playlist/CreatePlaylistDialog";
import { usePlayerStore } from "@/lib/playerStore";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  exact?: boolean;
}

const DISCOVER_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/moods", label: "Mood Discovery", icon: Sparkle },
  { href: "/listening-party", label: "Listening Rooms", icon: Radio },
  { href: "/social", label: "Social & Friends", icon: UserCheck },
];

const LIBRARY_ITEMS: NavItem[] = [
  { href: "/library", label: "Your Library", icon: Library },
  { href: "/favorites", label: "Liked Songs", icon: Heart },
  { href: "/recently-played", label: "Recently Played", icon: Clock },
  { href: "/playlists", label: "My Playlists", icon: ListMusic },
  { href: "/albums", label: "Albums", icon: Disc3 },
  { href: "/artists", label: "Artists", icon: Users },
  { href: "/download", label: "Offline Library", icon: Download },
  { href: "/wrapped", label: "TuneX Wrapped", icon: BarChart3 },
];

const PREFERENCE_ITEMS: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SimplePlaylist {
  id: string;
  title: string;
  cover_url?: string | null;
  song_count?: number;
}

export default function Sidebar({
  collapsible = "icon",
  className,
}: {
  collapsible?: "offcanvas" | "icon" | "none";
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoaded, isSignedIn } = useUser();
  const { signOut } = useClerk();
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // UI state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [playlistsExpanded, setPlaylistsExpanded] = useState(true);
  const [playlists, setPlaylists] = useState<SimplePlaylist[]>([]);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Player state for compact bottom player status
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const isCollapsed = mounted ? state === "collapsed" && !isMobile : false;

  // Safe Admin Role Check: Checks Clerk profile role and Admin cookie session
  useEffect(() => {
    let cancelled = false;

    async function checkRole() {
      // 1. Check via Supabase profiles if Clerk user is signed in
      if (user?.id) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("clerk_user_id", user.id)
            .maybeSingle();

          if (!cancelled && profile?.role === "admin") {
            setIsAdmin(true);
            return;
          }
        } catch {
          // ignore error
        }
      }

      // 2. Check admin session cookie endpoint as fallback
      try {
        const res = await fetch("/api/admin/session", { credentials: "include" });
        if (!cancelled && res.ok) {
          const json = await res.json().catch(() => null);
          if (json?.success && json?.admin) {
            setIsAdmin(true);
            return;
          }
        }
      } catch {
        // ignore error
      }

      if (!cancelled) {
        setIsAdmin(false);
      }
    }

    checkRole();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Safe Playlist Fetching via API (resilient against SSR and permission errors)
  const fetchPlaylists = useCallback(async () => {
    if (!isSignedIn) {
      setPlaylists([]);
      return;
    }

    setLoadingPlaylists(true);
    try {
      const res = await fetch("/api/playlists", { credentials: "include" });
      if (!res.ok) {
        setPlaylists([]);
        return;
      }
      const json = await res.json().catch(() => null);
      if (json?.success && json?.data?.userPlaylists) {
        const list = json.data.userPlaylists.map((p: Record<string, unknown>) => ({
          id: String(p.id),
          title: String(p.title || "Untitled Playlist"),
          cover_url: p.cover_url ? String(p.cover_url) : null,
          song_count: typeof p.song_count === "number" ? p.song_count : 0,
        }));
        setPlaylists(list);
      } else {
        setPlaylists([]);
      }
    } catch {
      setPlaylists([]);
    } finally {
      setLoadingPlaylists(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchPlaylists();
  }, [fetchPlaylists]);

  // Listen to global playlist creation / update events
  useEffect(() => {
    const handlePlaylistCreated = () => {
      fetchPlaylists();
    };
    window.addEventListener("tunex:playlist-created", handlePlaylistCreated);
    window.addEventListener("tunex:playlist-updated", handlePlaylistCreated);
    return () => {
      window.removeEventListener("tunex:playlist-created", handlePlaylistCreated);
      window.removeEventListener("tunex:playlist-updated", handlePlaylistCreated);
    };
  }, [fetchPlaylists]);

  // Route matching helper
  const isItemActive = (item: NavItem) => {
    if (item.exact) {
      return pathname === item.href;
    }
    if (item.href === "/") {
      return pathname === "/";
    }
    if (item.href.includes("?")) {
      const [base] = item.href.split("?");
      return pathname === base;
    }
    return pathname === item.href || (pathname.startsWith(item.href) && item.href !== "/");
  };

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleOpenCreateDialog = () => {
    if (!isSignedIn) {
      router.push("/user/login?redirect_url=/playlists");
      return;
    }
    setCreateDialogOpen(true);
  };

  return (
    <>
      <ShadcnSidebar
        collapsible={collapsible}
        className={cn(
          "border-r border-[#263451] bg-[#0B1020] backdrop-blur-2xl transition-[width] duration-300 ease-in-out select-none",
          className
        )}
      >
        {/* 1. Header with TuneX wordmark and collapse trigger */}
        <SidebarHeader
          suppressHydrationWarning
          className="h-14 sm:h-15 px-3 border-b border-[#263451] shrink-0 flex flex-row items-center justify-between"
        >
          {isCollapsed ? (
            <div className="flex items-center justify-center w-full">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={toggleSidebar}
                    className="group relative flex size-9 items-center justify-center rounded-xl p-0.5 outline-none hover:bg-[#17213B] focus-visible:ring-1 focus-visible:ring-[#06B6D4] transition-all cursor-pointer"
                    aria-label="Expand sidebar (Ctrl+B)"
                  >
                    <TuneXIcon size="sm" priority />
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={12}
                  className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 shadow-xl font-medium"
                >
                  Expand sidebar (Ctrl+B)
                </TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 w-full min-w-0">
              <div className="flex items-center min-w-0 flex-1">
                <TuneXBrand collapsed={false} onClick={handleNavigate} priority />
              </div>

              {!isMobile && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleSidebar}
                  className="size-7.5 shrink-0 rounded-lg text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B] transition-colors focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
                  aria-label="Collapse sidebar (Ctrl+B)"
                  title="Collapse sidebar (Ctrl+B)"
                >
                  <PanelLeftClose className="size-4" />
                </Button>
              )}
            </div>
          )}
        </SidebarHeader>

        {/* 2. Scrollable Navigation Content */}
        <SidebarContent className="p-2 space-y-3 scrollbar-hidden">
          {/* GROUP 1: DISCOVER */}
          <SidebarGroup className="py-1">
            {!isCollapsed && (
              <SidebarGroupLabel className="font-display text-[10px] uppercase font-bold tracking-wider text-[#8291AA] px-2.5 mb-1">
                Discover
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {DISCOVER_ITEMS.map((item) => {
                  const active = isItemActive(item);
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.href + item.label}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className={cn(
                          "relative rounded-xl transition-all duration-200 h-9 font-medium",
                          active
                            ? "bg-gradient-to-r from-[#6366F1]/20 via-[#6366F1]/15 to-[#06B6D4]/10 text-[#06B6D4] border border-[#263451] shadow-[0_0_15px_rgba(99,102,241,0.2)] font-semibold"
                            : "text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4]"
                        )}
                      >
                        <Link href={item.href} onClick={handleNavigate} className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "size-6 shrink-0 grid place-items-center rounded-lg transition-colors",
                              active
                                ? "text-[#06B6D4] bg-[#06B6D4]/15 shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                                : "text-[#8291AA] group-hover:text-[#06B6D4]"
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          {!isCollapsed && <span className="truncate text-xs">{item.label}</span>}
                          {!isCollapsed && active && (
                            <span className="ml-auto size-1.5 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06b6d4] shrink-0" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <Separator className="bg-[#263451]/60 my-1 mx-2" />

          {/* GROUP 2: YOUR LIBRARY */}
          <SidebarGroup className="py-1">
            {!isCollapsed ? (
              <div className="flex items-center justify-between px-2.5 mb-1.5">
                <SidebarGroupLabel className="font-display text-[10px] uppercase font-bold tracking-wider text-[#8291AA] p-0">
                  Your Library
                </SidebarGroupLabel>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handleOpenCreateDialog}
                      className="size-5 rounded flex items-center justify-center text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B] transition-colors cursor-pointer"
                      aria-label="Create Playlist"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-[#111A32] text-xs text-[#06B6D4] border border-[#263451]">
                    Create Playlist
                  </TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <div className="flex justify-center mb-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handleOpenCreateDialog}
                      className="size-7 rounded-lg flex items-center justify-center text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B] transition-colors cursor-pointer"
                      aria-label="Create Playlist"
                    >
                      <Plus className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-[#111A32] text-xs text-[#06B6D4] border border-[#263451]">
                    Create Playlist
                  </TooltipContent>
                </Tooltip>
              </div>
            )}

            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {LIBRARY_ITEMS.map((item) => {
                  const active = isItemActive(item);
                  const Icon = item.icon;
                  const isMyPlaylists = item.label === "My Playlists";

                  return (
                    <SidebarMenuItem key={item.href + item.label}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className={cn(
                          "relative rounded-xl transition-all duration-200 h-9 font-medium",
                          active
                            ? "bg-gradient-to-r from-[#6366F1]/20 via-[#6366F1]/15 to-[#06B6D4]/10 text-[#06B6D4] border border-[#263451] shadow-[0_0_15px_rgba(99,102,241,0.2)] font-semibold"
                            : "text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4]"
                        )}
                      >
                        <Link href={item.href} onClick={handleNavigate} className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "size-6 shrink-0 grid place-items-center rounded-lg transition-colors",
                              active
                                ? "text-[#06B6D4] bg-[#06B6D4]/15 shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                                : "text-[#8291AA] group-hover:text-[#06B6D4]"
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          {!isCollapsed && <span className="truncate text-xs">{item.label}</span>}
                          {!isCollapsed && active && (
                            <span className="ml-auto size-1.5 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06b6d4] shrink-0" />
                          )}
                          {!isCollapsed && isMyPlaylists && playlists.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setPlaylistsExpanded((prev) => !prev);
                              }}
                              className="ml-auto p-1 text-[#8291AA] hover:text-[#06B6D4] transition-colors"
                              title={playlistsExpanded ? "Collapse playlists" : "Expand playlists"}
                            >
                              {playlistsExpanded ? (
                                <ChevronDown className="size-3.5" />
                              ) : (
                                <ChevronRight className="size-3.5" />
                              )}
                            </button>
                          )}
                        </Link>
                      </SidebarMenuButton>

                      {/* Expandable Playlist Shortcuts (Expanded Desktop Mode) */}
                      {!isCollapsed && isMyPlaylists && playlistsExpanded && isSignedIn && (
                        <div className="pl-6 pr-1 pt-1 pb-1 space-y-0.5">
                          {loadingPlaylists ? (
                            <div className="space-y-1 py-1">
                              <div className="h-6 rounded-md bg-[#111A32] animate-pulse" />
                              <div className="h-6 rounded-md bg-[#111A32] animate-pulse" />
                            </div>
                          ) : playlists.length > 0 ? (
                            <div className="max-h-36 overflow-y-auto space-y-0.5 scrollbar-hidden pr-1">
                              {playlists.map((pl) => {
                                const plHref = `/playlists/${pl.id}`;
                                const isPlActive = pathname === plHref;
                                return (
                                  <Link
                                    key={pl.id}
                                    href={plHref}
                                    onClick={handleNavigate}
                                    className={cn(
                                      "flex items-center gap-2 rounded-lg px-2 py-1 text-xs transition-colors group",
                                      isPlActive
                                        ? "bg-[#17213B] text-[#06B6D4] font-medium border border-[#263451]"
                                        : "text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#17213B]/70"
                                    )}
                                  >
                                    <div className="relative size-4 rounded overflow-hidden shrink-0 bg-[#0E1528] grid place-items-center">
                                      {pl.cover_url ? (
                                        <SafeImage
                                          src={pl.cover_url}
                                          alt={pl.title}
                                          fill
                                          unoptimized
                                          className="object-cover"
                                        />
                                      ) : (
                                        <Music className="size-2.5 text-[#8291AA] group-hover:text-[#06B6D4]" />
                                      )}
                                    </div>
                                    <span className="truncate flex-1 text-[11px]">{pl.title}</span>
                                    {typeof pl.song_count === "number" && pl.song_count > 0 && (
                                      <span className="text-[9px] font-mono text-[#64748B]">
                                        {pl.song_count}
                                      </span>
                                    )}
                                  </Link>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="px-2 py-1.5 rounded-lg bg-[#111A32]/60 border border-[#263451]/60 text-center">
                              <p className="text-[10px] text-[#8291AA] mb-1">No playlists yet</p>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={handleOpenCreateDialog}
                                className="h-5 px-2 text-[10px] text-[#06B6D4] hover:bg-[#06B6D4]/20 rounded"
                              >
                                + Create One
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <Separator className="bg-[#263451]/60 my-1 mx-2" />

          {/* GROUP 3: PREFERENCES */}
          <SidebarGroup className="py-1">
            {!isCollapsed && (
              <SidebarGroupLabel className="font-display text-[10px] uppercase font-bold tracking-wider text-[#8291AA] px-2.5 mb-1">
                Preferences
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {PREFERENCE_ITEMS.map((item) => {
                  const active = isItemActive(item);
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.href + item.label}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className={cn(
                          "relative rounded-xl transition-all duration-200 h-9 font-medium",
                          active
                            ? "bg-gradient-to-r from-[#6366F1]/20 via-[#6366F1]/15 to-[#06B6D4]/10 text-[#06B6D4] border border-[#263451] shadow-[0_0_15px_rgba(99,102,241,0.2)] font-semibold"
                            : "text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4]"
                        )}
                      >
                        <Link href={item.href} onClick={handleNavigate} className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "size-6 shrink-0 grid place-items-center rounded-lg transition-colors",
                              active
                                ? "text-[#06B6D4] bg-[#06B6D4]/15 shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                                : "text-[#8291AA] group-hover:text-[#06B6D4]"
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          {!isCollapsed && <span className="truncate text-xs">{item.label}</span>}
                          {!isCollapsed && active && (
                            <span className="ml-auto size-1.5 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06b6d4] shrink-0" />
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* GROUP 4: ADMIN PORTAL (strictly shown for authenticated administrators) */}
          {isAdmin && (
            <>
              <Separator className="bg-[#263451]/60 my-1 mx-2" />
              <SidebarGroup className="py-1">
                {!isCollapsed && (
                  <SidebarGroupLabel className="text-[10px] font-bold text-[#06B6D4] uppercase tracking-widest px-2.5 mb-1">
                    Administration
                  </SidebarGroupLabel>
                )}
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname.startsWith("/admin")}
                        tooltip="Admin Portal"
                        className="rounded-xl text-[#B8C4D9] hover:text-[#06B6D4] hover:bg-[#06B6D4]/10 h-9"
                      >
                        <Link href="/admin" onClick={handleNavigate} className="flex items-center gap-2.5">
                          <div className="size-6 shrink-0 grid place-items-center rounded-lg text-[#06B6D4] bg-[#06B6D4]/10">
                            <Shield className="size-4" />
                          </div>
                          {!isCollapsed && (
                            <span className="font-medium truncate text-xs">Admin Portal</span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          )}
        </SidebarContent>

        {/* 3. Footer: Compact Player Status + User / Branding Area */}
        <SidebarFooter className="p-2.5 pb-4 sm:p-3 sm:pb-3 border-t border-[#263451] bg-[#0B1020] shrink-0 space-y-2">
          {/* A. Compact Player Status (Shows only when signed in and audio track is active) */}
          {mounted && isLoaded && isSignedIn && currentSong && (
            <div
              className={cn(
                "rounded-xl border border-[#263451] bg-[#111A32]/90 p-2 shadow-lg transition-all",
                isCollapsed ? "flex flex-col items-center justify-center p-1.5" : ""
              )}
            >
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => togglePlay()}
                      className="size-8 rounded-lg overflow-hidden relative group bg-[#080B16] flex items-center justify-center border border-[#263451]"
                      aria-label={isPlaying ? "Pause track" : "Play track"}
                    >
                      {currentSong.image ? (
                        <SafeImage
                          src={currentSong.image}
                          alt={currentSong.title}
                          fill
                          unoptimized
                          className={cn("object-cover", isPlaying && "opacity-80")}
                        />
                      ) : (
                        <Music className="size-4 text-[#06B6D4]" />
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        {isPlaying ? (
                          <Pause className="size-3.5 text-white" />
                        ) : (
                          <Play className="size-3.5 text-[#06B6D4] ml-0.5" />
                        )}
                      </div>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-[#111A32] border-[#263451] text-xs">
                    <p className="font-semibold text-white truncate max-w-[150px]">{currentSong.title}</p>
                    <p className="text-[10px] text-[#8291AA] truncate">{currentSong.artist}</p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative size-8 rounded-lg overflow-hidden shrink-0 bg-[#080B16] border border-[#263451]">
                    {currentSong.image ? (
                      <SafeImage
                        src={currentSong.image}
                        alt={currentSong.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <Music className="size-4 text-[#06B6D4] m-2" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs font-semibold text-white leading-tight">
                      {currentSong.title}
                    </p>
                    <p className="truncate text-[10px] text-[#8291AA] leading-tight">
                      {currentSong.artist}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => togglePlay()}
                    className="size-7 rounded-lg text-[#06B6D4] hover:bg-[#06B6D4]/15 shrink-0"
                    aria-label={isPlaying ? "Pause track" : "Play track"}
                  >
                    {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5 ml-0.5" />}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* B. User Account / Loading / Guest Tier */}
          {!mounted || !isLoaded ? (
            <div className="rounded-xl border border-[#263451] bg-[#111A32]/70 p-2 animate-pulse space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-lg bg-[#6366F1]/20 shrink-0" />
                {!isCollapsed && (
                  <div className="flex-1 space-y-1">
                    <div className="h-3 w-20 rounded bg-[#06B6D4]/20" />
                    <div className="h-2 w-14 rounded bg-[#6366F1]/15" />
                  </div>
                )}
              </div>
            </div>
          ) : isSignedIn ? (
            /* Logged In */
            isCollapsed ? (
              <div className="flex items-center justify-center py-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="size-7 rounded-lg overflow-hidden ring-1 ring-[#06B6D4]/40 cursor-pointer">
                      <UserButton
                        appearance={{
                          elements: {
                            avatarBox: "size-7",
                          },
                        }}
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    sideOffset={12}
                    className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 font-medium"
                  >
                    {user.fullName || "Your Account"} · WorldX
                  </TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <div className="space-y-1.5 rounded-xl border border-[#263451] bg-[#111A32] p-2 transition-colors hover:border-[#6366F1]/40">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-7 shrink-0 rounded-lg overflow-hidden ring-1 ring-[#06B6D4]/40">
                    <UserButton
                      appearance={{
                        elements: {
                          avatarBox: "size-7",
                        },
                      }}
                    />
                  </div>
                  <Link
                    href="/profile"
                    onClick={handleNavigate}
                    className="min-w-0 flex-1 hover:text-[#06B6D4] transition-colors"
                  >
                    <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                      {user.fullName || user.firstName || "Listener"}
                    </p>
                    <p className="truncate text-[9.5px] font-mono text-[#06B6D4]">
                      {isAdmin ? "Administrator" : "TuneX Member"}
                    </p>
                  </Link>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => {
                          void performExplicitLogout({
                            signOut,
                            userId: user.id,
                            redirectTo: "/user/login",
                            onNavigate: (path) => router.push(path),
                          });
                        }}
                        className="grid size-7 shrink-0 place-items-center rounded-lg text-[#8291AA] hover:bg-rose-500/15 hover:text-rose-400 transition-colors cursor-pointer"
                        aria-label="Sign Out"
                      >
                        <LogOut className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-[#111A32] text-rose-300 border border-[#263451] text-xs z-50">
                      Sign Out
                    </TooltipContent>
                  </Tooltip>
                </div>
                <p className="text-[9.5px] font-mono text-[#8291AA] text-center select-none pt-0.5 border-t border-[#263451]">
                  TuneX made by <span className="text-[#06B6D4] font-semibold">WorldX</span>
                  {" • Powered by "}
                  <span className="text-[#06B6D4] font-semibold">WorldX Team</span>
                </p>
              </div>
            )
          ) : (
            /* Logged Out */
            isCollapsed ? (
              <div className="flex items-center justify-center py-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href="/user/login"
                      onClick={handleNavigate}
                      className="grid size-7 place-items-center rounded-lg border border-[#263451] bg-[#111A32] text-[#06B6D4]"
                      aria-label="Sign In"
                    >
                      <Sparkle className="size-3.5" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    sideOffset={12}
                    className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 font-medium"
                  >
                    Sign In · TuneX · WorldX
                  </TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <div className="rounded-xl border border-[#263451] bg-[#111A32] p-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-[#06B6D4] animate-pulse" />
                    <span className="text-[11px] text-[#F8FAFC] font-medium">TuneX Stream</span>
                  </div>
                  <Link
                    href="/user/login"
                    onClick={handleNavigate}
                    className="text-[9.5px] font-mono text-[#06B6D4] font-semibold px-2 py-0.5 rounded bg-[#06B6D4]/10 hover:bg-[#06B6D4]/20 border border-[#06B6D4]/30 transition-colors"
                  >
                    Sign In
                  </Link>
                </div>
                <p className="text-[9.5px] font-mono text-[#8291AA] text-center select-none pt-0.5 border-t border-[#263451]">
                  TuneX made by <span className="text-[#06B6D4] font-semibold">WorldX</span>
                  {" • Powered by "}
                  <span className="text-[#06B6D4] font-semibold">WorldX Team</span>
                </p>
              </div>
            )
          )}
        </SidebarFooter>
      </ShadcnSidebar>

      {/* 4. Global Create Playlist Dialog Modal */}
      <CreatePlaylistDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={(created) => {
          fetchPlaylists();
          handleNavigate();
          router.push(`/playlists/${created.id}`);
        }}
      />
    </>
  );
}
