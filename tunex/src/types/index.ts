export interface Playlist {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  cover_url?: string;
  visibility: 'public' | 'private';
  is_admin_playlist?: boolean;
  followers?: number;
  is_featured?: boolean;
  song_count?: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface PlaylistSong {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at: string;
  song?: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string;
    audio_url?: string;
    duration?: number;
  };
}

export interface CreatePlaylistPayload {
  title: string;
  description?: string;
  cover_url?: string;
  visibility?: 'public' | 'private';
}

export interface UpdatePlaylistPayload {
  title?: string;
  description?: string | null;
  cover_url?: string;
  visibility?: 'public' | 'private';
}

// ============================================================================
// Support System Types
// ============================================================================

export type TicketCategory = 
  | "Music & Playback"
  | "Account & Profile"
  | "Playlist & Library"
  | "Artists & Movie Songs"
  | "Technical Issue"
  | "Payment/Billing"
  | "Downloads"
  | "Premium & Subscription"
  | "Social Support"
  | "Other";

export type TicketPriority = "Low" | "Normal" | "High" | "Urgent";

export type TicketStatus = "Open" | "In Progress" | "Waiting for User" | "Resolved" | "Closed";

export type ContactMethod = "Email" | "Phone" | "Support Ticket" | "Instagram" | "Facebook" | "Threads" | "Snapchat" | "WhatsApp" | "Telegram";

export interface SupportTicket {
  id: string;
  ticket_number: string;
  user_id: string;
  subject: string;
  category: TicketCategory;
  message: string;
  priority: TicketPriority;
  status: TicketStatus;
  contact_method?: ContactMethod;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  created_at: string;
  updated_at: string;
  closed_at?: string | null;
}

export interface CreateSupportTicketPayload {
  subject: string;
  category: TicketCategory;
  message: string;
  priority: TicketPriority;
  contact_method?: ContactMethod;
  customer_name?: string;
  customer_email?: string;
}

export interface UpdateSupportTicketPayload {
  status?: TicketStatus;
  priority?: TicketPriority;
  closed_at?: string | null;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_type: "user" | "admin";
  message: string;
  created_at: string;
}

export interface CreateSupportMessagePayload {
  ticket_id: string;
  message: string;
  sender_type: "user" | "admin";
}

// ============================================================================
// Feature Request Types
// ============================================================================

export type FeatureCategory = 
  | "Music"
  | "Player"
  | "Artists"
  | "Movies"
  | "Playlists"
  | "Library"
  | "Download"
  | "Search"
  | "Account"
  | "UI/UX"
  | "Social"
  | "Other";

export type FeatureImportance = "Nice to have" | "Useful" | "Important" | "Very Important";

export type FeatureRequestStatus = "Submitted" | "Under Review" | "Planned" | "In Development" | "Released" | "Declined";

export interface FeatureRequest {
  id: string;
  request_number: string;
  user_id: string;
  title: string;
  description: string;
  category: FeatureCategory;
  importance: FeatureImportance;
  status: FeatureRequestStatus;
  admin_response?: string | null;
  created_at: string;
  updated_at: string;
  released_at?: string | null;
}

export interface CreateFeatureRequestPayload {
  title: string;
  description: string;
  category: FeatureCategory;
  importance: FeatureImportance;
}

export interface UpdateFeatureRequestPayload {
  status?: FeatureRequestStatus;
  importance?: FeatureImportance;
  admin_response?: string;
  released_at?: string | null;
}

// ============================================================================
// Feedback Types
// ============================================================================

export type FeedbackType = 
  | "General Feedback"
  | "Bug Report"
  | "Music Feedback"
  | "UI/UX Feedback"
  | "Suggestion"
  | "Other";

export interface Feedback {
  id: string;
  user_id: string;
  type: FeedbackType;
  message: string;
  rating?: number | null;
  created_at: string;
}

export interface CreateFeedbackPayload {
  type: FeedbackType;
  message: string;
  rating?: number;
}

// ==============================
// Company Calendar
// ==============================

export type CalendarEventType =
  | "Public Holiday"
  | "Company Holiday"
  | "Festival Holiday"
  | "National Holiday"
  | "Optional Holiday"
  | "Half Day"
  | "Company Event"
  | "Birthday"
  | "Work Anniversary"
  | "Announcement"
  | "Leave"
  | "Regional Festival"
  | "Important Reminder"
  | "Religious Festival";

export type CalendarEventStatus = "active" | "inactive";

export type CompanyWorkStatus = "working" | "holiday" | "weekend_off" | "half_day" | "event";

export interface CompanyCalendarEvent {
  id: string;
  title: string;
  description?: string | null;
  start_date: string;
  end_date?: string | null;
  event_type: CalendarEventType;
  is_full_day: boolean;
  is_recurring: boolean;
  recurrence_rule?: string | null;
  status: CalendarEventStatus;
  blocks_company_work: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  region?: string | null;
  is_optional_holiday?: boolean | null;
  source?: string | null;
  external_id?: string | null;
  last_synced?: string | null;
  verification_status?: string | null;
  data_source_url?: string | null;
}

export interface CompanyWorkStatusResult {
  status: CompanyWorkStatus;
  event?: CompanyCalendarEvent | null;
}

export interface CalendarDateMarker {
  date: Date;
  label: string;
  type: CalendarEventType;
}

export interface MonthSummary {
  workingDays: number;
  holidays: number;
  halfDays: number;
  companyEvents: number;
}
