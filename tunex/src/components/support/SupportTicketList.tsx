"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Ticket, Clock, ChevronRight, Search, Filter, AlertTriangle, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getUserTickets,
  getTicketById,
  addSupportMessage,
} from "@/app/actions/support";
import {
  CATEGORIES,
  PRIORITIES,
  STATUS_OPTIONS,
  STATUS_COLORS,
  STATUS_ICONS,
  PRIORITY_COLORS,
  formatDate,
  formatRelativeDate,
} from "./support-utils";
import type { SupportTicket, SupportMessage, TicketCategory, TicketStatus, TicketPriority } from "@/types";

type TicketFilter = {
  status: TicketStatus | "All";
  priority: TicketPriority | "All";
  category: TicketCategory | "All";
  search: string;
};

export function SupportTicketList() {
  const [tickets, setTickets] = useState<(SupportTicket & { unread?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<TicketFilter>({
    status: "All",
    priority: "All",
    category: "All",
    search: "",
  });
  const didMountRef = useRef(false);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getUserTickets();
      if (result.success && result.tickets) {
        setTickets(result.tickets);
      } else {
        setError(result.error || "Failed to load tickets.");
      }
    } catch {
      setError("Something went wrong while loading tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      loadTickets();
    }
  }, [loadTickets]);

  const handleSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      loadTickets();
    }, 400);
  };

  const handleFilterChange = async (key: keyof TicketFilter, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setLoading(true);
    setError(null);
    try {
      const result = await getUserTickets();
      if (result.success && result.tickets) {
        let filtered = result.tickets;
        if (value !== "All") {
          filtered = filtered.filter((t) => {
            if (key === "status") return t.status === value;
            if (key === "priority") return t.priority === value;
            if (key === "category") return t.category === value;
            return true;
          });
        }
        setTickets(filtered);
      } else {
        setError(result.error || "Failed to load tickets.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card id="my-tickets" className="bg-[#0f021a]/[0.03] border-violet-500/20/[0.08] backdrop-blur-xl scroll-mt-24">
      <CardHeader>
        <CardTitle className="text-tx-heading text-lg flex items-center gap-2">
          📋 My Support Requests
        </CardTitle>
        <CardDescription className="text-violet-300/70">
          View and manage your support tickets.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
            <Input
              placeholder="Search by subject or ticket number..."
              defaultValue={filters.search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 focus:outline-none focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/20"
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
        </div>

        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="p-4 sm:p-5 rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.08]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Status</Label>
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
                <Label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Priority</Label>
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
                <Label className="text-xs font-medium text-violet-300/70 uppercase tracking-wider">Category</Label>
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

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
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
              onClick={loadTickets}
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
            <h3 className="text-lg font-semibold text-tx-heading mb-2">😊 Nothing Here Yet</h3>
            <p className="text-violet-300/70 mb-4">
              You haven&apos;t contacted TuneX Support yet. If you ever need help,
              we&apos;re only a call, message, or email away.
            </p>
            <Button
              asChild
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-link hover:from-cyan-700 hover:to-violet-700"
            >
              <a href="#ticket-form">Contact Support</a>
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {tickets.map((ticket) => (
              <TicketListItem key={ticket.id} ticket={ticket} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TicketListItem({ ticket }: { ticket: SupportTicket & { unread?: number } }) {
  const [showDetail, setShowDetail] = useState(false);

  if (showDetail) {
    return <TicketDetail ticket={ticket} onBack={() => setShowDetail(false)} />;
  }

  return (
    <button
      onClick={() => setShowDetail(true)}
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
            <span className="text-xs text-violet-300/50">{ticket.category}</span>
            <span className="text-xs text-violet-300/45">•</span>
            <span className="text-xs text-violet-300/50 flex items-center gap-1">
              <Clock className="size-3" />
              {formatRelativeDate(ticket.created_at)}
            </span>
          </div>
        </div>
        <ChevronRight className="size-5 text-violet-300/45 group-hover:text-cyan-400 transition-colors shrink-0 mt-1" />
      </div>
    </button>
  );
}

function TicketDetail({
  ticket,
  onBack,
}: {
  ticket: SupportTicket;
  onBack: () => void;
}) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadMessages() {
      setLoading(true);
      try {
        const result = await getTicketById(ticket.id);
        if (result.success && result.messages) {
          setMessages(result.messages);
        } else {
          toast.error(result.error || "Failed to load messages.");
        }
      } catch {
        toast.error("Failed to load messages.");
      } finally {
        setLoading(false);
      }
    }
    loadMessages();
  }, [ticket.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSendReply() {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      const result = await addSupportMessage({
        ticket_id: ticket.id,
        message: replyText.trim(),
      });
      if (result.success && result.message) {
        setMessages((prev) => [...prev, result.message!]);
        setReplyText("");
        toast.success("Reply sent");
      } else {
        toast.error(result.error || "Failed to send reply.");
      }
    } catch {
      toast.error("Failed to send reply.");
    } finally {
      setSending(false);
    }
  }

  const isClosed = ticket.status === "Closed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.08] overflow-hidden"
    >
      <div className="flex items-center gap-3 p-4 sm:p-5 border-b border-violet-500/20/[0.06]">
        <Button
          variant="ghost"
          onClick={onBack}
          className="text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/40 rounded-xl"
        >
          ← Back
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-mono text-violet-300/50">{ticket.ticket_number}</span>
            <Badge className={cn("text-xs border", PRIORITY_COLORS[ticket.priority])}>
              {ticket.priority}
            </Badge>
            <Badge className={cn("text-xs border", STATUS_COLORS[ticket.status])}>
              {STATUS_ICONS[ticket.status]} {ticket.status}
            </Badge>
          </div>
          <h4 className="text-sm font-semibold text-tx-heading truncate">{ticket.subject}</h4>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-4 max-h-[400px] overflow-y-auto">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl bg-violet-950/40" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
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
                      {msg.sender_type === "admin" ? "Support Team" : "You"}
                    </span>
                    <span className="text-xs text-violet-300/45">•</span>
                    <span className="text-xs text-violet-300/50">{formatDate(msg.created_at)}</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {!isClosed && (
        <div className="p-4 sm:p-5 border-t border-violet-500/20/[0.06]">
          <div className="flex gap-3">
            <Input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a reply..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendReply();
                }
              }}
              className="bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-xl"
            />
            <Button
              onClick={handleSendReply}
              disabled={sending || !replyText.trim()}
              className="bg-gradient-to-r from-cyan-600 to-violet-600 text-tx-primary hover:from-cyan-700 hover:to-violet-700 disabled:opacity-50 rounded-xl"
            >
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
