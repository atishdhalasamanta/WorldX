"use client";

import { useState, useEffect, useMemo, Fragment } from "react";
import AdminSidebar from "./AdminSidebar";
import { AdminBrandLogo } from "./AdminBrandLogo";
import { Toaster } from "@/components/ui/sonner";
import { Toaster as CustomToaster } from "@/components/ui/toaster";
import { useAdminAuth } from "./AdminAuthGuard";
import SafeImage from "@/components/ui/SafeImage";
import { CommandPalette } from "./CommandPalette";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Command,
  Bell,
  Search,
  Menu,
  ShieldCheck,
  User,
  Settings,
  Activity,
  LogOut,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Breakpoint = "mobile" | "tablet" | "laptop" | "desktop";

const SIDEBAR_WIDTHS: Record<Breakpoint, number> = {
  desktop: 268,
  laptop: 256,
  tablet: 240,
  mobile: 280,
};

const COLLAPSED_WIDTH = 68;

function getBreakpoint(): Breakpoint {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  if (width < 1280) return "laptop";
  return "desktop";
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string; category: string }> = {
  "/admin/dashboard": { title: "Command Center", subtitle: "Real-time ecosystem overview", category: "Overview" },
  "/admin/analytics": { title: "Analytics & Telemetry", subtitle: "Streaming statistics and audience reach", category: "Overview" },
  "/admin/ai": { title: "AI Intelligence Studio", subtitle: "Neural audio intelligence and semantic search", category: "Overview" },
  "/admin/songs": { title: "Songs Studio", subtitle: "Catalogue audio tracks and metadata", category: "Catalogue" },
  "/admin/upload-song": { title: "Upload Song", subtitle: "Add new master track to catalogue", category: "Catalogue" },
  "/admin/song-credits": { title: "Song Credits & Contributors", subtitle: "Verified credits, role attribution and artist linking", category: "Catalogue" },
  "/admin/artists": { title: "Artist Profiles", subtitle: "Verified creators, discographies and genres", category: "Catalogue" },
  "/admin/albums": { title: "Albums Studio", subtitle: "Album releases and discography", category: "Catalogue" },
  "/admin/playlists": { title: "Playlists & Mixes", subtitle: "Curated collections and studio playlists", category: "Catalogue" },
  "/admin/movie-songs": { title: "Movie Songs", subtitle: "Soundtracks and cinematic music releases", category: "Catalogue" },
  "/admin/genres": { title: "Genres & Moods", subtitle: "Taxonomy and catalogue classification", category: "Catalogue" },
  "/admin/banners": { title: "Promotional Banners", subtitle: "Hero banners and featured carousel", category: "Content" },
  "/admin/homepage": { title: "Homepage Layout", subtitle: "Homepage curated sections & feeds", category: "Content" },
  "/admin/explore": { title: "Explore Curation", subtitle: "Discovery categories & mood collections", category: "Content" },
  "/admin/calendar": { title: "Release Calendar", subtitle: "Editorial scheduled releases & events", category: "Content" },
  "/admin/users": { title: "User Management", subtitle: "Accounts, moderation and security status", category: "Operations" },
  "/admin/admins": { title: "Admin Management", subtitle: "Administrative privileges & access codes", category: "Operations" },
  "/admin/support": { title: "Support Operations", subtitle: "Tickets, issues, and member inquiries", category: "Operations" },
  "/admin/whatsapp": { title: "WhatsApp Direct", subtitle: "Real-time communication and messaging", category: "Operations" },
  "/admin/downloads": { title: "Offline Downloads", subtitle: "Telemetry and offline caching metrics", category: "Operations" },
  "/admin/premium": { title: "Premium Subscriptions", subtitle: "VIP members and tier access", category: "Operations" },
  "/admin/activity-logs": { title: "System Activity", subtitle: "Administrative audit trail and history", category: "Operations" },
  "/admin/audit-logs": { title: "Audit Log Trail", subtitle: "Security and compliance audit records", category: "Operations" },
  "/admin/reports": { title: "Content Moderation", subtitle: "Reported tracks and community flags", category: "Operations" },
  "/admin/security": { title: "Security Matrix", subtitle: "API tokens, authentication and firewall", category: "Operations" },
  "/admin/storage": { title: "Cloud Storage", subtitle: "Supabase buckets and CDN assets", category: "Operations" },
  "/admin/emails": { title: "Email Dispatch", subtitle: "Transactional messages and notifications", category: "Operations" },
  "/admin/notifications": { title: "Push Notifications", subtitle: "Audience alerts and campaign broadcasts", category: "Operations" },
  "/admin/settings": { title: "Platform Settings", subtitle: "Global configuration and storage policies", category: "Operations" },
  "/admin/profile": { title: "Admin Profile", subtitle: "Credentials, session and access credentials", category: "Operations" },
  "/admin/color-studio": { title: "Visual Color Studio", subtitle: "Live theme tokens and visual palette", category: "Operations" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, admin, onLogout } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [breakpoint, setBreakpoint] = useState<Breakpoint>(getBreakpoint);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const currentPage = PAGE_METADATA[pathname] || {
    title: pathname.split("/").pop()?.replace(/-/g, " ") || "Admin",
    subtitle: "Management Workspace",
    category: "Admin",
  };

  useEffect(() => {
    const handleResize = () => {
      const bp = getBreakpoint();
      setBreakpoint(bp);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = breakpoint === "mobile" || breakpoint === "tablet";

  const mainMargin = useMemo(() => {
    if (isMobile) return 0;
    return collapsed ? COLLAPSED_WIDTH : SIDEBAR_WIDTHS[breakpoint];
  }, [isMobile, breakpoint, collapsed]);

  // If there is no admin session (e.g. login, register, request, verify pages), render content unencumbered
  if (!session) {
    return <>{children}</>;
  }

  // Dynamic breadcrumbs calculation
  const pathParts = pathname.split("/").filter(Boolean);
  const breadcrumbItems = pathParts.map((part, index) => {
    const href = "/" + pathParts.slice(0, index + 1).join("/");
    const label = part === "admin" ? "Admin" : part.replace(/-/g, " ");
    const isLast = index === pathParts.length - 1;
    return { href, label, isLast };
  });

  return (
    <div className="flex min-h-screen w-full bg-[#080B16] text-[#F8FAFC] overflow-x-hidden">
      {/* Ambient background glows */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <div className="absolute top-0 right-1/4 h-[500px] w-[500px] rounded-full bg-[#6366F1]/[0.08] blur-[140px]" />
        <div className="absolute bottom-1/4 left-1/4 h-[600px] w-[600px] rounded-full bg-[#06B6D4]/[0.06] blur-[160px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.06)_0%,_transparent_65%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(38,52,81,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(38,52,81,0.2)_1px,transparent_1px)] bg-[size:44px_44px]" />
      </div>

      {/* Global Command Palette */}
      <CommandPalette />

      {/* Navigation Sidebar */}
      <AdminSidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        breakpoint={breakpoint}
      />

      {/* Main Administrative Workspace */}
      <main
        className="relative z-10 flex-1 min-w-0 flex flex-col transition-all duration-300 ease-out"
        style={{ marginLeft: mainMargin }}
      >
        <div className="mx-auto w-full max-w-[1920px] flex flex-col min-h-screen">
          {/* Top Sticky Header */}
          <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#263451] bg-[#111A32]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8 shadow-sm">
            {/* Left: Mobile Toggle & Breadcrumbs */}
            <div className="flex items-center gap-3">
              {isMobile && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(true)}
                  className="size-9 rounded-xl border border-[#263451] bg-[#17213B] text-[#B8C4D9] hover:bg-[#17213B]/80 hover:text-[#F8FAFC]"
                  aria-label="Open sidebar navigation"
                >
                  <Menu className="size-5" />
                </Button>
              )}

              {isMobile && <AdminBrandLogo size="sm" showWordmark={false} />}

              {/* Dynamic Breadcrumbs */}
              <Breadcrumb className="hidden sm:flex items-center text-xs">
                <BreadcrumbList>
                  {breadcrumbItems.map((item, idx) => (
                    <Fragment key={item.href}>
                      {idx > 0 && <BreadcrumbSeparator className="text-[#8291AA] [&>svg]:size-3" />}
                      <BreadcrumbItem>
                        {item.isLast ? (
                          <BreadcrumbPage className="font-semibold text-[#06B6D4] capitalize">
                            {item.label}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink asChild>
                            <Link
                              href={item.href}
                              className="text-[#8291AA] hover:text-[#06B6D4] transition-colors capitalize"
                            >
                              {item.label}
                            </Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    </Fragment>
                  ))}
                </BreadcrumbList>
              </Breadcrumb>

              <div className="sm:hidden">
                <span className="text-xs font-semibold text-[#06B6D4] capitalize">
                  {currentPage.title}
                </span>
              </div>
            </div>

            {/* Right: Quick Search, Status, Notifications & Profile Dropdown */}
            <div className="flex items-center gap-2.5">
              {/* Global search trigger */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  window.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })
                  );
                }}
                className="hidden md:flex h-9 items-center gap-2 rounded-xl border border-[#263451] bg-[#17213B]/80 text-[#B8C4D9] hover:text-[#F8FAFC] hover:bg-[#17213B] font-sans px-3"
              >
                <Search className="size-3.5 text-[#06B6D4]" />
                <span className="text-xs">Search studio...</span>
                <kbd className="hidden lg:inline-flex items-center gap-0.5 font-mono text-[10px] text-[#06B6D4] border border-[#263451] rounded bg-[#0D1224] px-1.5 py-0.5 ml-2">
                  <Command className="size-2.5" />K
                </kbd>
              </Button>

              {/* Live Status indicator */}
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-[11px] font-medium tracking-tight">
                <span className="relative flex size-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                </span>
                <span>Live System</span>
              </div>

              {/* Notifications Popover */}
              <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative size-9 rounded-xl border border-[#263451] bg-[#17213B]/80 text-[#06B6D4] hover:text-white hover:bg-[#17213B]"
                    aria-label="Notifications"
                  >
                    <Bell className="size-4" />
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#06B6D4] ring-2 ring-[#080B16] animate-pulse" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-80 bg-[#111A32] border-[#263451] text-[#F8FAFC] shadow-2xl p-0 overflow-hidden"
                  align="end"
                >
                  <div className="flex items-center justify-between p-3.5 border-b border-[#263451] bg-[#17213B]">
                    <div className="flex items-center gap-2">
                      <Radio className="size-4 text-[#06B6D4]" />
                      <h4 className="font-display text-xs font-bold text-[#F8FAFC] uppercase tracking-wider">
                        Operational Alerts
                      </h4>
                    </div>
                    <span className="text-[10px] font-mono text-[#06B6D4] px-1.5 py-0.5 rounded bg-[#06B6D4]/10 border border-[#06B6D4]/20">
                      Active
                    </span>
                  </div>
                  <ScrollArea className="h-64 p-3">
                    <div className="space-y-2">
                      {[
                        { title: "Database & storage healthy", time: "Just now", color: "emerald", desc: "Supabase connection active and responsive" },
                        { title: "Real-time presence synchronized", time: "1 min ago", color: "cyan", desc: "Admin session heartbeat updated" },
                        { title: "Audio playback network ready", time: "5 min ago", color: "violet", desc: "Streaming endpoints validated" },
                      ].map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#0D1224] border border-[#263451] hover:border-[#6366F1]/50 transition-colors"
                        >
                          <span
                            className={cn(
                              "size-2 rounded-full mt-1.5 shrink-0",
                              item.color === "emerald" && "bg-emerald-400 shadow-[0_0_6px_rgba(34,197,94,0.8)]",
                              item.color === "cyan" && "bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.8)]",
                              item.color === "violet" && "bg-indigo-400 shadow-[0_0_6px_rgba(99,102,241,0.8)]"
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#F8FAFC]">{item.title}</p>
                            <p className="text-[11px] text-[#8291AA] mt-0.5 line-clamp-1">{item.desc}</p>
                            <span className="text-[10px] text-[#06B6D4]/70 font-mono mt-1 block">{item.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </PopoverContent>
              </Popover>

              {/* Profile Avatar & Dropdown Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center gap-2.5 rounded-xl border border-[#263451] bg-[#17213B]/80 p-1.5 pr-2.5 hover:bg-[#17213B] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
                    aria-label="Account menu"
                  >
                    <div className="relative">
                      <div className="relative size-7 overflow-hidden rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#6366F1] text-[11px] font-bold text-white shadow-md">
                        {admin?.avatarUrl ? (
                          <SafeImage
                            src={admin.avatarUrl}
                            alt={admin?.name || "Admin"}
                            fill
                            className="object-cover"
                            sizes="28px"
                          />
                        ) : (
                          <div className="grid size-7 place-items-center">
                            {admin?.name?.charAt(0).toUpperCase() || "A"}
                          </div>
                        )}
                      </div>
                      <span
                        className={cn(
                          "absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-[#080B16]",
                          admin?.isOnline ? "bg-emerald-400 shadow-[0_0_6px_rgba(34,197,94,0.9)]" : "bg-slate-500"
                        )}
                      />
                    </div>
                    <div className="hidden xl:flex flex-col text-left">
                      <span className="text-xs font-semibold text-[#F8FAFC] truncate max-w-[110px]">
                        {admin?.name || "Administrator"}
                      </span>
                      <span className="text-[10px] text-[#06B6D4] truncate max-w-[110px]">
                        {admin?.role || "Studio Master"}
                      </span>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-[#111A32] border-[#263451] text-[#F8FAFC] shadow-2xl p-1.5"
                >
                  <DropdownMenuLabel className="px-2 py-1.5 font-normal">
                    <p className="text-xs font-bold text-[#F8FAFC]">{admin?.name || "Administrator"}</p>
                    <p className="text-[11px] text-[#8291AA] truncate">{admin?.email}</p>
                    <div className="mt-1 flex items-center gap-1">
                      <ShieldCheck className="size-3 text-[#06B6D4]" />
                      <span className="text-[10px] text-[#06B6D4] font-medium uppercase tracking-wider">
                        Verified Admin
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-[#263451]" />
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/profile")}
                    className="gap-2 cursor-pointer text-xs text-[#B8C4D9] focus:bg-[#17213B] focus:text-[#F8FAFC]"
                  >
                    <User className="size-3.5 text-[#06B6D4]" />
                    <span>Admin Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/settings")}
                    className="gap-2 cursor-pointer text-xs text-[#B8C4D9] focus:bg-[#17213B] focus:text-[#F8FAFC]"
                  >
                    <Settings className="size-3.5 text-[#06B6D4]" />
                    <span>Platform Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => router.push("/admin/activity-logs")}
                    className="gap-2 cursor-pointer text-xs text-[#B8C4D9] focus:bg-[#17213B] focus:text-[#F8FAFC]"
                  >
                    <Activity className="size-3.5 text-[#06B6D4]" />
                    <span>Activity Logs</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-[#263451]" />
                  <DropdownMenuItem
                    onClick={onLogout}
                    className="gap-2 cursor-pointer text-xs text-rose-400 focus:bg-rose-500/15 focus:text-rose-300"
                  >
                    <LogOut className="size-3.5 text-rose-400" />
                    <span>Sign Out of Studio</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Page Content Viewport */}
          <div className="flex-1 p-3 sm:p-5 lg:p-6 xl:p-8">
            {children}
          </div>

          {/* Admin Footer Branding */}
          <footer className="mt-auto border-t border-[#263451] bg-[#080B16]/80 px-6 py-4 text-center text-xs text-[#8291AA] backdrop-blur-md">
            <span>TuneX made by WorldX &bull; Powered by WorldX Team &bull; Management Workspace</span>
          </footer>
        </div>
      </main>

      <Toaster position="top-right" richColors theme="dark" />
      <CustomToaster />
    </div>
  );
}
