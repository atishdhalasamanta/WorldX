"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import { ArrowLeft, Search, MessageSquare, AlertTriangle, Filter, Send, Loader2, WifiOff, Check, CheckCheck, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "@/app/admin/components/AdminAuthGuard";
import { useSupportChatStore, type MessageStatus } from "@/lib/stores/supportChatStore";
import { supabase } from "@/lib/supabase/client";
import type { WhatsAppConversation, WhatsAppMessage } from "@/lib/whatsapp";

const STATUS_OPTIONS = ["all", "open", "pending", "resolved", "closed"] as const;

export default function AdminWhatsAppInboxPage() {
  useAdminAuth();

  const {
    conversations,
    selectedConversationId,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    connectionStatus,
    unreadTotal,
    setConversations,
    updateConversation,
    setSelectedConversationId,
    setMessages,
    appendMessage,
    updateMessage,
    setIsLoadingMessages,
    setUnreadTotal,
  } = useSupportChatStore();

  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ status: "all", search: "" });
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [supportTyping, setSupportTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    handleOnline();
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!selectedConversationId) return;

    if (typingChannelRef.current) {
      supabase.removeChannel(typingChannelRef.current);
    }

    const channel = supabase.channel(`admin-typing-${selectedConversationId}`);

    channel
      .on("broadcast", { event: "typing" }, (payload) => {
        const data = payload.payload as { user_id?: string; is_typing: boolean };
        setSupportTyping(data.is_typing);
      })
      .subscribe();

    typingChannelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      typingChannelRef.current = null;
    };
  }, [selectedConversationId]);

  const loadConversations = useCallback(async () => {
    setError(null);
    try {
      const convRes = await fetch(`/api/admin/support/conversations?status=${filters.status}&search=${encodeURIComponent(filters.search)}`);

      if (convRes.ok) {
        const data = await convRes.json();
        setConversations(data.conversations || []);
        if (data.unreadTotal !== undefined) {
          setUnreadTotal(data.unreadTotal);
        }
      }
    } catch {
      setError("Failed to load data");
    }
  }, [filters.status, filters.search, setConversations, setUnreadTotal]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => loadConversations());
    return () => cancelAnimationFrame(raf);
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedConversationId) return;

    let cancelled = false;

    async function loadMessages() {
      setIsLoadingMessages(true);
      try {
        const res = await fetch(`/api/admin/support/conversations/${selectedConversationId}/messages`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setMessages(data.messages || []);
          }
        }
      } catch {
        console.error("Failed to load messages");
      } finally {
        if (!cancelled) {
          setIsLoadingMessages(false);
        }
      }
    }

    loadMessages();

    const channel = supabase
      .channel(`admin-support-messages-${selectedConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "whatsapp_messages",
          filter: `conversation_id=eq.${selectedConversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as WhatsAppMessage;
          appendMessage(newMsg);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "whatsapp_messages",
          filter: `conversation_id=eq.${selectedConversationId}`,
        },
        (payload) => {
          const updatedMsg = payload.new as WhatsAppMessage;
          updateMessage(updatedMsg.id, updatedMsg);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [selectedConversationId, setMessages, setIsLoadingMessages, appendMessage, updateMessage]);

  useEffect(() => {
    if (!selectedConversationId) return;

    const channel = supabase
      .channel(`admin-support-conv-${selectedConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "whatsapp_conversations",
          filter: `id=eq.${selectedConversationId}`,
        },
        (payload) => {
          const updated = payload.new as WhatsAppConversation;
          updateConversation(selectedConversationId, updated);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConversationId, updateConversation]);

  async function handleSelectConversation(convId: string) {
    setSelectedConversationId(convId);
    setMessages([]);
    setReplyText("");
    setSupportTyping(false);

    const conv = conversations.find((c) => c.id === convId);
    if (conv?.unread_count && conv.unread_count > 0) {
      await fetch(`/api/admin/support/conversations/${convId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unread_count: 0 }),
      });
    }
  }

  async function handleSendReply() {
    if (!selectedConversationId || !replyText.trim() || sendingReply) return;
    setSendingReply(true);

    try {
      const res = await fetch("/api/admin/support/conversations/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversation_id: selectedConversationId,
          body: replyText.trim(),
          sender_type: "admin",
          direction: "outbound",
        }),
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        appendMessage(data.message);
        setReplyText("");
        toast.success("Reply sent");
        loadConversations();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(errorData.error || "Failed to send reply");
      }
    } finally {
      setSendingReply(false);
    }
  }

  async function handleCloseConversation() {
    if (!selectedConversationId) return;
    try {
      const res = await fetch(`/api/admin/support/conversations/${selectedConversationId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "closed" }),
      });

      if (res.ok) {
        updateConversation(selectedConversationId, { status: "closed" });
        toast.success("Conversation closed");
        loadConversations();
      }
    } catch {
      toast.error("Failed to close conversation");
    }
  }

  function handleSearchChange(value: string) {
    setFilters((prev) => ({ ...prev, search: value }));
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      loadConversations();
    }, 400);
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getStatusIcon(status: MessageStatus) {
    switch (status) {
      case "queued":
        return <Loader2 className="size-3 animate-spin text-violet-300/50" />;
      case "sent":
        return <Check className="size-3 text-violet-300/50" />;
      case "delivered":
        return <CheckCheck className="size-3 text-violet-300/70" />;
      case "read":
        return <CheckCheck className="size-3 text-blue-400" />;
      case "failed":
        return <AlertCircle className="size-3 text-cyan-400" />;
      case "received":
        return <Check className="size-3 text-violet-300/50" />;
      default:
        return null;
    }
  }

  const selectedConversation = conversations.find((c) => c.id === selectedConversationId);

  return (
    <div className="flex h-[calc(100vh-200px)] min-h-[500px]">
      {/* Conversation List */}
      <div className="w-full sm:w-80 lg:w-96 border-r border-violet-500/20 flex flex-col bg-[#080102]">
        <div className="shrink-0 p-4 border-b border-violet-500/20 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-violet-300/50" />
            <input
              type="text"
              placeholder="Search by phone or name..."
              value={filters.search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-violet-950/40 border border-violet-500/20 text-tx-metadata placeholder:text-violet-300/50 focus:outline-none focus:border-emerald-500/40 focus:ring-2 focus:ring-emerald-500/20 transition-all duration-300"
            />
          </div>
          <div className="flex items-center gap-2">
            <Select value={filters.status} onValueChange={(v) => setFilters((prev) => ({ ...prev, status: v }))}>
              <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-metadata h-8 rounded-lg text-xs flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s} className="text-xs">{s === "all" ? "All Status" : s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowFilters((v) => !v)}
              className={cn("size-8 rounded-lg border text-violet-300/70 hover:text-tx-hover", showFilters ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-violet-500/20")}
            >
              <Filter className="size-3.5" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1">
          {isLoadingConversations ? (
            <div className="p-3 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06]">
                  <Skeleton className="h-4 w-32 bg-violet-950/40 mb-2" />
                  <Skeleton className="h-3 w-48 bg-violet-950/40" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <AlertTriangle className="size-8 text-cyan-400 mx-auto mb-2" />
              <p className="text-sm text-violet-300/70">{error}</p>
              <Button onClick={loadConversations} className="mt-2 text-xs bg-violet-950/40 border border-violet-500/20 text-tx-primary">Retry</Button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center">
              <MessageSquare className="size-8 text-violet-300/45 mx-auto mb-2" />
              <p className="text-sm text-violet-300/50">No conversations found</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv.id)}
                  className={cn(
                    "w-full text-left p-3 rounded-xl transition-all duration-200",
                    selectedConversationId === conv.id
                      ? "bg-gradient-to-r from-emerald-600/15 to-teal-600/10 border border-emerald-500/20"
                      : "bg-[#0f021a]/[0.02] border border-violet-500/20/[0.06] hover:bg-[#0f021a]/[0.04] hover:border-violet-500/20"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 text-tx-primary text-[10px] font-bold shrink-0">
                          {(conv.contact_name || conv.name || conv.phone_number || "?").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-tx-primary truncate">
                            {conv.contact_name || conv.name || conv.phone_number}
                          </p>
                          <p className="text-[10px] text-violet-300/50 truncate">
                            {conv.last_message_preview || "No messages yet"}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] text-violet-300/50">
                        {conv.last_message_at ? formatDate(conv.last_message_at) : ""}
                      </span>
                      {conv.unread_count > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-tx-primary text-[10px] font-bold">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className={cn("flex-1 flex flex-col bg-[#090b18]", !selectedConversationId && "hidden sm:flex")}>
        {selectedConversationId && selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="shrink-0 flex items-center justify-between px-4 h-14 border-b border-violet-500/20 bg-[#080102]/90 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedConversationId(null);
                    setMessages([]);
                    setSupportTyping(false);
                  }}
                  className="sm:hidden size-8 text-violet-300/70 hover:text-tx-hover"
                >
                  <ArrowLeft className="size-4" />
                </Button>
                <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 text-tx-primary text-sm font-bold">
                  {(selectedConversation.contact_name || selectedConversation.name || selectedConversation.phone_number || "?").charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-tx-primary">
                    {selectedConversation.contact_name || selectedConversation.name || selectedConversation.phone_number}
                  </p>
                  <p className="text-[10px] text-violet-300/70 flex items-center gap-1.5">
                    <span className={cn("w-1.5 h-1.5 rounded-full", connectionStatus === "connected" ? "bg-emerald-400 animate-pulse" : "bg-violet-950/50")} />
                    {connectionStatus === "connected" ? "Online" : connectionStatus === "reconnecting" ? "Reconnecting..." : "Offline"}
                    {supportTyping && <span className="text-emerald-400 animate-pulse ml-1">typing...</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", 
                  selectedConversation.channel === "whatsapp" ? "text-emerald-400 border-emerald-400/20 bg-emerald-400/10" : "text-blue-400 border-blue-400/20 bg-blue-400/10"
                )}>
                  {selectedConversation.channel === "whatsapp" ? "WhatsApp" : "Web"}
                </span>
                <Badge className={cn("text-[10px] border",
                  selectedConversation.status === "open" ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" :
                  selectedConversation.status === "closed" ? "text-cyan-400 bg-cyan-400/10 border-cyan-400/20" :
                  "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20"
                )}>
                  {selectedConversation.status}
                </Badge>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              {isLoadingMessages ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 rounded-2xl bg-violet-950/40" />
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/20 mx-auto mb-4">
                      <MessageSquare className="size-7 text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-tx-heading mb-2">WhatsApp Support Inbox</h3>
                    <p className="text-sm text-violet-300/70 max-w-sm">
                      Select a conversation to view messages and respond to customers.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {messages.map((msg, index) => {
                      const isAdmin = msg.sender_type === "admin";
                      const showDateSeparator =
                        index === 0 ||
                        formatDate(msg.created_at) !== formatDate(messages[index - 1].created_at);

                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          {showDateSeparator && (
                            <div className="flex items-center justify-center my-4">
                              <span className="text-[10px] text-violet-300/50 bg-violet-950/40 px-3 py-1 rounded-full">
                                {formatDate(msg.created_at)}
                              </span>
                            </div>
                          )}
                          <div className={cn("flex", isAdmin ? "justify-end" : "justify-start")}>
                            <div
                              className={cn(
                                "max-w-[80%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl shadow-sm",
                                isAdmin
                                  ? "bg-gradient-to-br from-emerald-600/20 to-teal-600/10 border border-emerald-500/20 text-tx-primary rounded-br-md"
                                  : "bg-[#0f021a]/[0.06] border border-violet-500/20/[0.08] text-violet-200/90 rounded-bl-md"
                              )}
                            >
                              {msg.attachment_url && (
                                <div className="mb-2">
                                  {msg.attachment_mime_type?.startsWith("image/") ? (
                                    <SafeImage
                                      src={msg.attachment_url}
                                      alt={msg.attachment_name || "Attachment"}
                                      width={500}
                                      height={400}
                                      className="max-w-full rounded-lg max-h-48 object-cover"
                                    />
                                  ) : (
                                    <a
                                      href={msg.attachment_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-emerald-400 hover:text-emerald-300 underline flex items-center gap-1"
                                    >
                                      <svg className="size-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                                      {msg.attachment_name || "Download file"}
                                    </a>
                                  )}
                                </div>
                              )}
                              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.body}</p>
                              <div className={cn("flex items-center gap-1.5 mt-1", isAdmin ? "justify-end" : "justify-start")}>
                                <span className="text-[10px] text-violet-300/50">{formatDate(msg.created_at)}</span>
                                {isAdmin && (
                                  <span className="text-violet-300/50 flex items-center gap-0.5">
                                    {getStatusIcon(msg.status as MessageStatus)}
                                  </span>
                                )}
                                {!isAdmin && msg.status === "failed" && (
                                  <span className="text-[10px] text-cyan-400">Failed</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>
              )}
            </ScrollArea>

            {/* Reply Input */}
            {selectedConversation?.status !== "closed" && (
              <div className="shrink-0 p-3 sm:p-4 border-t border-violet-500/20 bg-[#080102]/90 backdrop-blur-xl">
                {!isOnline && (
                  <div className="flex items-center gap-2 mb-2 px-1">
                    <WifiOff className="size-3 text-violet-300/50" />
                    <p className="text-[10px] text-violet-300/50">You are offline.</p>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <div className="flex-1 relative">
                    <Textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                      placeholder="Type a reply..."
                      rows={1}
                      disabled={!isOnline}
                      className="resize-none bg-violet-950/40 border-violet-500/20 text-tx-primary placeholder:text-violet-300/50 rounded-2xl pr-10 py-3 min-h-[40px] max-h-[120px] disabled:opacity-50"
                    />
                  </div>
                  <Button
                    onClick={handleSendReply}
                    disabled={sendingReply || !replyText.trim() || !isOnline}
                    className="shrink-0 size-9 bg-gradient-to-r from-emerald-600 to-teal-600 text-tx-primary rounded-xl hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
                  >
                    {sendingReply ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                  </Button>
                </div>
                <div className="flex items-center justify-between mt-2 px-1">
                  <Select
                    value={selectedConversation?.status || "open"}
                    onValueChange={async (v) => {
                      if (!selectedConversationId) return;
                      await fetch(`/api/admin/support/conversations/${selectedConversationId}/status`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: v }),
                      });
                      updateConversation(selectedConversationId, { status: v });
                      loadConversations();
                    }}
                  >
                    <SelectTrigger className="bg-violet-950/40 border-violet-500/20 text-tx-primary h-7 rounded-lg text-[10px] w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f0005] border-violet-500/20 text-tx-primary">
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedConversation?.status !== "closed" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCloseConversation}
                      className="text-cyan-400 hover:text-cyan-300 text-[10px] h-7"
                    >
                      Close
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border border-emerald-500/20 mx-auto mb-4">
                <MessageSquare className="size-7 text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-tx-heading mb-2">WhatsApp Support Inbox</h3>
              <p className="text-sm text-violet-300/70 max-w-sm">
                Select a conversation from the list to view messages and respond to customers via WhatsApp.
              </p>
              {unreadTotal > 0 && (
                <Badge className="mt-4 bg-emerald-600/20 border-emerald-500/30 text-emerald-300">
                  {unreadTotal} unread message{unreadTotal !== 1 ? "s" : ""}
                </Badge>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
