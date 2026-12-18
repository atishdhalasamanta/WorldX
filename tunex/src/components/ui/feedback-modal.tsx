"use client";

import * as React from "react";
import { Star, Send, Loader2, MessageSquareHeart, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Button } from "./button";
import { Textarea } from "./textarea";
import { Label } from "./label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { createFeedback } from "@/app/actions/support";
import type { FeedbackType } from "@/types";
import { cn } from "@/lib/utils";

export interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: FeedbackType;
  onSuccess?: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: "Needs Work",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Exceptional ✨",
};

export function FeedbackModal({
  open,
  onOpenChange,
  defaultType = "General Feedback",
  onSuccess,
}: FeedbackModalProps) {
  const [type, setType] = React.useState<FeedbackType>(defaultType);
  const [message, setMessage] = React.useState("");
  const [rating, setRating] = React.useState<number>(5);
  const [hoveredRating, setHoveredRating] = React.useState<number | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setType(defaultType);
      setMessage("");
      setRating(5);
      setHoveredRating(null);
      setSubmitted(false);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please enter a short message describing your experience or issue.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createFeedback({
        type,
        message: message.trim(),
        rating: rating > 0 ? rating : undefined,
      });

      if (res.success) {
        setSubmitted(true);
        toast.success("Thank you! Your feedback helps us shape the future of TuneX.");
        onSuccess?.();
        setTimeout(() => {
          onOpenChange(false);
        }, 1500);
      } else {
        toast.error(res.error || "Failed to submit feedback. Please try again.");
      }
    } catch {
      toast.error("An unexpected error occurred while sending your feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hoveredRating !== null ? hoveredRating : rating;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px] border-violet-500/25 bg-[#111A32]/95 backdrop-blur-2xl text-slate-100 shadow-[0_0_35px_rgba(139,92,246,0.18)]">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="grid size-9 place-items-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-400">
              <MessageSquareHeart className="size-4.5" />
            </div>
            <div>
              <DialogTitle className="text-tx-heading text-lg font-bold flex items-center gap-2">
                TuneX Feedback
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  WorldX Team
                </span>
              </DialogTitle>
              <DialogDescription className="text-violet-300/70 text-xs">
                Tell us what you love or how we can elevate your listening experience.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {submitted ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <div className="size-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 grid place-items-center text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
              <CheckCircle2 className="size-8" />
            </div>
            <h3 className="text-base font-bold text-white">Feedback Received!</h3>
            <p className="text-xs text-violet-200/70 max-w-xs">
              Thank you for contributing to TuneX. Our engineering team reviews all listener input.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Category Select */}
            <div className="space-y-1.5">
              <Label htmlFor="feedback-category" className="text-xs font-semibold text-violet-200">
                Category
              </Label>
              <Select value={type} onValueChange={(v) => setType(v as FeedbackType)}>
                <SelectTrigger
                  id="feedback-category"
                  className="h-10 bg-[#090b18]/70 border-violet-500/25 text-violet-100 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40"
                >
                  <SelectValue placeholder="Select feedback category" />
                </SelectTrigger>
                <SelectContent className="border-violet-500/25 bg-[#17152e] text-violet-100">
                  <SelectItem value="General Feedback">General Feedback</SelectItem>
                  <SelectItem value="Bug Report">Bug Report</SelectItem>
                  <SelectItem value="Feature Request">Feature Request</SelectItem>
                  <SelectItem value="Music Quality">Music Quality & Audio Lab</SelectItem>
                  <SelectItem value="UI / Visual Design">UI & Visual Design</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Star Rating */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-violet-200">
                  Overall Rating
                </Label>
                {activeRating > 0 && (
                  <span className="text-xs font-semibold text-cyan-300">
                    {RATING_LABELS[activeRating]}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-[#090b18]/50 border border-violet-500/15">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(null)}
                    className="p-1 rounded-lg transition-transform hover:scale-110 focus:outline-none"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={cn(
                        "size-6 transition-colors",
                        star <= activeRating
                          ? "fill-amber-400 text-amber-400 filter drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                          : "text-violet-500/40"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback Message */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="feedback-message" className="text-xs font-semibold text-violet-200">
                  Your Thoughts
                </Label>
                <span className="text-[11px] font-mono text-violet-400/60">
                  {message.length}/1000
                </span>
              </div>
              <Textarea
                id="feedback-message"
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
                placeholder="Share your thoughts, suggestions or describe what could be improved..."
                rows={4}
                className="resize-none bg-[#090b18]/70 border-violet-500/25 text-violet-100 placeholder:text-violet-400/40 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 text-xs leading-relaxed"
              />
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                disabled={submitting}
                className="border-violet-500/20 text-violet-300 hover:text-white hover:bg-violet-500/15 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || !message.trim()}
                className="gap-2 border border-violet-500/30 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 text-white font-semibold text-xs shadow-[0_0_15px_rgba(139,92,246,0.35)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="size-3.5" />
                    <span>Send Feedback</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Hook for convenient application-wide usage
export function useFeedbackModal() {
  const [open, setOpen] = React.useState(false);
  const [defaultType, setDefaultType] = React.useState<FeedbackType>("General Feedback");

  const openFeedback = React.useCallback((type?: FeedbackType) => {
    if (type) setDefaultType(type);
    setOpen(true);
  }, []);

  const closeFeedback = React.useCallback(() => {
    setOpen(false);
  }, []);

  return {
    open,
    setOpen,
    openFeedback,
    closeFeedback,
    defaultType,
  };
}
