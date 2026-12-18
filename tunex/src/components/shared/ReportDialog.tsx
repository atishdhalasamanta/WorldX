"use client";

import SafeImage from "@/components/ui/SafeImage";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Flag, Loader2, AlertTriangle, Music, User, Disc, Film, ListMusic, PlayCircle } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";

interface ReportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  contentType: "song" | "video" | "artist" | "album" | "movie" | "playlist";
  contentId: string;
  contentTitle?: string;
  contentImage?: string;
}

type ReportType = "broken_content" | "wrong_metadata" | "wrong_artist" | "wrong_movie" | "inappropriate" | "copyright" | "spam" | "other";

const CONTENT_ICONS: Record<string, React.ReactNode> = {
  song: <Music className="size-4" />,
  video: <PlayCircle className="size-4" />,
  artist: <User className="size-4" />,
  album: <Disc className="size-4" />,
  movie: <Film className="size-4" />,
  playlist: <ListMusic className="size-4" />,
};

const REPORT_TYPES: { value: ReportType; label: string; description: string }[] = [
  { value: "broken_content", label: "Broken Content", description: "Content not loading or playing" },
  { value: "wrong_metadata", label: "Wrong Metadata", description: "Incorrect title, duration, or details" },
  { value: "wrong_artist", label: "Wrong Artist", description: "Incorrect artist attribution" },
  { value: "wrong_movie", label: "Wrong Movie", description: "Incorrect movie association" },
  { value: "inappropriate", label: "Inappropriate Content", description: "Offensive or explicit content" },
  { value: "copyright", label: "Copyright Issue", description: "Unauthorized or stolen content" },
  { value: "spam", label: "Spam", description: "Misleading or promotional content" },
  { value: "other", label: "Other", description: "Another issue not listed above" },
];

export function ReportDialog({ isOpen, onClose, contentType, contentId, contentTitle, contentImage }: ReportDialogProps) {
  const { user } = useUser();
  const [reportType, setReportType] = useState<ReportType | null>(null);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const prevOpenRef = useRef(isOpen);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!isOpen && wasOpen) {
      setReportType(null);
      setDescription("");
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = useCallback(async () => {
    if (!user) {
      toast.error("Please sign in to report content");
      return;
    }

    if (!reportType) {
      toast.error("Please select a report type");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType,
          contentId,
          reportType,
          description: description.trim() || undefined,
          contentTitle,
        }),
      });

      if (!response.ok) {
        const error = (await response.json()) as { error?: string };
        throw new Error(error.error || "Failed to submit report");
      }

      toast.success("Report submitted", {
        description: "Thank you for helping us improve TuneX",
      });
      onClose();
    } catch (error) {
      console.error("Report submission error:", error);
      toast.error("Failed to submit report", {
        description: error instanceof Error ? error.message : "Please try again later",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [user, reportType, description, contentType, contentId, contentTitle, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-sm bg-[#0a0508] rounded-2xl border border-violet-500/20 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative flex items-center justify-between p-4 border-b border-violet-500/20">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 text-cyan-400 border border-cyan-500/30">
                  <Flag className="size-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-tx-heading">Report Content</h2>
                  <p className="text-xs text-violet-300/70 capitalize">{contentType} report</p>
                </div>
              </div>
              <button
                onClick={onClose}
                disabled={isSubmitting}
                className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover transition disabled:opacity-50"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="relative p-4 space-y-4">
              {/* Content Preview */}
              {contentTitle && (
                <div className="flex items-center gap-3 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3">
                  {contentImage && (
                    <div className="relative size-10 rounded-lg overflow-hidden bg-[#0f021a] shrink-0">
                      <SafeImage src={contentImage} alt={contentTitle} fill className="size-full object-cover" sizes="40px" />
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-violet-300/70">
                    {CONTENT_ICONS[contentType]}
                    <span className="text-sm truncate">{contentTitle}</span>
                  </div>
                </div>
              )}

              {/* Report Type Selector */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Report Type</p>
                <div className="space-y-2">
                  {REPORT_TYPES.map((type) => {
                    const isActive = reportType === type.value;

                    return (
                      <button
                        key={type.value}
                        onClick={() => setReportType(type.value)}
                        disabled={isSubmitting}
                        className={`w-full flex items-start gap-3 rounded-xl p-3 text-left transition-all duration-300 border ${
                          isActive
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-lg shadow-cyan-500/10"
                            : "border-violet-500/20 bg-[#0f021a]/[0.04] text-violet-200/90 hover:border-violet-500/20/20 hover:bg-[#0f021a]/[0.09]"
                        } disabled:opacity-50`}
                      >
                        <div className={`grid size-5 place-items-center rounded-full border shrink-0 mt-0.5 ${
                          isActive ? "border-cyan-400 bg-cyan-500/30" : "border-violet-500/20/20"
                        }`}>
                          {isActive && <div className="size-2 rounded-full bg-cyan-400" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{type.label}</p>
                          <p className="text-[10px] text-violet-300/70 leading-tight">{type.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Description (optional)</p>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide additional details about the issue..."
                  disabled={isSubmitting}
                  rows={3}
                  className="w-full rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] p-3 text-sm text-tx-primary placeholder:text-violet-300/50 focus:border-cyan-400/40 focus:outline-none focus:ring-1 focus:ring-cyan-400/30 disabled:opacity-50 resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || !reportType}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 py-3 text-sm font-semibold text-tx-primary transition hover:from-cyan-600 hover:to-violet-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Flag className="size-4" />
                    Submit Report
                  </>
                )}
              </button>

              {/* Note */}
              <div className="flex items-start gap-2 rounded-lg border border-violet-500/15 bg-[#0f021a]/[0.02] p-2.5">
                <AlertTriangle className="size-3.5 text-cyan-400 mt-0.5 shrink-0" />
                <p className="text-[10px] text-violet-300/70 leading-relaxed">
                  Reports are reviewed by our team. False reports may result in account restrictions.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

