"use client";

import { useCallback } from "react";
import {
  Music,
  User,
  Library,
  Download,
  Film,
  Mic,
  CreditCard,
  Wrench,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { TicketCategory } from "@/types";

interface QuickHelpOption {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: TicketCategory;
  hint: string;
}

const QUICK_HELP: QuickHelpOption[] = [
  {
    id: "music",
    label: "🎵 Music & Playback",
    icon: <Music className="size-5" />,
    category: "Music & Playback",
    hint: "Playback, audio quality, streaming",
  },
  {
    id: "account",
    label: "👤 Account & Profile",
    icon: <User className="size-5" />,
    category: "Account & Profile",
    hint: "Login, profile, account access",
  },
  {
    id: "library",
    label: "📚 Playlist & Library",
    icon: <Library className="size-5" />,
    category: "Playlist & Library",
    hint: "Playlists, favorites, library",
  },
  {
    id: "downloads",
    label: "⬇️ Downloads",
    icon: <Download className="size-5" />,
    category: "Downloads",
    hint: "Download or saved tracks",
  },
  {
    id: "artists",
    label: "🎤 Artists & Movies",
    icon: <Film className="size-5" />,
    category: "Artists & Movie Songs",
    hint: "Artists, videos, movies",
  },
  {
    id: "premium",
    label: "⭐ Premium",
    icon: <Mic className="size-5" />,
    category: "Premium & Subscription",
    hint: "Premium features & plans",
  },
  {
    id: "technical",
    label: "⚙️ Technical Issue",
    icon: <Wrench className="size-5" />,
    category: "Technical Issue",
    hint: "Crashes, bugs, performance",
  },
  {
    id: "billing",
    label: "💳 Payment / Billing",
    icon: <CreditCard className="size-5" />,
    category: "Payment/Billing",
    hint: "Payments, plans, billing",
  },
  {
    id: "feature",
    label: "💡 Feature Request",
    icon: <Lightbulb className="size-5" />,
    category: "Other",
    hint: "Suggest an idea",
  },
];

export function SupportQuickHelp() {
  const handleClick = useCallback((category: TicketCategory) => {
    if (typeof window === "undefined") return;

    // Update the form's category select if it exists, then scroll to the form
    const form = document.getElementById("ticket-form");
    if (form) {
      const select = form.querySelector<HTMLElement>(
        'button[data-slot="select-trigger"][id="category"]'
      );
      if (select) {
        // The shadcn Select uses Radix — we can't set the value directly via DOM,
        // but selecting the trigger helps the user see the form. Users can confirm
        // the category in one click. We also dispatch a custom event for the form
        // to listen to.
        select.dispatchEvent(
          new CustomEvent("tunex-support-preselect", {
            bubbles: true,
            detail: { category },
          })
        );
      }
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading text-base sm:text-lg flex items-center gap-2">
          ⚡ Quick Help
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Pick a topic and we&apos;ll take you straight to the support form
          with the right category preselected.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3">
          {QUICK_HELP.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => handleClick(option.category)}
              className="group flex items-center gap-3 p-3.5 sm:p-4 rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] text-left hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all duration-200"
              aria-label={`Get help with ${option.label}`}
            >
              <span className="grid size-9 sm:size-10 place-items-center rounded-lg bg-gradient-to-br from-cyan-500/15 to-cyan-500/10 border border-cyan-500/20 text-cyan-300 shrink-0">
                {option.icon}
              </span>
              <span className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-tx-primary truncate">
                  {option.label}
                </span>
                <span className="text-xs text-violet-300/50 truncate">
                  {option.hint}
                </span>
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

