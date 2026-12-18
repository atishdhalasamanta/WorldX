"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Info, AlertTriangle, CheckCircle, AlertCircle, Wrench, Sparkles, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "info" | "warning" | "success" | "error" | "maintenance" | "feature";
  color: string;
  link_url?: string;
  link_text?: string;
}

interface AnnouncementsBannerProps {
  announcements: Announcement[];
}

const iconMap = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle,
  error: AlertCircle,
  maintenance: Wrench,
  feature: Sparkles,
};

const variantMap = {
  info: "cyber" as const,
  warning: "warning" as const,
  success: "success" as const,
  error: "destructive" as const,
  maintenance: "indigo" as const,
  feature: "cyber" as const,
};

export function AnnouncementsBanner({ announcements }: AnnouncementsBannerProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);

  const visibleAnnouncements = announcements.filter((a) => !dismissed.has(a.id));

  useEffect(() => {
    if (visibleAnnouncements.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % visibleAnnouncements.length);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [visibleAnnouncements.length]);

  if (visibleAnnouncements.length === 0) return null;

  const announcement = visibleAnnouncements[currentIndex] || visibleAnnouncements[0];
  const Icon = iconMap[announcement.type] || Info;
  const alertVariant = variantMap[announcement.type] || "cyber";

  const handleDismiss = () => {
    setDismissed((prev) => new Set([...prev, announcement.id]));
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={announcement.id}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25 }}
        className="w-full"
      >
        <Alert
          variant={alertVariant}
          className="relative overflow-hidden rounded-2xl border bg-[#0D1426]/90 p-3.5 sm:p-4 backdrop-blur-2xl shadow-xl flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-8 rounded-xl bg-[#06B6D4]/15 border border-[#06B6D4]/30 grid place-items-center shrink-0">
              <Icon className="size-4 text-[#06B6D4]" />
            </div>
            <div className="min-w-0">
              <AlertTitle className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
                {announcement.title}
              </AlertTitle>
              <AlertDescription className="text-[11px] sm:text-xs text-[#8291AA] truncate mt-0.5">
                {announcement.content}
              </AlertDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {announcement.link_url && (
              <a
                href={announcement.link_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#06B6D4] bg-[#06B6D4]/10 border border-[#06B6D4]/30 rounded-xl hover:bg-[#06B6D4]/20 transition-all"
              >
                <span>{announcement.link_text || "Learn More"}</span>
                <ExternalLink className="size-3" />
              </a>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              aria-label="Dismiss announcement"
              className="size-7 p-0 rounded-lg text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </Alert>
      </motion.div>
    </AnimatePresence>
  );
}

export default AnnouncementsBanner;
