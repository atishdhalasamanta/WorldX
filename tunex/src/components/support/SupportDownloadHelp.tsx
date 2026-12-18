"use client";

import { Download, AlertTriangle, Lock, ListMusic, Smartphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const DOWNLOAD_TOPICS = [
  {
    icon: <Download className="size-4" />,
    title: "Download not starting",
    description:
      "If a download won't start, check your internet connection, make sure you're signed in, and try again. If the issue continues, contact support with the song name.",
  },
  {
    icon: <AlertTriangle className="size-4" />,
    title: "Download failed",
    description:
      "A failed download can happen due to a network hiccup or a temporary server issue. Try again in a moment — if it keeps failing, send us a support ticket.",
  },
  {
    icon: <ListMusic className="size-4" />,
    title: "Downloaded music not appearing",
    description:
      "Make sure you finished the download before going offline. Downloads are saved to your Library. If a song still won't appear, contact support.",
  },
  {
    icon: <Lock className="size-4" />,
    title: "Download restrictions",
    description:
      "Some tracks may not be available for download due to rights or licensing. We'll show a clear message in the app when that's the case.",
  },
  {
    icon: <Smartphone className="size-4" />,
    title: "Premium download limits",
    description:
      "Downloads are a Premium feature. If your Premium access has expired, downloads will stop being available until your plan is renewed.",
  },
];

export function SupportDownloadHelp() {
  return (
    <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-tx-heading text-base sm:text-lg flex items-center gap-2">
            ⬇️ Download Help
          </CardTitle>
          <Badge variant="outline" className="border-violet-500/20 text-violet-300/70 text-xs">
            Premium
          </Badge>
        </div>
        <CardDescription className="text-violet-300/70">
          Common download questions and how to get help if something goes wrong.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DOWNLOAD_TOPICS.map((topic) => (
            <div
              key={topic.title}
              className="p-4 rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02]"
            >
              <div className="flex items-center gap-2 mb-2 text-cyan-300">
                {topic.icon}
                <span className="text-sm font-semibold text-tx-primary">
                  {topic.title}
                </span>
              </div>
              <p className="text-xs text-violet-300/70 leading-relaxed">
                {topic.description}
              </p>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-violet-500/5 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-sm text-tx-primary font-semibold mb-1">
              Still having trouble with downloads?
            </p>
            <p className="text-xs text-violet-200/90">
              Open a support ticket and include the song name, your device, and
              the issue. We&apos;ll take a look.
            </p>
          </div>
          <Button
            asChild
            className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700 rounded-xl shrink-0"
          >
            <a href="#ticket-form">Open a Ticket</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
