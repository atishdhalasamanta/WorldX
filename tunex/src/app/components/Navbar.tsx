"use client";

import { useEffect, useState, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { useUser, useClerk, UserButton } from "@clerk/nextjs";
import { performExplicitLogout } from "@/lib/auth/logout";
import {
  Search,
  Headphones,
  Download,
  LogIn,
  LogOut,
  Bell,
  User,
  Heart,
  Library,
  Settings,
  Sparkles,
  Command,
  ChevronLeft,
  ChevronRight,
  Menu,
  Compass,
  Disc3,
  ListMusic,
  Home,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { NotificationPanel } from "@/components/shared/NotificationPanel";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { TuneXBrand } from "@/components/ui/TuneXBrand";
import { NetworkStatusIndicator, OfflineNoticeBanner } from "@/components/ui/network-status-indicator";
import { FeedbackModal } from "@/components/ui/feedback-modal";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from "@/components/ui/drawer";
import { MessageSquareHeart } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const { state, isMobile } = useSidebar();
  const isSidebarCollapsed = state === "collapsed" && !isMobile;

  // Search state
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Notifications state
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Feedback modal state
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Mount detection & unified Ctrl+K / Cmd+K keyboard shortcut
  useEffect(() => {
    queueMicrotask(() => { setMounted(true); });

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !e.repeat) {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === "/" && !isInput && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    };

    const handleOpenSearch = () => setCommandPaletteOpen(true);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-search-palette", handleOpenSearch);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-search-palette", handleOpenSearch);
    };
  }, []);

  // Derive dynamic breadcrumb label based on active route
  const breadcrumb = useMemo(() => {
    if (pathname === "/") return "Home";
    if (pathname.startsWith("/explore")) return "Explore";
    if (pathname.startsWith("/search")) return "Search";
    if (pathname.startsWith("/library")) return "Your Library";
    if (pathname.startsWith("/favorites")) return "Liked Songs";
    if (pathname.startsWith("/playlists")) return "Playlists";
    if (pathname.startsWith("/albums")) return "Albums";
    if (pathname.startsWith("/artists")) return "Artists";
    if (pathname.startsWith("/discover")) return "Genres & Moods";
    if (pathname.startsWith("/release-radar")) return "New Releases";
    if (pathname.startsWith("/playlist-studio")) return "Playlist Studio";
    if (pathname.startsWith("/music-dna")) return "Music DNA";
    if (pathname.startsWith("/party-mix")) return "Party Mix";
    if (pathname.startsWith("/listening-party")) return "Listening Party";
    if (pathname.startsWith("/profile")) return "Profile";
    if (pathname.startsWith("/settings")) return "Settings";
    if (pathname.startsWith("/support")) return "Support";
    if (pathname.startsWith("/download")) return "Download";
    const segment = pathname.split("/").filter(Boolean)[0] || "";
    return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ");
  }, [pathname]);

  return (
    <div className="sticky top-0 z-40 w-full">
      <OfflineNoticeBanner />
      <nav className="flex h-14 sm:h-15 w-full items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 lg:px-6 bg-[#0D1426]/95 backdrop-blur-xl border-b border-[#263451] select-none">
      {/* 1. Left Section: Sidebar Toggle Button + History Buttons + Contextual Breadcrumb / Compact Brand */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Toggle Button + Brand: visible on mobile (< md) or desktop when sidebar is collapsed */}
        <div
          suppressHydrationWarning
          className={cn(
            "items-center gap-2",
            mounted && isSidebarCollapsed ? "flex" : "flex md:hidden"
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger className="size-8.5 rounded-xl border border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:bg-[#17213B] hover:border-[#6366F1]/50 transition-all focus-visible:ring-1 focus-visible:ring-[#06B6D4]" />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50">
              Expand Sidebar (Ctrl+B)
            </TooltipContent>
          </Tooltip>

          <TuneXBrand compact={true} />
        </div>

        {/* History Navigation: Back & Forward buttons */}
        <div className="hidden sm:flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
                className="size-8 rounded-xl border border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:bg-[#17213B] hover:border-[#6366F1]/40 transition-colors"
                aria-label="Go back"
              >
                <ChevronLeft className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50">
              Go Back
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.history.forward();
                  }
                }}
                className="size-8 rounded-xl border border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:bg-[#17213B] hover:border-[#6366F1]/40 transition-colors"
                aria-label="Go forward"
              >
                <ChevronRight className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50">
              Go Forward
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Breadcrumb Navigation (shadcn/ui Breadcrumb) */}
        <Breadcrumb className="hidden md:flex items-center">
          <BreadcrumbList className="gap-1.5 text-xs">
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="flex items-center gap-2 text-[#B8C4D9] hover:text-[#06B6D4] transition-colors">
                <Logo variant="icon" size={18} priority alt="TuneX Logo" unoptimized />
                <span className="font-display font-semibold tracking-normal">TuneX</span>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[#263451]" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-display font-semibold tracking-normal text-[#06B6D4]">
                {breadcrumb}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* 2. Center Section: Unified Cyber Command Search Launcher (hidden on dedicated /search page to prevent duplicate search inputs) */}
      {!pathname.startsWith("/search") && (
        <div className="relative flex-1 flex justify-center max-w-xs sm:max-w-md lg:max-w-lg mx-2 min-w-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className={cn(
              "group relative flex items-center h-9 sm:h-9.5 w-full rounded-xl border border-[#263451] bg-[#111A32]/90 px-3 shadow-[0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-200",
              "hover:border-[#06B6D4]/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.25)] hover:ring-1 hover:ring-[#06B6D4]/30 text-left cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
            )}
            aria-label="Open TuneX Cyber Command Search (Ctrl+K)"
          >
            <div className="grid size-6 place-items-center text-[#06B6D4] group-hover:text-cyan-200 transition-colors shrink-0">
              <Search className="size-3.5 drop-shadow-[0_0_6px_rgba(6,182,212,0.6)]" />
            </div>

            <span className="min-w-0 flex-1 px-2 font-sans text-xs sm:text-sm font-medium text-[#8291AA] group-hover:text-[#B8C4D9] truncate select-none">
              Search songs, artists, albums, playlists...
            </span>

            <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono text-[#06B6D4] bg-[#06B6D4]/10 border border-[#263451] rounded-md shadow-[0_0_8px_rgba(6,182,212,0.2)] shrink-0 select-none">
              <Command className="size-2.5" />
              <span>K</span>
            </span>
          </button>
        </div>
      )}

      {/* 3. Right Section: Global Actions (Support, Download, Notifications, Single Sign In / Profile) */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="hidden lg:flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Link href="/support">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 gap-1.5 rounded-xl text-xs font-medium text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4] transition-colors"
                >
                  <Headphones className="size-3.5 text-[#06B6D4]" />
                  <span>Support</span>
                </Button>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 shadow-xl">
              TuneX Support & Help Center
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Link href="/download">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 gap-1.5 rounded-xl text-xs font-medium text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4] transition-colors"
                >
                  <Download className="size-3.5 text-[#06B6D4]" />
                  <span>Download</span>
                </Button>
              </Link>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 shadow-xl">
              Download TuneX Desktop / Mobile
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Real-time Network & Latency Indicator */}
        <NetworkStatusIndicator showLatency />

        {/* Working Notification Panel Toggle with Tooltip */}
        <div className="relative">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                className="relative size-9 rounded-xl border border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:bg-[#17213B] hover:text-[#06B6D4] hover:border-[#6366F1]/50 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 size-3.5 grid place-items-center rounded-full bg-[#06B6D4] text-[9px] font-bold text-black shadow-[0_0_8px_#06b6d4]">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8} className="bg-[#111A32] text-[#06B6D4] border border-[#263451] text-xs z-50 shadow-xl">
              Notifications
            </TooltipContent>
          </Tooltip>

          <AnimatePresence>
            {notificationsOpen && (
              <NotificationPanel
                onClose={() => setNotificationsOpen(false)}
                onUnreadChange={setUnreadCount}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Auth State: Exactly One Prominent Sign In Button or Profile Dropdown */}
        {!isLoaded ? (
          <div className="h-8 w-20 animate-pulse rounded-xl bg-white/[0.04]" />
        ) : isSignedIn ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-[#263451] bg-[#111A32] p-1 pl-2 hover:border-[#06B6D4]/50 hover:bg-[#17213B] transition-all outline-none"
                aria-label="User Account Menu"
              >
                <span className="text-xs font-semibold text-[#F8FAFC] hidden md:block max-w-[100px] truncate">
                  {user?.firstName || user?.fullName || "Listener"}
                </span>
                <div className="size-7 rounded-lg overflow-hidden ring-1 ring-[#06B6D4]/30">
                  <UserButton
                    appearance={{
                      elements: {
                        avatarBox: "size-7",
                      },
                    }}
                  />
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 rounded-2xl border border-[#263451] bg-[#111A32] p-1.5 shadow-2xl backdrop-blur-2xl text-[#B8C4D9] z-50"
            >
              <DropdownMenuLabel className="px-3 py-2">
                <p className="text-xs font-bold text-[#F8FAFC] truncate">
                  {user?.fullName || "TuneX Listener"}
                </p>
                <p className="text-[10px] text-[#06B6D4] truncate font-mono">
                  {user?.primaryEmailAddress?.emailAddress || "Verified Member"}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-[#263451]" />

              <DropdownMenuItem asChild className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs text-[#B8C4D9]">
                <Link href="/profile" className="flex items-center gap-2">
                  <User className="size-3.5 text-[#06B6D4]" />
                  <span>Your Profile</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs text-[#B8C4D9]">
                <Link href="/library" className="flex items-center gap-2">
                  <Library className="size-3.5 text-[#06B6D4]" />
                  <span>Your Library</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs text-[#B8C4D9]">
                <Link href="/favorites" className="flex items-center gap-2">
                  <Heart className="size-3.5 text-rose-400" />
                  <span>Liked Songs</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs text-[#B8C4D9]">
                <Link href="/playlist-studio" className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-[#6366F1]" />
                  <span>Playlist Studio</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs text-[#B8C4D9]">
                <Link href="/settings" className="flex items-center gap-2">
                  <Settings className="size-3.5 text-[#B8C4D9]" />
                  <span>Settings</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => setFeedbackModalOpen(true)}
                className="rounded-xl cursor-pointer hover:bg-[#17213B] focus:bg-[#17213B] text-xs flex items-center gap-2 text-[#B8C4D9]"
              >
                <MessageSquareHeart className="size-3.5 text-[#06B6D4]" />
                <span>Give Feedback</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator className="bg-[#263451]" />

              <DropdownMenuItem
                onClick={() => {
                  void performExplicitLogout({
                    signOut,
                    userId: user?.id ?? null,
                    redirectTo: "/user/login",
                    onNavigate: (path) => router.push(path),
                  });
                }}
                className="rounded-xl cursor-pointer hover:bg-rose-500/15 focus:bg-rose-500/15 text-rose-400 text-xs flex items-center gap-2"
              >
                <LogOut className="size-3.5 text-rose-400" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            onClick={() => router.push("/role")}
            size="sm"
            className="hidden sm:inline-flex h-9 gap-1.5 rounded-xl border border-[#263451] bg-gradient-to-r from-[#6366F1] to-[#06B6D4] px-3.5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(99,102,241,0.35)] hover:shadow-[0_0_24px_rgba(6,182,212,0.45)] hover:opacity-90 transition-all cursor-pointer"
          >
            <LogIn className="size-3.5" />
            <span>Sign In</span>
          </Button>
        )}

        {/* Mobile Navigation Drawer Trigger */}
        <div className="flex md:hidden items-center ml-1">
          <Drawer open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
            <DrawerTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8.5 rounded-xl border border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] hover:bg-[#17213B]"
                aria-label="Open mobile navigation drawer"
              >
                <Menu className="size-4" />
              </Button>
            </DrawerTrigger>
            <DrawerContent className="bg-[#0B1020]/98 border-t border-[#263451] text-[#F8FAFC] px-4 pb-6">
              <DrawerHeader className="text-left px-0 pb-3 pt-2">
                <DrawerTitle className="text-base font-bold text-[#F8FAFC] flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <TuneXBrand compact={true} />
                  </span>
                  <span className="text-[11px] font-mono text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-0.5 rounded-md border border-[#263451]">
                    WorldX
                  </span>
                </DrawerTitle>
                <DrawerDescription className="text-xs text-[#8291AA]">
                  TuneX Cyber Audio Navigation
                </DrawerDescription>
              </DrawerHeader>

              <div className="grid grid-cols-2 gap-2 my-2">
                <Link
                  href="/"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Home className="size-4 text-[#06B6D4]" />
                  <span>Home</span>
                </Link>
                <Link
                  href="/explore"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Compass className="size-4 text-[#6366F1]" />
                  <span>Explore</span>
                </Link>
                <Link
                  href="/library"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Library className="size-4 text-emerald-400" />
                  <span>Your Library</span>
                </Link>
                <Link
                  href="/favorites"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Heart className="size-4 text-rose-400" />
                  <span>Liked Songs</span>
                </Link>
                <Link
                  href="/playlists"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <ListMusic className="size-4 text-purple-400" />
                  <span>Playlists</span>
                </Link>
                <Link
                  href="/artists"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <User className="size-4 text-amber-400" />
                  <span>Artists</span>
                </Link>
                <Link
                  href="/albums"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Disc3 className="size-4 text-cyan-400" />
                  <span>Albums</span>
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#111A32] border border-[#263451] text-xs font-semibold text-[#F8FAFC] hover:text-[#06B6D4] hover:bg-[#17213B] transition"
                >
                  <Settings className="size-4 text-[#8291AA]" />
                  <span>Settings</span>
                </Link>
              </div>

              <div className="pt-2 border-t border-[#263451] flex items-center justify-between mt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    setFeedbackModalOpen(true);
                  }}
                  className="h-8 text-xs text-[#8291AA] hover:text-[#06B6D4]"
                >
                  <MessageSquareHeart className="size-3.5 mr-1.5 text-[#06B6D4]" />
                  Feedback
                </Button>
                <DrawerClose asChild>
                  <Button variant="outline" size="sm" className="h-8 text-xs border-[#263451] bg-[#111A32] text-[#F8FAFC]">
                    Close
                  </Button>
                </DrawerClose>
              </div>
            </DrawerContent>
          </Drawer>
        </div>
      </div>

      {/* Global Command Palette Dialog (Ctrl+K / ⌘K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Global Feedback Modal */}
      <FeedbackModal
        open={feedbackModalOpen}
        onOpenChange={setFeedbackModalOpen}
      />
    </nav>
    </div>
  );
}
