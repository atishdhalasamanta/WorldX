"use client";

import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  ContactMethod,
  FeatureCategory,
  FeatureImportance,
  FeatureRequestStatus,
  FeedbackType,
} from "@/types";

export type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
  ContactMethod,
  FeatureCategory,
  FeatureImportance,
  FeatureRequestStatus,
  FeedbackType,
};

// ============================================================================
// Support ticket constants
// ============================================================================

const CATEGORIES: TicketCategory[] = [
  "Music & Playback",
  "Account & Profile",
  "Playlist & Library",
  "Artists & Movie Songs",
  "Technical Issue",
  "Payment/Billing",
  "Downloads",
  "Premium & Subscription",
  "Social Support",
  "Other",
];

const PRIORITIES: TicketPriority[] = ["Low", "Normal", "High", "Urgent"];

const STATUS_OPTIONS: TicketStatus[] = [
  "Open",
  "In Progress",
  "Waiting for User",
  "Resolved",
  "Closed",
];

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  Low: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  Normal: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  High: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  Urgent: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  Open: "text-lime-400 bg-lime-400/10 border-lime-400/20",
  "In Progress": "text-blue-400 bg-blue-400/10 border-blue-400/20",
  "Waiting for User": "text-purple-400 bg-purple-400/10 border-purple-400/20",
  Resolved: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  Closed: "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20",
};

const STATUS_ICONS: Record<TicketStatus, string> = {
  Open: "🟡",
  "In Progress": "🔵",
  "Waiting for User": "🟣",
  Resolved: "🟢",
  Closed: "⚫",
};

// ============================================================================
// Feature request constants (centralized — reused by /support and /admin/support)
// ============================================================================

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

const FEATURE_STATUS_OPTIONS: FeatureRequestStatus[] = [
  "Submitted",
  "Under Review",
  "Planned",
  "In Development",
  "Released",
  "Declined",
];

const FEATURE_STATUS_COLORS: Record<FeatureRequestStatus, string> = {
  Submitted: "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20",
  "Under Review": "text-blue-400 bg-blue-400/10 border-blue-400/20",
  Planned: "text-purple-400 bg-purple-400/10 border-purple-400/20",
  "In Development": "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  Released: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  Declined: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
};

const FEATURE_STATUS_ICONS: Record<FeatureRequestStatus, string> = {
  Submitted: "🟡",
  "Under Review": "🔵",
  Planned: "🟣",
  "In Development": "⚙️",
  Released: "🟢",
  Declined: "❌",
};

const FEATURE_IMPORTANCE_COLORS: Record<FeatureImportance, string> = {
  "Nice to have": "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20",
  Useful: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  Important: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  "Very Important": "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
};

// ============================================================================
// Feedback constants
// ============================================================================

const FEEDBACK_TYPES: FeedbackType[] = [
  "General Feedback",
  "Bug Report",
  "Music Feedback",
  "UI/UX Feedback",
  "Suggestion",
  "Other",
];

const FEEDBACK_TYPE_COLORS: Record<FeedbackType, string> = {
  "General Feedback": "text-blue-400 bg-blue-400/10 border-blue-400/20",
  "Bug Report": "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  "Music Feedback": "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  "UI/UX Feedback": "text-purple-400 bg-purple-400/10 border-purple-400/20",
  Suggestion: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  Other: "text-violet-300/70 bg-violet-950/40/10 border-violet-500/15/20",
};

// ============================================================================
// Response / contact method constants
// ============================================================================

const RESPONSE_METHODS: ContactMethod[] = ["Email", "Phone", "Support Ticket", "Instagram", "Facebook", "Threads", "Snapchat", "WhatsApp", "Telegram"];

const RESPONSE_METHOD_ICONS: Record<ContactMethod, string> = {
  Email: "📧",
  Phone: "📞",
  "Support Ticket": "💬",
  Instagram: "📷",
  Facebook: "👤",
  Threads: "💬",
  Snapchat: "👻",
  WhatsApp: "💬",
  Telegram: "✈️",
};

export {
  CATEGORIES,
  PRIORITIES,
  STATUS_OPTIONS,
  PRIORITY_COLORS,
  STATUS_COLORS,
  STATUS_ICONS,
  FEATURE_CATEGORIES,
  FEATURE_IMPORTANCE,
  FEATURE_STATUS_OPTIONS,
  FEATURE_STATUS_COLORS,
  FEATURE_STATUS_ICONS,
  FEATURE_IMPORTANCE_COLORS,
  FEEDBACK_TYPES,
  FEEDBACK_TYPE_COLORS,
  RESPONSE_METHODS,
  RESPONSE_METHOD_ICONS,
};

// ============================================================================
// Date helpers
// ============================================================================

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

