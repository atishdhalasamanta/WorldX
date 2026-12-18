"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Heart, Send, Loader2, Star, Clock } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FEEDBACK_TYPES, FEEDBACK_TYPE_COLORS, formatRelativeDate } from "./support-utils";
import { createFeedback, getUserFeedback } from "@/app/actions/support";
import type { FeedbackType, Feedback } from "@/types";
import { cn } from "@/lib/utils";

export function SupportFeedback() {
  const [type, setType] = useState<FeedbackType>("General Feedback");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const didMountRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUserFeedback();
      if (res.success && res.feedback) {
        setFeedback(res.feedback);
      }
    } catch {
      // fail silently — friendly empty state shown
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      load();
    }
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please share a short message with us.");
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
        toast.success("Thank you for your feedback! ❤️");
        setMessage("");
        setRating(0);
        setType("General Feedback");
        await load();
      } else {
        toast.error(res.error || "Failed to submit feedback.");
      }
    } catch {
      toast.error("Failed to submit feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card id="feedback" className="bg-[#111A32]/85 border-violet-500/20 backdrop-blur-xl scroll-mt-24">
      <CardHeader>
        <CardTitle className="text-tx-heading text-base sm:text-lg flex items-center gap-2">
          ❤️ Share Feedback
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Your feedback matters to us. Tell us what you love, what could be
          better, or report a bug.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feedback-type" className="text-violet-200/90">
              Feedback Type
            </Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as FeedbackType)}
            >
              <SelectTrigger
                id="feedback-type"
                className="bg-violet-950/40 border-violet-500/20 text-tx-primary rounded-xl"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#17152e] border-violet-500/25 text-tx-primary">
                {FEEDBACK_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="feedback-message" className="text-violet-200/90">
              Your Message
            </Label>
            <Textarea
              id="feedback-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what you think. Don't worry about using technical words — share in your own way. 😊"
              rows={4}
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 resize-none"
              required
            />
          </div>

          <div className="space-y-2">
            <Label className="text-violet-200/90">Rating (optional)</Label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(rating === value ? 0 : value)}
                  aria-label={`Rate ${value} star${value === 1 ? "" : "s"}`}
                  className="p-1 rounded-md hover:bg-violet-950/40 transition-colors"
                >
                  <Star
                    className={cn(
                      "size-5 transition-colors",
                      value <= rating
                        ? "fill-cyan-400 text-cyan-400"
                        : "text-violet-300/45"
                    )}
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-xs text-violet-300/70">
                  {rating} / 5
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-violet-300/50">
              Thank you for helping us improve TuneX. Your feedback is read by
              our team.
            </p>
            <Button
              type="submit"
              disabled={submitting || !message.trim()}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary hover:from-cyan-700 hover:to-violet-700 rounded-xl"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="size-4 mr-2" />
                  Send Feedback
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-tx-heading flex items-center gap-2">
            <Heart className="size-4 text-cyan-400" />
            My Feedback
          </h3>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl bg-violet-950/40" />
              ))}
            </div>
          ) : feedback.length === 0 ? (
            <div className="text-center py-10 rounded-xl border border-violet-500/20 bg-[#090b18]/40">
              <Heart className="size-7 text-violet-300/50 mx-auto mb-2" />
              <p className="text-sm text-violet-300/70">
                You haven&apos;t shared feedback yet.
              </p>
              <p className="text-xs text-violet-300/50 mt-1">
                Tell us what you think — we read every message.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {feedback.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-xl border border-violet-500/20 bg-[#090b18]/40"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge
                      className={cn(
                        "text-xs border",
                        FEEDBACK_TYPE_COLORS[f.type]
                      )}
                    >
                      {f.type}
                    </Badge>
                    <div className="flex items-center gap-2">
                      {f.rating ? (
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                "size-3",
                                i < (f.rating || 0)
                                  ? "fill-cyan-400 text-cyan-400"
                                  : "text-violet-300/45"
                              )}
                            />
                          ))}
                        </div>
                      ) : null}
                      <span className="text-xs text-violet-300/50 flex items-center gap-1">
                        <Clock className="size-3" />
                        {formatRelativeDate(f.created_at)}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-violet-200/90 leading-relaxed whitespace-pre-wrap">
                    {f.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

