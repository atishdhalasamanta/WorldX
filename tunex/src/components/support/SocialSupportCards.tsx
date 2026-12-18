"use client";

import { FaInstagram, FaFacebook } from "react-icons/fa";
import { MessageCircle, Share2, ExternalLink, Copy, Ghost } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { SUPPORT_CONTACTS, getWhatsappUrl } from "@/lib/support-config";
import { cn } from "@/lib/utils";

interface SocialPlatform {
  name: string;
  handle: string;
  url: string;
  icon: React.ReactNode;
  color: string;
  buttons: {
    primary: string;
    secondary?: string;
  };
}

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    name: "Instagram",
    handle: `@${SUPPORT_CONTACTS.instagram.username}`,
    url: SUPPORT_CONTACTS.instagram.url,
    icon: <FaInstagram className="size-5" />,
    color: "from-indigo-500/20 to-cyan-500/20 border-indigo-500/30",
    buttons: {
      primary: "Follow on Instagram",
      secondary: "Message on Instagram",
    },
  },
  {
    name: "Facebook",
    handle: SUPPORT_CONTACTS.facebook.username,
    url: SUPPORT_CONTACTS.facebook.url,
    icon: <FaFacebook className="size-5" />,
    color: "from-blue-600/20 to-blue-500/20 border-blue-500/30",
    buttons: {
      primary: "Follow on Facebook",
      secondary: "Message on Facebook",
    },
  },
  {
    name: "Threads",
    handle: `@${SUPPORT_CONTACTS.threads.username}`,
    url: SUPPORT_CONTACTS.threads.url,
    icon: <MessageCircle className="size-5" />,
    color: "from-violet-500/20 to-cyan-400/20 border-violet-500/15/30",
    buttons: {
      primary: "Follow on Threads",
    },
  },
  {
    name: "Snapchat",
    handle: `@${SUPPORT_CONTACTS.snapchat.username}`,
    url: SUPPORT_CONTACTS.snapchat.url,
    icon: <Ghost className="size-5" />,
    color: "from-lime-500/20 to-lime-400/20 border-lime-500/30",
    buttons: {
      primary: "Follow on Snapchat",
      secondary: "Open Snapchat",
    },
  },
];

function SocialSupportCard({ platform }: { platform: SocialPlatform }) {
  const handleCopyLink = () => {
    navigator.clipboard.writeText(platform.url);
    toast.success("Link copied to clipboard");
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Follow TuneX on ${platform.name}`,
          url: platform.url,
        });
      } catch {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300 group">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className={cn("p-3 rounded-xl bg-gradient-to-br", platform.color, "mb-3")}>
            {platform.icon}
          </div>
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={handleCopyLink}
              className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
              title="Copy link"
            >
              <Copy className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleShare}
              className="h-8 w-8 rounded-lg text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30"
              title="Share"
            >
              <Share2 className="size-4" />
            </Button>
          </div>
        </div>
        <CardTitle className="text-tx-heading text-lg">{platform.name}</CardTitle>
        <CardDescription className="text-violet-300/70 flex items-center gap-2">
          <span className="font-medium text-violet-200/90">{platform.handle}</span>
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            Official
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-violet-300/70">
          Follow TuneX for updates, new features, and music-related announcements.
        </p>
        <div className="flex flex-col gap-2">
          <Button
            asChild
            className="w-full bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
          >
            <a href={platform.url} target="_blank" rel="noopener noreferrer">
              {platform.buttons.primary}
              <ExternalLink className="ml-2 size-4" />
            </a>
          </Button>
          {platform.buttons.secondary && (
            <Button
              asChild
              variant="outline"
              className="w-full border-violet-500/20 text-tx-link hover:bg-violet-950/40"
            >
              <a href={platform.url} target="_blank" rel="noopener noreferrer">
                {platform.buttons.secondary}
                <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function SocialSupportGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {SOCIAL_PLATFORMS.map((platform) => (
        <SocialSupportCard key={platform.name} platform={platform} />
      ))}
    </div>
  );
}

export function WhatsAppSupportCard() {
  const primaryPhone = SUPPORT_CONTACTS.whatsapp[0];
  const display = SUPPORT_CONTACTS.phones.find((p) => p.value === primaryPhone)?.display || primaryPhone;

  if (!primaryPhone) return null;

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/30 mb-3">
          <MessageCircle className="size-5 text-green-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">WhatsApp</CardTitle>
        <CardDescription className="text-violet-300/70">
          <span className="font-medium text-violet-200/90">{display}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-violet-300/70">
          Chat with us directly on WhatsApp for quick support.
        </p>
        <Button
          asChild
          className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-tx-link hover:from-green-700 hover:to-emerald-700"
        >
          <a href={getWhatsappUrl(primaryPhone)} target="_blank" rel="noopener noreferrer">
            Message us on WhatsApp
            <ExternalLink className="ml-2 size-4" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

export function TelegramSupportCard() {
  const telegram = SUPPORT_CONTACTS.telegram;

  if (!telegram.enabled || !telegram.url || !telegram.username) {
    return null;
  }

  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl hover:border-violet-500/20 transition-all duration-300">
      <CardHeader>
        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 mb-3">
          <Share2 className="size-5 text-blue-400" />
        </div>
        <CardTitle className="text-tx-heading text-lg">Telegram</CardTitle>
          <CardDescription className="text-violet-300/70">
            <span className="font-medium text-violet-200/90">{telegram.username ? `@${telegram.username}` : ""}</span>
          </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-violet-300/70">
          Join our Telegram channel for updates and support.
        </p>
        <Button
          asChild
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-tx-link hover:from-blue-700 hover:to-cyan-700"
        >
          <a href={telegram.url} target="_blank" rel="noopener noreferrer">
            Message us on Telegram
            <ExternalLink className="ml-2 size-4" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}

