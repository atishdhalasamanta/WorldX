"use client";

import { useState } from "react";
import {
  Music,
  User,
  Library,
  Download,
  Film,
  Mic,
  CreditCard,
  Wrench,
  MessageCircle,
  Lightbulb,
} from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TicketCategory } from "@/types";

type HelpOption = {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: TicketCategory;
  suggestion: string;
  recommendedChannel: string;
};

const HELP_OPTIONS: HelpOption[] = [
  {
    id: "music",
    label: "🎵 Music Playback",
    icon: <Music className="size-5" />,
    category: "Music & Playback",
    suggestion: "Are you having trouble with playback, audio quality, or streaming?",
    recommendedChannel: "Message Support",
  },
  {
    id: "account",
    label: "👤 Account",
    icon: <User className="size-5" />,
    category: "Account & Profile",
    suggestion: "Is your issue related to login, profile settings, or account access?",
    recommendedChannel: "Message Support",
  },
  {
    id: "library",
    label: "📚 Playlists",
    icon: <Library className="size-5" />,
    category: "Playlist & Library",
    suggestion: "Are you having trouble with playlists, favorites, or your library?",
    recommendedChannel: "Message Support",
  },
  {
    id: "downloads",
    label: "⬇️ Downloads",
    icon: <Download className="size-5" />,
    category: "Downloads",
    suggestion: "Are you having trouble downloading music, finding your downloads, or using download features?",
    recommendedChannel: "Message Support",
  },
  {
    id: "movies",
    label: "🎬 Movies",
    icon: <Film className="size-5" />,
    category: "Artists & Movie Songs",
    suggestion: "Is your issue related to movies, videos, or related content?",
    recommendedChannel: "Message Support",
  },
  {
    id: "artists",
    label: "🎤 Artists",
    icon: <Mic className="size-5" />,
    category: "Artists & Movie Songs",
    suggestion: "Are you looking for help with artists, channels, or creator content?",
    recommendedChannel: "Message Support",
  },
  {
    id: "billing",
    label: "💳 Billing",
    icon: <CreditCard className="size-5" />,
    category: "Payment/Billing",
    suggestion: "Is your issue related to payments, subscriptions, or billing?",
    recommendedChannel: "Email Support",
  },
  {
    id: "technical",
    label: "🔧 Technical Problem",
    icon: <Wrench className="size-5" />,
    category: "Technical Issue",
    suggestion: "Are you experiencing crashes, bugs, or unexpected behavior?",
    recommendedChannel: "Message Support",
  },
  {
    id: "social",
    label: "📱 Social / Contact",
    icon: <MessageCircle className="size-5" />,
    category: "Social Support",
    suggestion: "Would you like to reach us through Instagram, Facebook, Threads, or Snapchat?",
    recommendedChannel: "Social Contact",
  },
  {
    id: "feedback",
    label: "💡 Feedback",
    icon: <Lightbulb className="size-5" />,
    category: "Other",
    suggestion: "We&apos;d love to hear your ideas, suggestions, or general feedback!",
    recommendedChannel: "Message Support",
  },
];

interface SmartSupportSelectorProps {
  onSelect?: (category: TicketCategory, suggestion: string) => void;
}

export function SmartSupportSelector({ onSelect }: SmartSupportSelectorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedOption = HELP_OPTIONS.find((o) => o.id === selectedId);

  const handleSelect = (option: HelpOption) => {
    setSelectedId(option.id);
    onSelect?.(option.category, option.suggestion);
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <CardTitle className="text-tx-heading text-lg flex items-center gap-2">
          ✨ Need help choosing how to contact us?
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Select what you need help with and we&apos;ll guide you to the right channel.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-3">
          {HELP_OPTIONS.map((option) => (
            <Button
              key={option.id}
              variant="ghost"
              onClick={() => handleSelect(option)}
              className={cn(
                "flex flex-col items-center gap-2 p-4 h-auto rounded-xl border transition-all duration-200",
                selectedId === option.id
                  ? "border-cyan-500/30 bg-cyan-500/10 text-tx-metadata"
                  : "border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] text-violet-300/70 hover:text-tx-hover hover:bg-[#0f021a]/[0.04] hover:border-violet-500/20"
              )}
            >
              {option.icon}
              <span className="text-xs font-medium text-center leading-tight">
                {option.label}
              </span>
            </Button>
          ))}
        </div>

        {selectedOption && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.08]"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 shrink-0">
                <Lightbulb className="size-4 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-violet-200/90 mb-2 leading-relaxed">
                  {selectedOption.suggestion}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
                    {selectedOption.category}
                  </Badge>
                  <Badge className="bg-green-500/10 border-green-500/20 text-green-400 text-xs">
                    {selectedOption.recommendedChannel}
                  </Badge>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
