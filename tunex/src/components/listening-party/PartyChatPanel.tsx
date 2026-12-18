"use client";

import { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RoomMessage } from "@/types/listening-party";

interface PartyChatPanelProps {
  messages: RoomMessage[];
  onSendMessage: (text: string) => void;
  currentUserId?: string | null;
}

export function PartyChatPanel({
  messages,
  onSendMessage,
  currentUserId,
}: PartyChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-[#060c18]/90 to-[#02050b]/95 p-4 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.08)]">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-cyan-500/10">
        <MessageSquare className="h-4 w-4 text-cyan-400" />
        <h3 className="text-sm font-bold text-tx-heading">Live Party Chat</h3>
        <span className="text-[10px] text-cyan-400/50 font-mono">
          {messages.length} messages
        </span>
      </div>

      {/* Messages Feed */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 py-3 pr-2 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-cyan-400/50 py-12">
            <Sparkles className="h-6 w-6 mb-2 opacity-50" />
            <p className="text-xs">No messages yet.</p>
            <p className="text-[10px] text-cyan-300/40">Say hello to fellow listeners!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = currentUserId ? msg.userId === currentUserId : false;
            const isSystem = msg.type === "system" || msg.type === "song_added";

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  className="rounded-lg border border-cyan-500/10 bg-cyan-950/20 px-2.5 py-1.5 text-center text-[11px] text-cyan-300/70"
                >
                  <span className="font-semibold text-cyan-200">{msg.userName} </span>
                  {msg.message}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-[10px] font-semibold text-cyan-300/80">
                    {isMe ? "You" : msg.userName}
                  </span>
                  <span className="text-[9px] text-cyan-400/40">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                    isMe
                      ? "bg-gradient-to-r from-cyan-600 to-teal-600 text-tx-primary shadow-[0_0_15px_rgba(6,182,212,0.2)] rounded-tr-sm"
                      : "border border-cyan-500/15 bg-cyan-950/30 text-cyan-100 rounded-tl-sm"
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="pt-2 border-t border-cyan-500/10 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Share your thoughts on the beat..."
          className="border-cyan-500/20 bg-cyan-950/20 text-xs text-cyan-100 placeholder:text-cyan-500/30 focus-visible:border-cyan-400"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!input.trim()}
          className="h-9 w-9 shrink-0 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30 hover:text-tx-hover"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
