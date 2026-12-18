"use client";

import { useEffect, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  BrainCircuit,
  UsersRound,
  Music2,
  UploadCloud,
  Mic2,
  Disc3,
  Clapperboard,
  Layers,
  Image as ImageIcon,
  Layout,
  Compass,
  CalendarDays,
  ShieldCheck,
  Headphones,
  MessageSquare,
  Download,
  Crown,
  Activity,
  FileText,
  Flag,
  Shield,
  HardDrive,
  Settings2,
  CircleUserRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ListMusic,
  Palette,
  HeartPulse,
  FileSpreadsheet,
  FolderSync,
  Radio,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "./AdminAuthGuard";
import { AdminBrandLogo } from "./AdminBrandLogo";
import SafeImage from "@/components/ui/SafeImage";

type Breakpoint = "mobile" | "tablet" | "laptop" | "desktop";

interface AdminSidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  breakpoint: Breakpoint;
}

const SIDEBAR_WIDTHS: Record<Breakpoint, number> = {
  desktop: 268,
  laptop: 256,
  tablet: 240,
  mobile: 280,
};

const COLLAPSED_WIDTH = 68;

const NAV_GROUPS = [
  {
    id: "main",
    label: "Overview",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Analytics", icon: ChartNoAxesCombined },
      { href: "/admin/ai", label: "AI Studio", icon: BrainCircuit },
    ],
  },
  {
    id: "catalogue",
    label: "Catalogue & Studio",
    items: [
      { href: "/admin/songs", label: "Songs", icon: Music2 },
      { href: "/admin/upload-song", label: "Upload Song", icon: UploadCloud },
      { href: "/admin/song-credits", label: "Song Credits", icon: Layers },
      { href: "/admin/artists", label: "Artists", icon: Mic2 },
      { href: "/admin/artists/auto-detection", label: "Artist Auto-Detection", icon: Sparkles },
      { href: "/admin/artist-followers", label: "Artist Followers", icon: UsersRound },
      { href: "/admin/albums", label: "Albums", icon: Disc3 },
      { href: "/admin/playlists", label: "Playlists", icon: ListMusic },
      { href: "/admin/movie-songs", label: "Movie Songs", icon: Clapperboard },
      { href: "/admin/genres", label: "Genres & Moods", icon: Layers },
      { href: "/admin/catalogue-health", label: "Catalogue Health", icon: ShieldCheck },
    ],
  },
  {
    id: "content",
    label: "Content & Experience",
    items: [
      { href: "/admin/recommendations", label: "Recommendations", icon: BrainCircuit },
      { href: "/admin/new-releases", label: "New Releases Radar", icon: Radio },
      { href: "/admin/banners", label: "Banners", icon: ImageIcon },
      { href: "/admin/homepage", label: "Homepage Sections", icon: Layout },
      { href: "/admin/explore", label: "Explore Curation", icon: Compass },
      { href: "/admin/calendar", label: "Release Calendar", icon: CalendarDays },
    ],
  },
  {
    id: "operations",
    label: "Operations & System",
    items: [
      { href: "/admin/feature-configuration", label: "Feature Configuration", icon: SlidersHorizontal },
      { href: "/admin/users", label: "Users", icon: UsersRound },
      { href: "/admin/admins", label: "Admins & Access", icon: ShieldCheck },
      { href: "/admin/support", label: "Support Desk", icon: Headphones },
      { href: "/admin/whatsapp", label: "WhatsApp Direct", icon: MessageSquare },
      { href: "/admin/system-health", label: "System Health", icon: HeartPulse },
      { href: "/admin/import-export", label: "Import & Export", icon: FileSpreadsheet },
      { href: "/admin/media", label: "Media Assets", icon: FolderSync },
      { href: "/admin/downloads", label: "Downloads", icon: Download },
      { href: "/admin/premium", label: "Premium VIP", icon: Crown },
      { href: "/admin/activity-logs", label: "Activity Logs", icon: Activity },
      { href: "/admin/audit-logs", label: "Audit Trail", icon: FileText },
      { href: "/admin/reports", label: "User Reports", icon: Flag },
      { href: "/admin/security", label: "Security Matrix", icon: Shield },
      { href: "/admin/storage", label: "Storage Buckets", icon: HardDrive },
      { href: "/admin/settings", label: "Settings", icon: Settings2 },
      { href: "/admin/profile", label: "Admin Profile", icon: CircleUserRound },
      { href: "/admin/color-studio", label: "Color Studio", icon: Palette },
    ],
  },
] as const;

export default function AdminSidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  breakpoint,
}: AdminSidebarProps) {
  const { admin, onLogout } = useAdminAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMobile = breakpoint === "mobile" || breakpoint === "tablet";

  // Auto-close mobile sheet on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams, setMobileOpen]);

  const isActive = useCallback(
    (href: string) => {
      if (pathname === href) return true;
      const [baseHref, query] = href.split("?");
      if (query) {
        const expectedParams = new URLSearchParams(query);
        for (const [key, value] of expectedParams) {
          if (searchParams.get(key) !== value) return false;
        }
        return pathname === baseHref;
      }
      return pathname.startsWith(baseHref + "/");
    },
    [pathname, searchParams]
  );

  const renderNavItems = (isDrawer: boolean = false) => {
    const isCompact = collapsed && !isDrawer;

    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-4 px-2.5">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              {!isCompact && (
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300/60 font-display">
                  {group.label}
                </div>
              )}

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  const linkNode = (
                    <Link
                      href={item.href}
                      onClick={() => isDrawer && setMobileOpen(false)}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 outline-none select-none",
                        "focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-1 focus-visible:ring-offset-[#090b18]",
                        active
                          ? "bg-gradient-to-r from-violet-600/25 via-violet-600/15 to-transparent text-[#f8fafc] shadow-[inset_0_0_16px_rgba(139,92,246,0.15)] border border-violet-500/30"
                          : "text-[#c4b5fd]/70 hover:text-[#f8fafc] hover:bg-violet-500/10 border border-transparent",
                        isCompact && "justify-center px-2 py-2.5"
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      {active && (
                        <motion.span
                          layoutId={isDrawer ? "drawer-sidebar-indicator" : "sidebar-active-indicator"}
                          className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-gradient-to-b from-violet-500 via-indigo-500 to-cyan-400 shadow-[0_0_12px_rgba(139,92,246,0.8)]"
                          transition={{ type: "spring", stiffness: 350, damping: 30 }}
                        />
                      )}

                      <Icon
                        className={cn(
                          "size-4 shrink-0 transition-all duration-200",
                          active
                            ? "text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                            : "text-[#c4b5fd]/70 group-hover:text-cyan-300 group-hover:scale-105"
                        )}
                      />

                      {!isCompact && (
                        <span className="truncate text-[13px] tracking-tight">{item.label}</span>
                      )}
                    </Link>
                  );

                  if (isCompact) {
                    return (
                      <Tooltip key={item.href}>
                        <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                        <TooltipContent side="right" sideOffset={12} className="bg-[#0b101e] border-cyan-500/30 text-cyan-200 font-sans text-xs">
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return <div key={item.href}>{linkNode}</div>;
                })}
              </div>
            </div>
          ))}
        </div>
      </TooltipProvider>
    );
  };

  const renderUserProfile = (isCompact: boolean) => (
    <div
      className={cn(
        "p-2.5 border-t border-cyan-500/15 bg-gradient-to-b from-transparent to-[#040814]/90",
        isCompact ? "flex flex-col items-center gap-2" : "space-y-2"
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-xl border border-cyan-500/10 bg-[#17152e]/60 p-2 backdrop-blur-sm transition-colors",
          isCompact && "justify-center p-1.5"
        )}
      >
        <div className="relative shrink-0">
          <div className="relative size-8 overflow-hidden rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 text-[11px] font-bold text-white shadow-md shadow-cyan-900/30">
            {admin?.avatarUrl ? (
              <SafeImage src={admin.avatarUrl} alt={admin?.name || "Admin"} fill className="object-cover" sizes="32px" />
            ) : (
              <div className="grid size-8 place-items-center">
                {admin?.name?.charAt(0).toUpperCase() || "A"}
              </div>
            )}
          </div>
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-[#111A32]",
              admin?.isOnline ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-slate-500"
            )}
            title={admin?.isOnline ? "Presence: Online" : "Presence: Offline"}
          />
        </div>

        {!isCompact && (
          <div className="flex-1 min-w-0">
            <p className="font-display text-xs font-semibold text-slate-100 truncate">
              {admin?.name || "Administrator"}
            </p>
            <p className="text-[10px] text-cyan-300/70 truncate">
              {admin?.email || "Studio Master"}
            </p>
          </div>
        )}
      </div>

      <div className={cn("flex items-center gap-1", isCompact ? "flex-col" : "justify-between")}>
        <Button
          variant="ghost"
          size={isCompact ? "icon" : "sm"}
          onClick={onLogout}
          className={cn(
            "text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/10 font-sans text-xs transition-colors rounded-lg",
            isCompact ? "size-8" : "w-full justify-start gap-2 px-2.5 h-8"
          )}
          title="Sign out of admin workspace"
        >
          <LogOut className="size-3.5 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </Button>
      </div>

      {!isCompact && (
        <div className="px-2 pt-1 text-[9px] text-center text-slate-400 tracking-wide font-sans">
          TuneX made by WorldX &bull; Powered by WorldX Team
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile & Tablet Navigation via shadcn/ui Sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="p-0 w-[280px] bg-[#090b18] border-r border-violet-500/20 text-[#f8fafc] shadow-2xl overflow-hidden flex flex-col"
        >
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-violet-500/20 px-4 bg-[#111A32]">
            <AdminBrandLogo size="md" />
          </div>

          <ScrollArea className="flex-1 min-h-0 py-3">
            {renderNavItems(true)}
          </ScrollArea>

          {renderUserProfile(false)}
        </SheetContent>
      </Sheet>

      {/* Desktop Persistent Sidebar */}
      {!isMobile && (
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-violet-500/20 bg-[#090b18]/95 backdrop-blur-2xl shadow-xl transition-all duration-300 ease-out",
            collapsed ? "w-[68px]" : "w-[268px]"
          )}
          style={{ width: collapsed ? COLLAPSED_WIDTH : SIDEBAR_WIDTHS[breakpoint] }}
          role="navigation"
          aria-label="Admin Navigation"
        >
          {/* Header */}
          <div
            className={cn(
              "flex shrink-0 items-center border-b border-violet-500/20 bg-[#111A32]/80 transition-all",
              collapsed ? "h-[76px] flex-col justify-center py-2 px-1" : "h-[68px] justify-between px-4"
            )}
          >
            <AdminBrandLogo collapsed={collapsed} />

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(!collapsed)}
              className="size-7 shrink-0 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </Button>
          </div>

          {/* Navigation links */}
          <ScrollArea className="flex-1 min-h-0 py-3">
            {renderNavItems(false)}
          </ScrollArea>

          {/* Footer User presence */}
          {renderUserProfile(collapsed)}
        </aside>
      )}
    </>
  );
}
