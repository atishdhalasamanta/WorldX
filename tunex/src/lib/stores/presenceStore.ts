import { create } from "zustand";
import { devtools } from "zustand/middleware";

export interface PresenceUser {
  id: string;
  clerk_user_id: string | null;
  supabase_user_id: string | null;
  email: string;
  full_name: string | null;
  username: string | null;
  image_url: string | null;
  role: "user" | "admin";
  approval_status: "none" | "pending" | "approved" | "rejected";
  is_online: boolean;
  last_seen: string | null;
}

export interface PresenceSession {
  id: string;
  user_id: string;
  session_id: string | null;
  role: "user" | "admin";
  full_name: string | null;
  email: string;
  profile_image: string | null;
  ip_address: string | null;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  browser: string | null;
  operating_system: string | null;
  device_type: "desktop" | "mobile" | "tablet" | "unknown";
  is_online: boolean;
  login_at: string;
  last_seen: string | null;
  login_method: string;
}

interface PresenceState {
  users: Record<string, PresenceUser>;
  sessions: Record<string, PresenceSession>;
  onlineCount: number;
  isLoading: boolean;
  error: string | null;
  setUsers: (users: PresenceUser[]) => void;
  updateUser: (user: PresenceUser) => void;
  setSessions: (sessions: PresenceSession[]) => void;
  updateSession: (session: PresenceSession) => void;
  removeSession: (sessionId: string) => void;
  setOnlineCount: (count: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const usePresenceStore = create<PresenceState>()(
  devtools(
    (set) => ({
      users: {},
      sessions: {},
      onlineCount: 0,
      isLoading: false,
      error: null,
      setUsers: (users) =>
        set((state) => {
          const newUsers = { ...state.users };
          users.forEach((u) => {
            newUsers[u.clerk_user_id || u.supabase_user_id || u.id] = u;
          });
          return {
            users: newUsers,
            onlineCount: users.filter((u) => u.is_online).length,
          };
        }),
      updateUser: (user) =>
        set((state) => {
          const key = user.clerk_user_id || user.supabase_user_id || user.id;
          const prevOnline = state.users[key]?.is_online ?? false;
          return {
            users: { ...state.users, [key]: user },
            onlineCount: prevOnline === user.is_online
              ? state.onlineCount
              : prevOnline
                ? state.onlineCount - 1
                : state.onlineCount + 1,
          };
        }),
      setSessions: (sessions) =>
        set((state) => {
          const newSessions = { ...state.sessions };
          sessions.forEach((s) => {
            newSessions[s.session_id || s.id] = s;
          });
          return { sessions: newSessions };
        }),
      updateSession: (session) =>
        set((state) => ({
          sessions: { ...state.sessions, [session.session_id || session.id]: session },
        })),
      removeSession: (sessionId) =>
        set((state) => {
          const newSessions = { ...state.sessions };
          delete newSessions[sessionId];
          return { sessions: newSessions };
        }),
      setOnlineCount: (count) => set({ onlineCount: count }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
    }),
    { name: "presence-store" }
  )
);
