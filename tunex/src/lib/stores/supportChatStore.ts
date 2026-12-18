import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { WhatsAppConversation, WhatsAppMessage } from "@/lib/whatsapp";

export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed" | "received";

export interface SupportChatState {
  conversations: WhatsAppConversation[];
  selectedConversationId: string | null;
  messages: WhatsAppMessage[];
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  isSending: boolean;
  connectionStatus: "connecting" | "connected" | "reconnecting" | "offline";
  unreadTotal: number;

  setConversations: (conversations: WhatsAppConversation[]) => void;
  addConversation: (conversation: WhatsAppConversation) => void;
  updateConversation: (id: string, updates: Partial<WhatsAppConversation>) => void;
  setSelectedConversationId: (id: string | null) => void;
  setMessages: (messages: WhatsAppMessage[]) => void;
  appendMessage: (message: WhatsAppMessage) => void;
  updateMessage: (id: string, updates: Partial<WhatsAppMessage>) => void;
  setIsLoadingConversations: (loading: boolean) => void;
  setIsLoadingMessages: (loading: boolean) => void;
  setIsSending: (sending: boolean) => void;
  setConnectionStatus: (status: "connecting" | "connected" | "reconnecting" | "offline") => void;
  setUnreadTotal: (total: number) => void;
  incrementUnread: (conversationId: string) => void;
  clearUnread: (conversationId: string) => void;
}

export const useSupportChatStore = create<SupportChatState>()(
  devtools(
    (set, get) => ({
      conversations: [],
      selectedConversationId: null,
      messages: [],
      isLoadingConversations: true,
      isLoadingMessages: false,
      isSending: false,
      connectionStatus: "connecting",
      unreadTotal: 0,

      setConversations: (conversations) =>
        set({
          conversations,
          unreadTotal: conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0),
        }),

      addConversation: (conversation) =>
        set((state) => {
          const exists = state.conversations.some((c) => c.id === conversation.id);
          if (exists) {
            return {
              conversations: state.conversations.map((c) =>
                c.id === conversation.id ? { ...c, ...conversation } : c
              ),
            };
          }
          return {
            conversations: [conversation, ...state.conversations],
            unreadTotal: state.unreadTotal + (conversation.unread_count || 0),
          };
        }),

      updateConversation: (id, updates) =>
        set((state) => {
          const conversation = state.conversations.find((c) => c.id === id);
          if (!conversation) return state;

          const oldUnread = conversation.unread_count || 0;
          const newUnread = updates.unread_count ?? oldUnread;

          return {
            conversations: state.conversations.map((c) =>
              c.id === id ? { ...c, ...updates } : c
            ),
            unreadTotal:
              state.unreadTotal - oldUnread + newUnread,
          };
        }),

      setSelectedConversationId: (selectedConversationId) =>
        set({ selectedConversationId, messages: selectedConversationId ? get().messages : [] }),

      setMessages: (messages) => set({ messages }),

      appendMessage: (message) =>
        set((state) => {
          const exists = state.messages.some((m) => m.id === message.id);
          if (exists) return state;
          return { messages: [...state.messages, message] };
        }),

      updateMessage: (id, updates) =>
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === id ? { ...m, ...updates } : m
          ),
        })),

      setIsLoadingConversations: (isLoadingConversations) =>
        set({ isLoadingConversations }),

      setIsLoadingMessages: (isLoadingMessages) =>
        set({ isLoadingMessages }),

      setIsSending: (isSending) => set({ isSending }),

      setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

      setUnreadTotal: (unreadTotal) => set({ unreadTotal }),

      incrementUnread: (conversationId) =>
        set((state) => ({
          unreadTotal: state.unreadTotal + 1,
          conversations: state.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, unread_count: (c.unread_count || 0) + 1 }
              : c
          ),
        })),

      clearUnread: (conversationId) =>
        set((state) => {
          const conversation = state.conversations.find((c) => c.id === conversationId);
          const oldUnread = conversation?.unread_count || 0;
          return {
            conversations: state.conversations.map((c) =>
              c.id === conversationId ? { ...c, unread_count: 0 } : c
            ),
            unreadTotal: Math.max(0, state.unreadTotal - oldUnread),
          };
        }),
    }),
    { name: "support-chat-store" }
  )
);
