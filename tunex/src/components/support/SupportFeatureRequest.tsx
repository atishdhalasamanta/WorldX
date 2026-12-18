"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Lightbulb, Send, Loader2, ChevronRight, Clock } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FEATURE_CATEGORIES, FEATURE_IMPORTANCE, FEATURE_STATUS_COLORS, FEATURE_STATUS_ICONS, formatRelativeDate } from "./support-utils";
import {
  createFeatureRequest,
  getUserFeatureRequests,
} from "@/app/actions/support";
import type { FeatureCategory, FeatureImportance, FeatureRequest } from "@/types";
import { cn } from "@/lib/utils";

export function SupportFeatureRequest() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<FeatureCategory>("Music");
  const [importance, setImportance] = useState<FeatureImportance>("Useful");
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const didMountRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getUserFeatureRequests();
      if (res.success && res.featureRequests) {
        setRequests(res.featureRequests);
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
    if (!title.trim() || !description.trim()) {
      toast.error("Please add a title and description for your idea.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createFeatureRequest({
        title: title.trim(),
        description: description.trim(),
        category,
        importance,
      });
      if (res.success) {
        toast.success("Feature request submitted. Thank you! 💡");
        setTitle("");
        setDescription("");
        setCategory("Music");
        setImportance("Useful");
        await load();
      } else {
        toast.error(res.error || "Failed to submit feature request.");
      }
    } catch {
      toast.error("Failed to submit feature request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card id="feature-request" className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl scroll-mt-24">
      <CardHeader>
        <CardTitle className="text-tx-heading text-base sm:text-lg flex items-center gap-2">
          💡 Suggest a Feature
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          Have an idea for TuneX? We&apos;d love to hear it. Tell us what
          you&apos;d like to see in a future update.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="feature-title" className="text-violet-200/90">
              Feature Title
            </Label>
            <Input
              id="feature-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Better downloads, in-app lyrics, new playlist feature"
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="feature-category" className="text-violet-200/90">
                Category
              </Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as FeatureCategory)}
              >
                <SelectTrigger
                  id="feature-category"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary rounded-xl"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {FEATURE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="feature-importance" className="text-violet-200/90">
                Importance
              </Label>
              <Select
                value={importance}
                onValueChange={(v) => setImportance(v as FeatureImportance)}
              >
                <SelectTrigger
                  id="feature-importance"
                  className="bg-violet-950/40 border-violet-500/20 text-tx-primary rounded-xl"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {FEATURE_IMPORTANCE.map((i) => (
                    <SelectItem key={i} value={i}>
                      {i}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="feature-description" className="text-violet-200/90">
              Description
            </Label>
            <Textarea
              id="feature-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us what you'd like, why it matters, and how it would help you."
              rows={4}
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 resize-none"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-violet-300/50">
              We&apos;ll review your suggestion and consider it for a future
              TuneX update. Your idea could help shape the next version of TuneX.
            </p>
            <Button
              type="submit"
              disabled={submitting || !title.trim() || !description.trim()}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary hover:from-cyan-700 hover:to-violet-700 rounded-xl"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Submitting…
                </>
              ) : (
                <>
                  <Send className="size-4 mr-2" />
                  Submit Feature Request
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-tx-heading">
              ✨ My Feature Requests
            </h3>
            {!loading && requests.length > 0 && (
              <span className="text-xs text-violet-300/50">
                {requests.length} {requests.length === 1 ? "request" : "requests"}
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl bg-violet-950/40" />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-10 rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02]">
              <Lightbulb className="size-7 text-violet-300/50 mx-auto mb-2" />
              <p className="text-sm text-violet-300/70">
                You haven&apos;t submitted any feature requests yet.
              </p>
              <p className="text-xs text-violet-300/50 mt-1">
                Tell us what would make TuneX better for you.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-xl border border-violet-500/20/[0.08] bg-[#0f021a]/[0.02] hover:bg-[#0f021a]/[0.04] transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-violet-300/50">
                          {r.request_number}
                        </span>
                        <Badge
                          className={cn(
                            "text-xs border",
                            FEATURE_STATUS_COLORS[r.status]
                          )}
                        >
                          {FEATURE_STATUS_ICONS[r.status]} {r.status}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="border-violet-500/20 text-violet-300/70 text-xs"
                        >
                          {r.category}
                        </Badge>
                      </div>
                      <h4 className="text-sm font-semibold text-tx-heading truncate">
                        {r.title}
                      </h4>
                      <p className="text-xs text-violet-300/50 mt-1 line-clamp-2">
                        {r.description}
                      </p>
                      <div className="flex items-center gap-1 mt-2 text-xs text-violet-300/50">
                        <Clock className="size-3" />
                        <span>{formatRelativeDate(r.created_at)}</span>
                      </div>
                      {r.admin_response && (
                        <div className="mt-2 p-2 rounded-lg bg-[#0f021a]/[0.04] border border-violet-500/20/[0.06] text-xs text-violet-200/90">
                          <span className="text-violet-300/50 font-medium">TuneX Team:</span>{" "}
                          {r.admin_response}
                        </div>
                      )}
                    </div>
                    <ChevronRight className="size-5 text-violet-300/45 shrink-0 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
