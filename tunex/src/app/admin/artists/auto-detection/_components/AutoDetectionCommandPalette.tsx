"use client";

import { useEffect } from "react";
import {
  Activity,
  Copy,
  Download,
  Eye,
  Music2,
  Play,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import type { AutoDetectionArtistRow, CommandCenterTab } from "./types";

export function AutoDetectionCommandPalette({
  open,
  onOpenChange,
  artists,
  onSelectArtist,
  onNavigateTab,
  onTriggerAction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  artists: AutoDetectionArtistRow[];
  onSelectArtist: (artist: AutoDetectionArtistRow) => void;
  onNavigateTab: (tab: CommandCenterTab) => void;
  onTriggerAction: (
    action: "missing_scan" | "full_scan" | "retry_failed" | "preview" | "export",
  ) => void;
}) {
  // Capture Ctrl+K / Cmd+K while on this Command Center page so only this palette opens
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [open, onOpenChange]);

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Artist Auto-Detection Command Palette"
      description="Jump to artists, sections, or run detection actions."
      className="bg-[#080B16] border border-[#263451] text-[#F8FAFC]"
    >
      <CommandInput
        placeholder="Search artist name, trigger scan, or jump to tab..."
        className="text-[#F8FAFC] placeholder:text-[#8291AA]"
      />
      <CommandList className="max-h-[380px]">
        <CommandEmpty className="py-6 text-center text-xs text-[#8291AA]">
          No matching commands or artists.
        </CommandEmpty>

        <CommandGroup heading="Detection Actions">
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onTriggerAction("missing_scan");
            }}
          >
            <Play className="size-4 text-cyan-300" />
            <span>Start Missing Data Scan</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onTriggerAction("full_scan");
            }}
          >
            <Sparkles className="size-4 text-indigo-300" />
            <span>Run Full Catalogue Scan</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onTriggerAction("preview");
            }}
          >
            <Eye className="size-4 text-cyan-300" />
            <span>Preview Changes (Dry Run)</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onTriggerAction("retry_failed");
            }}
          >
            <RotateCcw className="size-4 text-rose-300" />
            <span>Retry Failed Enrichment Tasks</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onTriggerAction("export");
            }}
          >
            <Download className="size-4 text-emerald-300" />
            <span>Export Filtered Artists (CSV)</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="bg-[#263451]" />

        <CommandGroup heading="Workspace Views">
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("artists");
            }}
          >
            <User className="size-4 text-indigo-300" />
            <span>Artist Review &amp; Verification Table</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("images");
            }}
          >
            <ShieldAlert className="size-4 text-amber-300" />
            <span>Image Integrity System</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("duplicates");
            }}
          >
            <Copy className="size-4 text-pink-300" />
            <span>Duplicate Detection &amp; Merge</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("discovery");
            }}
          >
            <Music2 className="size-4 text-cyan-300" />
            <span>Song &amp; Credit Artist Discovery</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("monitor");
            }}
          >
            <Activity className="size-4 text-emerald-300" />
            <span>Real-Time Monitor &amp; Job History</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              onOpenChange(false);
              onNavigateTab("settings");
            }}
          >
            <Settings2 className="size-4 text-slate-300" />
            <span>Detection Settings</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="bg-[#263451]" />

        <CommandGroup heading="Inspect Artist">
          {artists.slice(0, 40).map((a) => (
            <CommandItem
              key={a.id}
              value={`${a.name} ${a.country || ""} ${a.aliases.join(" ")}`}
              onSelect={() => {
                onOpenChange(false);
                onSelectArtist(a);
              }}
            >
              <User className="size-3.5 text-cyan-300" />
              <span className="truncate">{a.name}</span>
              <span className="ml-auto text-[10px] text-[#8291AA]">
                {a.missing_fields.length} missing
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
