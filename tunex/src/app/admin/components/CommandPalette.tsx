"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Music2,
  UsersRound,
  ListMusic,
  Mic2,
  Clapperboard,
  Activity,
  Settings2,
  CircleUserRound,
  UploadCloud,
  Palette,
  Disc3,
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
  FileText,
  Flag,
  Shield,
  HardDrive,
  Sparkles,
} from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";

interface CommandItemDef {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  href: string;
  category: "Overview" | "Catalogue" | "Content" | "Operations";
}

const COMMANDS: CommandItemDef[] = [
  // Overview
  { id: "cmd-dashboard", label: "Dashboard", description: "Command center overview & real-time telemetry", icon: BarChart3, href: "/admin/dashboard", category: "Overview" },
  { id: "cmd-analytics", label: "Analytics & Telemetry", description: "Platform metrics, audience reach & stream counts", icon: BarChart3, href: "/admin/analytics", category: "Overview" },
  { id: "cmd-ai", label: "AI Intelligence Studio", description: "Neural audio intelligence, semantic search & smart curation", icon: Sparkles, href: "/admin/ai", category: "Overview" },

  // Catalogue & Studio
  { id: "cmd-songs", label: "Songs Studio", description: "Master tracks, metadata, audio previews & bulk actions", icon: Music2, href: "/admin/songs", category: "Catalogue" },
  { id: "cmd-upload-song", label: "Upload Song", description: "Upload new audio master track to catalogue", icon: UploadCloud, href: "/admin/upload-song", category: "Catalogue" },
  { id: "cmd-artists", label: "Artist Profiles", description: "Verified creator profiles, discography & genres", icon: Mic2, href: "/admin/artists", category: "Catalogue" },
  { id: "cmd-artist-auto-detection", label: "Artist Auto-Detection", description: "AI artist detection, enrichment, image integrity & duplicate merge", icon: Sparkles, href: "/admin/artists/auto-detection", category: "Catalogue" },
  { id: "cmd-albums", label: "Albums Studio", description: "Official albums, release dates & track assignments", icon: Disc3, href: "/admin/albums", category: "Catalogue" },
  { id: "cmd-playlists", label: "Playlists & Mixes", description: "Curated playlists, tracklists & cover styling", icon: ListMusic, href: "/admin/playlists", category: "Catalogue" },
  { id: "cmd-movies", label: "Movie Songs", description: "Cinematic soundtracks, OSTs and album associations", icon: Clapperboard, href: "/admin/movie-songs", category: "Catalogue" },
  { id: "cmd-genres", label: "Genres & Moods", description: "Catalogue classification, taxonomy & tags", icon: Layers, href: "/admin/genres", category: "Catalogue" },

  // Content
  { id: "cmd-banners", label: "Promotional Banners", description: "Hero banners, marketing visuals & carousels", icon: ImageIcon, href: "/admin/banners", category: "Content" },
  { id: "cmd-homepage", label: "Homepage Sections", description: "Curated feed blocks and layout ordering", icon: Layout, href: "/admin/homepage", category: "Content" },
  { id: "cmd-explore", label: "Explore Sections", description: "Discovery cards, moods and featured genres", icon: Compass, href: "/admin/explore", category: "Content" },
  { id: "cmd-calendar", label: "Release Calendar", description: "Editorial release schedule, dates & reminders", icon: CalendarDays, href: "/admin/calendar", category: "Content" },

  // Operations
  { id: "cmd-users", label: "User Management", description: "User accounts, roles, suspensions & activity", icon: UsersRound, href: "/admin/users", category: "Operations" },
  { id: "cmd-admins", label: "Admins & Secret Codes", description: "Admin verification, secret code issue & approval", icon: ShieldCheck, href: "/admin/admins", category: "Operations" },
  { id: "cmd-support", label: "Support Operations", description: "Support tickets, member inquiries & feedback", icon: Headphones, href: "/admin/support", category: "Operations" },
  { id: "cmd-whatsapp", label: "WhatsApp Direct", description: "Direct WhatsApp support chat inbox", icon: MessageSquare, href: "/admin/whatsapp", category: "Operations" },
  { id: "cmd-downloads", label: "Offline Downloads", description: "Track offline downloads & storage telemetry", icon: Download, href: "/admin/downloads", category: "Operations" },
  { id: "cmd-premium", label: "Premium VIP", description: "Subscription status, perks & paid accounts", icon: Crown, href: "/admin/premium", category: "Operations" },
  { id: "cmd-activity", label: "System Activity", description: "Real-time administrative operations timeline", icon: Activity, href: "/admin/activity-logs", category: "Operations" },
  { id: "cmd-audit", label: "Audit Log Trail", description: "Compliance and security audit logs", icon: FileText, href: "/admin/audit-logs", category: "Operations" },
  { id: "cmd-reports", label: "Content Moderation", description: "Reported tracks, copyright flags & moderation", icon: Flag, href: "/admin/reports", category: "Operations" },
  { id: "cmd-security", label: "Security Matrix", description: "API keys, failed logins & database backups", icon: Shield, href: "/admin/security", category: "Operations" },
  { id: "cmd-storage", label: "Storage Buckets", description: "Supabase buckets, orphan file cleanup & asset stats", icon: HardDrive, href: "/admin/storage", category: "Operations" },
  { id: "cmd-system-health", label: "System Health Center", description: "Real-time verification of Supabase, Clerk, Cloudinary & SMTP", icon: Activity, href: "/admin/system-health", category: "Operations" },
  { id: "cmd-import-export", label: "Import & Export Center", description: "CSV catalog import with duplicate detection & JSON exports", icon: Download, href: "/admin/import-export", category: "Operations" },
  { id: "cmd-media-assets", label: "Media Asset Manager", description: "Cloudinary asset inspection, missing cover detector & safe replace", icon: ImageIcon, href: "/admin/media", category: "Operations" },
  { id: "cmd-settings", label: "Platform Settings", description: "Global configuration, SMTP & player toggles", icon: Settings2, href: "/admin/settings", category: "Operations" },
  { id: "cmd-profile", label: "Admin Profile", description: "Admin account settings, credentials & session", icon: CircleUserRound, href: "/admin/profile", category: "Operations" },
  { id: "cmd-colors", label: "Color Studio", description: "Theme generator, CSS tokens & neon palette", icon: Palette, href: "/admin/color-studio", category: "Operations" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleSelect = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const categories: Array<"Overview" | "Catalogue" | "Content" | "Operations"> = [
    "Overview",
    "Catalogue",
    "Content",
    "Operations",
  ];

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="TuneX Studio Command Palette"
      description="Quickly navigate across any TuneX administration module"
      className="border-[#263451] bg-[#111A32] text-[#F8FAFC] backdrop-blur-2xl shadow-2xl shadow-black/80 max-w-xl"
    >
      <CommandInput
        placeholder="Type a command, route, or feature..."
        className="text-[#F8FAFC] placeholder:text-[#8291AA] text-sm"
      />
      <CommandList className="max-h-[360px] p-2">
        <CommandEmpty className="text-[#8291AA] py-6 text-center text-sm">
          No matching studio modules or actions found.
        </CommandEmpty>

        {categories.map((cat, idx) => {
          const items = COMMANDS.filter((c) => c.category === cat);
          if (items.length === 0) return null;

          return (
            <div key={cat}>
              {idx > 0 && <CommandSeparator className="my-1.5 bg-[#263451]" />}
              <CommandGroup
                heading={cat}
                className="text-[10px] uppercase font-bold tracking-wider text-[#06B6D4]"
              >
                {items.map((cmd) => {
                  const Icon = cmd.icon;
                  return (
                    <CommandItem
                      key={cmd.id}
                      onSelect={() => handleSelect(cmd.href)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-[#17213B] text-[#B8C4D9] hover:text-[#F8FAFC] transition-colors"
                    >
                      <div className="grid size-7 place-items-center rounded-lg bg-[#06B6D4]/10 border border-[#263451] text-[#06B6D4] shrink-0">
                        <Icon className="size-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#F8FAFC] truncate">{cmd.label}</p>
                        <p className="text-[11px] text-[#8291AA] truncate">{cmd.description}</p>
                      </div>
                      <span className="text-[10px] font-mono text-[#06B6D4]/70 uppercase">{cmd.category}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </div>
          );
        })}
      </CommandList>
    </CommandDialog>
  );
}

export default CommandPalette;
