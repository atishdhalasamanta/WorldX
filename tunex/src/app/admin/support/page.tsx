"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Headphones, Search, Ticket, Clock, ChevronRight, AlertTriangle, BarChart3, Filter, Lightbulb, Heart, Globe } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";

import {
  adminGetAllTickets,
  adminGetTicketStats,
  adminCloseTicket,
  adminReplyToTicket,
  adminUpdateTicket,
  getTicketById,
  adminGetAllFeatureRequests,
  adminUpdateFeatureRequest,
  adminGetAllFeedback,
} from "@/app/actions/support";
import { AdminSupportChannels } from "@/components/support/AdminSupportChannels";

import type { SupportTicket, TicketCategory, TicketPriority, TicketStatus, FeatureRequest, Feedback, FeatureCategory, FeatureImportance, FeatureRequestStatus } from "@/types";
import {
  CATEGORIES,
  PRIORITIES,
  STATUS_OPTIONS,
  STATUS_COLORS,
  STATUS_ICONS,
  PRIORITY_COLORS,
  formatDate,
} from "@/components/support/support-utils";
import type { SupportMessage } from "@/types";

type AdminFilter = {
  status: TicketStatus | "All";
  priority: TicketPriority | "All";
  category: TicketCategory | "All";
  search: string;
};

type FeatureFilter = {
  status: string;
  category: string;
  importance: string;
  search: string;
};

type FeedbackFilter = {
  type: string;
};

const FEATURE_STATUS_COLORS: Record<string, string> = {
  Submitted: "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20",
  "Under Review": "text-blue-400 bg-blue-400/10 border-blue-400/20",
  Planned: "text-purple-400 bg-purple-400/10 border-purple-400/20",
  "In Development": "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  Released: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  Declined: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
};

const FEATURE_CATEGORIES: FeatureCategory[] = [
  "Music",
  "Player",
  "Artists",
  "Movie Songs",
  "Playlists",
  "Library",
  "Download",
  "Search",
  "Account",
  "UI/UX",
  "Social",
  "Other",
];

const FEATURE_IMPORTANCE: FeatureImportance[] = [
  "Nice to have",
  "Useful",
  "Important",
  "Very Important",
];

const FEATURE_STATUS_OPTIONS = [
  "Submitted",
  "Under Review",
  "Planned",
  "In Development",
  "Released",
  "Declined",
];

export default function AdminSupportPage() {
  useAdminAuth();
  const [activeTab, setActiveTab] = useState<"tickets" | "features" | "feedback" | "channels">("tickets");
  
  // Tickets state
  const [tickets, setTickets] = useState<(SupportTicket & { user_email?: string })[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    urgent: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [filters, setFilters] = useState<AdminFilter>({
    status: "All",
    priority: "All",
    category: "All",
    search: "",
  });
  const [detailTicket, setDetailTicket] = useState<SupportTicket | null>(null);
  const [detailMessages, setDetailMessages] = useState<SupportMessage[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [closing, setClosing] = useState(false);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  // Feature requests state
  const [featureRequests, setFeatureRequests] = useState<(FeatureRequest & { user_email?: string })[]>([]);
  const [loadingFeatures, setLoadingFeatures] = useState(true);
  const [featureFilters, setFeatureFilters] = useState<FeatureFilter>({
    status: "All",
    category: "All",
    importance: "All",
    search: "",
  });
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [detailFeature, setDetailFeature] = useState<FeatureRequest | null>(null);
  const [featureStatus, setFeatureStatus] = useState<string>("Submitted");
  const [featureImportance, setFeatureImportance] = useState<string>("Useful");
  const [featureAdminResponse, setFeatureAdminResponse] = useState("");
  const [updatingFeature, setUpdatingFeature] = useState(false);

  // Feedback state
  const [feedback, setFeedback] = useState<(Feedback & { user_email?: string })[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(true);
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>({ type: "All" });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ticketsResult, statsResult] = await Promise.all([
        adminGetAllTickets(filters),
        adminGetTicketStats(),
      ]);

      if (ticketsResult.success && ticketsResult.tickets) {
        setTickets(ticketsResult.tickets);
      } else {
        setError(ticketsResult.error || "Failed to load tickets.");
      }

      if (statsResult.success && statsResult.stats) {
        setStats(statsResult.stats);
      }
    } catch {
      setError("Something went wrong while loading data.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const didMountRef = useRef(false);

  const loadFeatureRequests = useCallback(async () => {
    setLoadingFeatures(true);
    try {
      const result = await adminGetAllFeatureRequests(featureFilters);
      if (result.success && result.featureRequests) {
        setFeatureRequests(result.featureRequests);
      }
    } catch {
      console.error("Failed to load feature requests");
    } finally {
      setLoadingFeatures(false);
    }
  }, [featureFilters]);

  const loadFeedback = useCallback(async () => {
    setLoadingFeedback(true);
    try {
      const result = await adminGetAllFeedback(feedbackFilter);
      if (result.success && result.feedback) {
        setFeedback(result.feedback);
      }
    } catch {
      console.error("Failed to load feedback");
    } finally {
      setLoadingFeedback(false);
    }
  }, [feedbackFilter]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      loadData();
      loadFeatureRequests();
      loadFeedback();
    }
  }, [loadData, loadFeatureRequests, loadFeedback]);

  const handleSearchChange = useCallback((value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      loadData();
    }, 400);
  }, [loadData]);

  const handleFilterChange = useCallback(async (key: keyof AdminFilter, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setLoading(true);
    setError(null);
    try {
      const newFilters = { ...filters, [key]: value };
      const result = await adminGetAllTickets(newFilters);
      if (result.success && result.tickets) {
        setTickets(result.tickets);
      } else {
        setError(result.error || "Failed to load tickets.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  async function handleSelectTicket(ticketId: string) {
    setSelectedTicketId(ticketId);
    setLoadingDetail(true);
    setDetailTicket(null);
    setDetailMessages([]);
    try {
      const result = await getTicketById(ticketId);
      if (result.success && result.ticket && result.messages) {
        setDetailTicket(result.ticket);
        setDetailMessages(result.messages);
      }
    } catch {
      console.error("Failed to load ticket detail");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleSendReply() {
    if (!selectedTicketId || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const result = await adminReplyToTicket(selectedTicketId, replyText.trim());
      if (result.success && result.message) {
        setDetailMessages((prev) => [...prev, result.message!]);
        setReplyText("");
        toast.success("Reply sent", {
          description: "Your response has been sent to the user.",
        });
      } else {
        console.error("Failed to send reply:", result.error);
        toast.error("Failed to send reply", {
          description: result.error || "Please try again later.",
        });
      }
    } finally {
      setSendingReply(false);
    }
  }

  async function handleCloseTicket() {
    if (!selectedTicketId) return;
    setClosing(true);
    try {
      const result = await adminCloseTicket(selectedTicketId);
      if (result.success) {
        setDetailTicket((prev) => {
          if (!prev) return prev;
          return { ...prev, status: "Closed" as TicketStatus, closed_at: new Date().toISOString() };
        });
        await loadData();
        toast.success("Ticket closed", {
          description: "The support ticket has been closed.",
        });
      } else {
        console.error("Failed to close ticket:", result.error);
        toast.error("Failed to close ticket", {
          description: result.error || "Please try again later.",
        });
      }
    } finally {
      setClosing(false);
    }
  }

  async function handleSelectFeature(featureId: string) {
    setSelectedFeatureId(featureId);
    const feature = featureRequests.find((f) => f.id === featureId);
    if (feature) {
      setDetailFeature(feature);
      setFeatureStatus(feature.status);
      setFeatureImportance(feature.importance);
      setFeatureAdminResponse(feature.admin_response || "");
    }
  }

  async function handleUpdateFeature() {
    if (!selectedFeatureId) return;
    setUpdatingFeature(true);
    try {
      const result = await adminUpdateFeatureRequest(selectedFeatureId, {
        status: featureStatus as FeatureRequestStatus,
        importance: featureImportance as FeatureImportance,
        admin_response: featureAdminResponse || undefined,
      });
      if (result.success) {
        await loadFeatureRequests();
        toast.success("Feature request updated", {
          description: "The feature request has been updated successfully.",
        });
      } else {
        console.error("Failed to update feature request:", result.error);
        toast.error("Failed to update", {
          description: result.error || "Please try again later.",
        });
      }
    } finally {
      setUpdatingFeature(false);
    }
  }

  async function handleFeatureFilterChange(key: keyof FeatureFilter, value: string) {
    setFeatureFilters((prev) => ({ ...prev, [key]: value }));
    setLoadingFeatures(true);
    try {
      const newFilters = { ...featureFilters, [key]: value };
      const result = await adminGetAllFeatureRequests(newFilters);
      if (result.success && result.featureRequests) {
        setFeatureRequests(result.featureRequests);
      }
    } catch {
      console.error("Failed to load feature requests");
    } finally {
      setLoadingFeatures(false);
    }
  }

  async function handleFeedbackFilterChange(type: string) {
    setFeedbackFilter({ type });
    setLoadingFeedback(true);
    try {
      const result = await adminGetAllFeedback({ type });
      if (result.success && result.feedback) {
        setFeedback(result.feedback);
      }
    } catch {
      console.error("Failed to load feedback");
    } finally {
      setLoadingFeedback(false);
    }
  }

  return (
    <div className="min-h-screen w-full">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 sm:mb-10"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="grid size-10 sm:size-11 place-items-center rounded-xl bg-gradient-to-br from-cyan-600/20 to-violet-600/20 border border-cyan-500/20">
              <Headphones className="size-5 sm:size-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-tx-heading tracking-tight">Support</h1>
              <p className="text-sm text-violet-300/70">Manage support tickets and responses</p>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="flex items-center gap-2 mb-8"
        >
          <Button
            variant={activeTab === "tickets" ? "default" : "ghost"}
            onClick={() => setActiveTab("tickets")}
            className={cn(
              "rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === "tickets"
                ? "bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-metadata shadow-lg shadow-cyan-600/20"
                : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            )}
          >
            <Ticket className="size-4 mr-2" />
            Support Tickets
          </Button>
          <Button
            variant={activeTab === "features" ? "default" : "ghost"}
            onClick={() => setActiveTab("features")}
            className={cn(
              "rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === "features"
                ? "bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-metadata shadow-lg shadow-cyan-600/20"
                : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            )}
          >
            <Lightbulb className="size-4 mr-2" />
            Feature Requests
          </Button>
          <Button
            variant={activeTab === "feedback" ? "default" : "ghost"}
            onClick={() => setActiveTab("feedback")}
            className={cn(
              "rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === "feedback"
                ? "bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-metadata shadow-lg shadow-cyan-600/20"
                : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            )}
          >
            <Heart className="size-4 mr-2" />
            Feedback
          </Button>
          <Button
            variant={activeTab === "channels" ? "default" : "ghost"}
            onClick={() => setActiveTab("channels")}
            className={cn(
              "rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === "channels"
                ? "bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-metadata shadow-lg shadow-cyan-600/20"
                : "text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            )}
          >
            <Globe className="size-4 mr-2" />
            Support Channels
          </Button>
        </motion.div>

        {/* Stats - Only show on tickets tab */}
        {stats && activeTab === "tickets" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-8"
          >
            <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
              <CardContent className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="grid size-10 sm:size-12 place-items-center rounded-xl bg-violet-950/40 border border-violet-500/20 shrink-0">
                  <Ticket className="size-5 sm:size-6 text-violet-300/70" />
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-tx-heading">{stats.total}</p>
                  <p className="text-xs sm:text-sm text-violet-300/50">Total Tickets</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
              <CardContent className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="grid size-10 sm:size-12 place-items-center rounded-xl bg-lime-400/10 border border-lime-400/20 shrink-0">
                  <Clock className="size-5 sm:size-6 text-lime-400" />
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-tx-heading">{stats.open}</p>
                  <p className="text-xs sm:text-sm text-violet-300/50">Open</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
              <CardContent className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="grid size-10 sm:size-12 place-items-center rounded-xl bg-blue-400/10 border border-blue-400/20 shrink-0">
                  <BarChart3 className="size-5 sm:size-6 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-tx-heading">{stats.inProgress}</p>
                  <p className="text-xs sm:text-sm text-violet-300/50">In Progress</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl">
              <CardContent className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="grid size-10 sm:size-12 place-items-center rounded-xl bg-emerald-400/10 border border-emerald-400/20 shrink-0">
                  <Ticket className="size-5 sm:size-6 text-emerald-400" />
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-tx-heading">{stats.resolved}</p>
                  <p className="text-xs sm:text-sm text-violet-300/50">Resolved</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl col-span-2 sm:col-span-1">
              <CardContent className="p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
                <div className="grid size-10 sm:size-12 place-items-center rounded-xl bg-cyan-400/10 border border-cyan-400/20 shrink-0">
                  <AlertTriangle className="size-5 sm:size-6 text-cyan-400" />
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-bold text-tx-heading">{stats.urgent}</p>
                  <p className="text-xs sm:text-sm text-violet-300/50">Urgent</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Search & Filters - Only show on tickets tab */}
        {activeTab === "tickets" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6"
          >
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
            <input
              type="text"
              placeholder="Search by ticket ID, subject, or user..."
              defaultValue={filters.search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl bg-violet-950/40 border border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50 focus:outline-none focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
            />
          </div>
          <Button
            variant="ghost"
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "h-10 sm:h-11 rounded-xl border transition-all duration-200",
              showFilters
                ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                : "border-violet-500/20 text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40"
            )}
          >
            <Filter className="size-4 mr-2" />
            Filters
            {(filters.status !== "All" || filters.priority !== "All" || filters.category !== "All") && (
              <span className="ml-1.5 size-2 rounded-full bg-cyan-500" />
            )}
          </Button>
          </motion.div>
        )}

        {/* Filter Bar - Only show on tickets tab */}
        {activeTab === "tickets" && showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.08] mb-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Status</label>
                <Select
                  value={filters.status}
                  onValueChange={(v) => handleFilterChange("status", v as TicketStatus | "All")}
                >
                  <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                    <SelectItem value="All">All</SelectItem>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{STATUS_ICONS[s]} {s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Priority</label>
                <Select
                  value={filters.priority}
                  onValueChange={(v) => handleFilterChange("priority", v as TicketPriority | "All")}
                >
                  <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                    <SelectItem value="All">All</SelectItem>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Category</label>
                <Select
                  value={filters.category}
                  onValueChange={(v) => handleFilterChange("category", v as TicketCategory | "All")}
                >
                  <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                    <SelectItem value="All">All</SelectItem>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </motion.div>
        )}

        {/* Ticket Table - Only show on tickets tab */}
        {activeTab === "tickets" && !selectedTicketId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <Skeleton className="h-5 w-48 bg-violet-950/40" />
                        <Skeleton className="h-4 w-72 bg-violet-950/40" />
                        <Skeleton className="h-4 w-40 bg-violet-950/40" />
                      </div>
                      <Skeleton className="h-6 w-24 bg-violet-950/40" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-16">
                <div className="size-14 mx-auto mb-4 rounded-full bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
                  <AlertTriangle className="size-7 text-cyan-400" />
                </div>
                <h3 className="text-lg font-semibold text-tx-heading mb-2">Something went wrong</h3>
                <p className="text-violet-300/70 mb-4">{error}</p>
                <Button
                  onClick={loadData}
                  className="bg-violet-950/40 border border-violet-500/20 text-tx-heading hover:bg-violet-950/30 rounded-xl"
                >
                  Try Again
                </Button>
              </div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-16">
                <div className="size-14 mx-auto mb-4 rounded-full bg-violet-950/40 flex items-center justify-center border border-violet-500/20">
                  <Ticket className="size-7 text-violet-300/50" />
                </div>
                <h3 className="text-lg font-semibold text-tx-heading mb-2">No tickets found</h3>
                <p className="text-violet-300/70">Try adjusting your search or filters.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    onClick={() => handleSelectTicket(ticket.id)}
                    className="w-full text-left group p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06] hover:border-violet-500/20 hover:bg-[#0f021a]/[0.04] transition-all duration-300"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="text-xs font-mono text-violet-300/50">{ticket.ticket_number}</span>
                          <Badge className={cn("text-xs border", PRIORITY_COLORS[ticket.priority])}>
                            {ticket.priority}
                          </Badge>
                          <Badge className={cn("text-xs border", STATUS_COLORS[ticket.status])}>
                            {STATUS_ICONS[ticket.status]} {ticket.status}
                          </Badge>
                        </div>
                        <h4 className="text-sm font-semibold text-tx-heading truncate group-hover:text-cyan-300 transition-colors">
                          {ticket.subject}
                        </h4>
                        <p className="text-xs text-violet-300/50 mt-1 line-clamp-1">{ticket.message}</p>
                        <div className="flex flex-wrap items-center gap-3 mt-2">
                          <span className="text-xs text-violet-300/50">{(ticket as SupportTicket & { user_email?: string }).user_email || ticket.user_id}</span>
                          <span className="text-xs text-violet-300/45">•</span>
                          <span className="text-xs text-violet-300/50">{ticket.category}</span>
                          <span className="text-xs text-violet-300/45">•</span>
                          <span className="text-xs text-violet-300/50 flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatDate(ticket.created_at)}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="size-5 text-violet-300/45 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Ticket Detail - Only show on tickets tab */}
        {activeTab === "tickets" && selectedTicketId && detailTicket && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto"
          >
            <div className="flex items-center gap-3 mb-6">
              <Button
                variant="ghost"
                onClick={() => { setSelectedTicketId(null); setDetailTicket(null); setDetailMessages([]); }}
                className="text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40 rounded-xl"
              >
                ← Back
              </Button>
            </div>

            <Card className="bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08] backdrop-blur-xl shadow-2xl shadow-black/20 mb-6">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className="text-xs font-mono text-violet-300/50">{detailTicket.ticket_number}</span>
                  <Badge className={cn("text-xs border", PRIORITY_COLORS[detailTicket.priority])}>
                    {detailTicket.priority}
                  </Badge>
                  <Badge className={cn("text-xs border", STATUS_COLORS[detailTicket.status])}>
                    {STATUS_ICONS[detailTicket.status]} {detailTicket.status}
                  </Badge>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-tx-heading mb-2">{detailTicket.subject}</h2>
                <p className="text-sm text-violet-300/70 mb-1">{detailTicket.category}</p>
                <p className="text-xs text-violet-300/50 mb-4">User: {detailTicket.user_id}</p>
                <p className="text-sm text-violet-200/90 leading-relaxed mb-4">{detailTicket.message}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-violet-300/50">
                  <span>Created: {formatDate(detailTicket.created_at)}</span>
                  <span>Updated: {formatDate(detailTicket.updated_at)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Admin Controls */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <Select
                value={detailTicket.status}
                onValueChange={async (v) => {
                  if (!selectedTicketId) return;
                  const result = await adminUpdateTicket(selectedTicketId, { status: v as TicketStatus });
                  if (result.success) {
                    setDetailTicket((prev) => prev ? { ...prev, status: v as TicketStatus } : prev);
                    await loadData();
                    toast.success("Status updated", {
                      description: `Ticket status changed to ${v}.`,
                    });
                  } else {
                    toast.error("Failed to update status", {
                      description: result.error || "Please try again later.",
                    });
                  }
                }}
              >
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 rounded-xl w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>{STATUS_ICONS[s]} {s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={detailTicket.priority}
                onValueChange={async (v) => {
                  if (!selectedTicketId) return;
                  const result = await adminUpdateTicket(selectedTicketId, { priority: v as TicketPriority });
                  if (result.success) {
                    setDetailTicket((prev) => prev ? { ...prev, priority: v as TicketPriority } : prev);
                    toast.success("Priority updated", {
                      description: `Ticket priority changed to ${v}.`,
                    });
                  } else {
                    toast.error("Failed to update priority", {
                      description: result.error || "Please try again later.",
                    });
                  }
                }}
              >
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 rounded-xl w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {detailTicket.status !== "Closed" && (
                <Button
                  onClick={handleCloseTicket}
                  disabled={closing}
                  variant="outline"
                  className="border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 rounded-xl"
                >
                  {closing ? "Closing..." : "Close Ticket"}
                </Button>
              )}
            </div>

            {/* Messages */}
            {loadingDetail ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-2xl bg-violet-950/40" />
                ))}
              </div>
            ) : (
              <div className="space-y-4 mb-6">
                {detailMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex",
                      msg.sender_type === "admin" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] sm:max-w-[70%] p-4 rounded-2xl",
                        msg.sender_type === "admin"
                          ? "bg-gradient-to-br from-blue-600/20 to-indigo-600/10 border border-blue-500/20 text-tx-primary"
                          : "bg-[#0f021a]/[0.04] border border-violet-500/20/[0.08] text-violet-200/90"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-violet-300/70">
                          {msg.sender_type === "admin" ? "Support Team" : "User"}
                        </span>
                        <span className="text-xs text-violet-300/45">•</span>
                        <span className="text-xs text-violet-300/50">{formatDate(msg.created_at)}</span>
                      </div>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reply Form */}
            {detailTicket.status !== "Closed" && (
              <Card className="bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08] backdrop-blur-xl">
                <CardContent className="p-4 sm:p-6">
                  <div className="space-y-3">
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a response to the user..."
                      rows={3}
                      className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 resize-none"
                    />
                    <Button
                      onClick={handleSendReply}
                      disabled={sendingReply || !replyText.trim()}
                      className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary rounded-xl disabled:opacity-50"
                    >
                      {sendingReply ? "Sending..." : "Send Reply"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Feature Requests Tab */}
        {activeTab === "features" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Feature Filters */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
                <input
                  type="text"
                  placeholder="Search feature requests..."
                  defaultValue={featureFilters.search}
                  onChange={(e) => handleFeatureFilterChange("search", e.target.value)}
                  className="w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl bg-violet-950/40 border border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50 focus:outline-none focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-300"
                />
              </div>
              <Select value={featureFilters.status} onValueChange={(v) => handleFeatureFilterChange("status", v)}>
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-metadata h-10 sm:h-11 rounded-xl w-full sm:w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  <SelectItem value="All">All Status</SelectItem>
                  {FEATURE_STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={featureFilters.category} onValueChange={(v) => handleFeatureFilterChange("category", v)}>
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-10 sm:h-11 rounded-xl w-full sm:w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  <SelectItem value="All">All Categories</SelectItem>
                  {FEATURE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!selectedFeatureId ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                {loadingFeatures ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]">
                        <Skeleton className="h-5 w-48 bg-violet-950/40 mb-2" />
                        <Skeleton className="h-4 w-72 bg-violet-950/40 mb-2" />
                        <Skeleton className="h-4 w-40 bg-violet-950/40" />
                      </div>
                    ))}
                  </div>
                ) : featureRequests.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="size-14 mx-auto mb-4 rounded-full bg-violet-950/40 flex items-center justify-center border border-violet-500/20">
                      <Lightbulb className="size-7 text-violet-300/50" />
                    </div>
                    <h3 className="text-lg font-semibold text-tx-heading mb-2">No feature requests yet</h3>
                    <p className="text-violet-300/70">Feature requests submitted by users will appear here.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {featureRequests.map((request) => (
                      <button
                        key={request.id}
                        onClick={() => handleSelectFeature(request.id)}
                        className="w-full text-left p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06] hover:border-violet-500/20 hover:bg-[#0f021a]/[0.04] transition-all duration-200 group"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-mono text-violet-300/50">{request.request_number}</span>
                              <Badge className={cn("text-xs border", FEATURE_STATUS_COLORS[request.status])}>
                                {request.status}
                              </Badge>
                            </div>
                            <h3 className="text-base sm:text-lg font-semibold text-tx-heading mb-1 truncate">{request.title}</h3>
                            <p className="text-sm text-violet-300/70 mb-2 line-clamp-2">{request.description}</p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-violet-300/50">
                              <span>{request.category}</span>
                              <span>•</span>
                              <span>{request.importance}</span>
                              <span>•</span>
                              <span>User: {request.user_email || request.user_id}</span>
                            </div>
                          </div>
                          <ChevronRight className="size-5 text-violet-300/45 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto"
              >
                <div className="flex items-center gap-3 mb-6">
                  <Button
                    variant="ghost"
                    onClick={() => { setSelectedFeatureId(null); setDetailFeature(null); }}
                    className="text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40 rounded-xl"
                  >
                    ← Back
                  </Button>
                </div>

                <Card className="bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08] backdrop-blur-xl shadow-2xl shadow-black/20 mb-6">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-xs font-mono text-violet-300/50">{detailFeature?.request_number}</span>
                      <Badge className={cn("text-xs border", FEATURE_STATUS_COLORS[detailFeature?.status || "Submitted"])}>
                        {detailFeature?.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl sm:text-2xl text-tx-heading">{detailFeature?.title}</CardTitle>
                    <CardDescription className="text-violet-300/70">
                      {detailFeature?.category} • {detailFeature?.importance}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-violet-200/90 leading-relaxed mb-4">{detailFeature?.description}</p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-violet-300/50 mb-4">
                      <span>Created: {formatDate(detailFeature?.created_at || "")}</span>
                      <span>User: {(detailFeature as FeatureRequest & { user_email?: string })?.user_email || detailFeature?.user_id}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Admin Controls */}
                <Card className="bg-[#0f021a]/[0.03] border border-violet-500/20/[0.08] backdrop-blur-xl">
                  <CardHeader>
                    <CardTitle className="text-tx-heading text-lg">Update Feature Request</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Status</Label>
                        <Select value={featureStatus} onValueChange={setFeatureStatus}>
                          <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                            {FEATURE_STATUS_OPTIONS.map((s) => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Importance</Label>
                        <Select value={featureImportance} onValueChange={setFeatureImportance}>
                          <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                            {FEATURE_IMPORTANCE.map((imp) => (
                              <SelectItem key={imp} value={imp}>{imp}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Admin Response</Label>
                      <Textarea
                        value={featureAdminResponse}
                        onChange={(e) => setFeatureAdminResponse(e.target.value)}
                        placeholder="Write a response to the user..."
                        rows={3}
                        className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 resize-none"
                      />
                    </div>
                    <Button
                      onClick={handleUpdateFeature}
                      disabled={updatingFeature}
                      className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary rounded-xl disabled:opacity-50"
                    >
                      {updatingFeature ? "Updating..." : "Update Feature Request"}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Feedback Tab */}
        {activeTab === "feedback" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Feedback Filter */}
            <div className="flex items-center gap-3">
              <Select value={feedbackFilter.type} onValueChange={handleFeedbackFilterChange}>
                <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-metadata h-10 sm:h-11 rounded-xl w-full sm:w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                  <SelectItem value="All">All Types</SelectItem>
                  <SelectItem value="General Feedback">General Feedback</SelectItem>
                  <SelectItem value="Bug Report">Bug Report</SelectItem>
                  <SelectItem value="Music Feedback">Music Feedback</SelectItem>
                  <SelectItem value="UI/UX Feedback">UI/UX Feedback</SelectItem>
                  <SelectItem value="Suggestion">Suggestion</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              {loadingFeedback ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]">
                      <Skeleton className="h-5 w-32 bg-violet-950/40 mb-2" />
                      <Skeleton className="h-4 w-full bg-violet-950/40 mb-2" />
                      <Skeleton className="h-4 w-48 bg-violet-950/40" />
                    </div>
                  ))}
                </div>
              ) : feedback.length === 0 ? (
                <div className="text-center py-16">
                  <div className="size-14 mx-auto mb-4 rounded-full bg-violet-950/40 flex items-center justify-center border border-violet-500/20">
                    <Heart className="size-7 text-violet-300/50" />
                  </div>
                  <h3 className="text-lg font-semibold text-tx-heading mb-2">No feedback yet</h3>
                  <p className="text-violet-300/70">Feedback submitted by users will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {feedback.map((item) => (
                    <Card key={item.id} className="bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06] backdrop-blur-xl">
                      <CardHeader>
                        <div className="flex items-center justify-between gap-3">
                          <Badge className="bg-violet-950/40 border-violet-500/20 text-violet-200/90 text-xs">{item.type}</Badge>
                          {item.rating && (
                            <div className="flex gap-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <span key={i} className={cn("text-xs", i < (item.rating || 0) ? "text-lime-400" : "text-violet-300/45")}>★</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <CardTitle className="text-tx-heading text-base">User: {item.user_email || item.user_id}</CardTitle>
                        <CardDescription className="text-violet-300/50 text-xs">{formatDate(item.created_at)}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-violet-200/90 leading-relaxed">{item.message}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}

        {/* Channels Tab */}
        {activeTab === "channels" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <AdminSupportChannels />
          </motion.div>
        )}
      </div>
    </div>
  );
}

