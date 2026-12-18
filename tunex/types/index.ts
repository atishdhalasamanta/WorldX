// ==============================
// Track
// ==============================

export interface Track {
  id: string;

  title: string;

  artist: string;
  artistId: string;

  album: string;
  albumId: string;

  duration: number; // seconds

  coverUrl: string;
  audioUrl: string;

  hasVideo: boolean;
  videoId?: string;

  hasLyrics?: boolean;
  lyricsId?: string;

  explicit?: boolean;
  language?: string;

  plays?: number;

  addedAt?: string;
}

// ==============================
// Album
// ==============================

export type AlbumType = "album" | "single" | "ep";

export interface Album {
  id: string;

  title: string;

  artist: string;
  artistId: string;

  albumType: AlbumType;

  coverUrl: string;

  tracks: Track[];

  releaseDate?: string;
  year?: number;

  label?: string;

  totalTracks?: number;
}

// ==============================
// Artist
// ==============================

export interface Artist {
  id: string;

  name: string;
  slug?: string;

  display_name?: string;

  photo_url?: string;
  banner_url?: string;
  cover_image_url?: string;

  photo_storage_path?: string;
  banner_storage_path?: string;
  cover_image_storage_path?: string;

  bio?: string;

  country?: string;

  genres: string[];

  social_links?: Record<string, string>;

  is_verified: boolean;
  is_active: boolean;

  is_featured: boolean;
  is_trending: boolean;
  is_recommended: boolean;

  published: boolean;
  visibility: "public" | "private" | "unlisted";

  followers: number;
  plays: number;

  monthlyListeners?: number;
  popularity?: number;

  metadata?: Record<string, unknown>;
  custom_theme?: Record<string, unknown> | null;

  created_at: string;
  updated_at: string;

  albums: Album[];
  popularTracks: Track[];
}

// ==============================
// Playlist
// ==============================

export interface Playlist {
  id: string;

  title: string;
  description?: string;

  coverUrl: string;
  gradient: string;

  owner: string;
  ownerId?: string;

  tracks: Track[];

  followers: number;
  likes?: number;

  duration?: number;

  isPublic: boolean;
  collaborative?: boolean;

  is_admin_playlist?: boolean;
  is_featured?: boolean;

  song_count?: number;

  createdAt?: string;
  updatedAt?: string;
}

// ==============================
// Category
// ==============================

export interface Category {
  id: string;

  name: string;
  description?: string;

  imageUrl: string;
  color: string;

  playlists?: Playlist[];
  albums?: Album[];
  artists?: Artist[];
}

// ==============================
// Video
// ==============================

export type VideoQuality =
  | "360p"
  | "480p"
  | "720p"
  | "1080p"
  | "4K";

export interface Video {
  id: string;

  trackId: string;

  title: string;
  description?: string;

  artist: string;
  artistId: string;

  album?: string;
  albumId?: string;

  thumbnailUrl: string;
  videoUrl: string;

  duration: number;

  quality: VideoQuality[];

  views: number;
  likes: number;

  explicit?: boolean;
  isOfficial: boolean;

  releaseDate?: string;
}

// ==============================
// Lyrics
// ==============================

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface Lyrics {
  id: string;

  trackId: string;

  language: string;

  synced: boolean;

  lines: LyricLine[];

  provider?: string;
  copyright?: string;
}

// ==============================
// Admin User (unified admin table)
// ==============================

export type AdminRole = "admin";
export type ApprovalStatus = "none" | "pending" | "approved" | "rejected";

export interface AdminUser {
  id: string;
  supabase_user_id: string | null;
  clerk_user_id: string | null;
  email: string;
  full_name: string | null;
  username: string | null;
  image_url: string | null;
  role: AdminRole;
  approval_status: ApprovalStatus;
  is_online: boolean;
  last_seen: string | null;
  approved_at: string | null;
  approved_by: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginActivity {
  id: string;
  user_id: string | null;
  role: "user" | "admin";
  full_name: string | null;
  email: string;
  profile_image: string | null;
  ip_address: string | null;
  country: string | null;
  country_code: string | null;
  state: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  isp: string | null;
  browser: string | null;
  browser_version: string | null;
  operating_system: string | null;
  device_type: "desktop" | "mobile" | "tablet" | "unknown";
  screen_resolution: string | null;
  screen_width: number | null;
  screen_height: number | null;
  login_method: string;
  login_at: string;
  logout_at: string | null;
  last_seen: string | null;
  session_duration: number | null;
  is_online: boolean;
  location_source: "browser" | "ip" | "unknown" | null;
  session_id: string | null;
  language: string | null;
  is_vpn: boolean | null;
  is_suspicious: boolean | null;
  suspicious_reason: string | null;
  terminated_by: string | null;
  terminated_at: string | null;
  termination_reason: string | null;
  created_at: string;
  updated_at: string;
}

// ==============================
// User Profile (Clerk users synced via webhook)
// ==============================

export interface Profile {
  id: string;
  clerk_user_id: string;
  email: string;
  full_name?: string | null;
  image_url?: string | null;
  avatar_url?: string | null;
  role: "user";
  status: "active" | "inactive" | "banned";
  is_online: boolean;
  last_seen?: string | null;
  timezone?: string | null;
  created_at: string;
  updated_at: string;
}

// ==============================
// User
// ==============================

export interface User {
  id: string;

  name: string;
  username: string;

  avatarUrl: string;

  playlists: Playlist[];

  likedTracks: Track[];

  followingArtists: Artist[];
}

// ==============================
// Queue
// ==============================

export interface Queue {
  current: Track | null;

  previous: Track[];

  upcoming: Track[];
}

// ==============================
// Search
// ==============================

export interface SearchResult {
  tracks: Track[];

  albums: Album[];

  artists: Artist[];

  playlists: Playlist[];

  videos: Video[];
}

// ==============================
// Player
// ==============================

export type RepeatMode = "off" | "track" | "context";

export type PlayerMode = "audio" | "video";

export interface PlayerState {
  currentTrack: Track | null;

  currentVideo?: Video;

  mode: PlayerMode;

  playing: boolean;

  progress: number;

  duration: number;

  volume: number; // 0-100

  muted?: boolean;

  shuffle: boolean;

  repeat: RepeatMode;
}

// ==============================
// Library
// ==============================

export type LibraryItem =
  | {
      type: "album";
      album: Album;
    }
  | {
      type: "artist";
      artist: Artist;
    }
  | {
      type: "playlist";
      playlist: Playlist;
    }
  | {
      type: "liked";
      data: {
        id: string;
        title: string;
        coverUrl: string;
        count: number;
      };
    };

// ==============================
// Song
// ==============================

export interface Song {
  id: string;
  title: string;
  artist: string;
   artist_id?: string;
   artist_slug?: string;
   album?: string;
   album_id?: string;
   album_slug?: string;
   movie_id?: string | null;
   movie_slug?: string | null;
  cover_url?: string;
  audio_url?: string;
  video_url?: string | null;
  video_thumbnail?: string | null;
  duration?: number;
  video_duration?: number;
  has_video?: boolean;
  has_lyrics?: boolean;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  genre?: string;
  mood?: string;
  language?: string;
  explicit?: boolean;
  plays?: number;
  likes?: number;
  is_featured?: boolean;
  is_trending?: boolean;
  is_new?: boolean;
  is_discover?: boolean;
  is_fusion?: boolean;
  is_verified?: boolean;
  release_date?: string | null;
  status?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  theme_color?: string | null;
  custom_theme?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  cover_storage_path?: string;
  audio_storage_path?: string;
  video_storage_path?: string | null;
  artist_ids?: string[];
  artists?: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
}

// ==============================
// Playlist
// ==============================

export interface Playlist {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  cover_url?: string;
  visibility: 'public' | 'private';
  song_count?: number;
  custom_theme?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface PlaylistSong {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at: string;
  song?: Song;
}

// ==============================
// Movie
// ==============================

export interface Movie {
  id: string;
  name: string;
  slug: string;
  poster_url?: string | null;
  poster_public_id?: string | null;
  banner_url?: string | null;
  backdrop_url?: string | null;
  backdrop_public_id?: string | null;
  trailer_url?: string | null;
  release_year?: number | null;
  language?: string | null;
  genre?: string | null;
  description?: string | null;
  director?: string | null;
  cast?: string | null;
  published: boolean;
  is_active: boolean;
  custom_theme?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSongPayload {
  title: string;
  artist: string;
  artist_id?: string;
  featured_artists?: string;
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  genre: string;
  language: string;
  mood?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  description?: string;
  cover_url?: string;
  audio_url?: string;
  cover_storage_path?: string;
  audio_storage_path?: string;
  video_url?: string;
  video_storage_path?: string;
  video_thumbnail?: string;
  has_video?: boolean;
  video_duration?: number;
  duration?: number;
  explicit?: boolean;
  created_by?: string;
}

export interface UpdateSongPayload {
  title?: string;
  artist?: string;
  artist_id?: string;
  featured_artists?: string;
  album?: string;
  album_id?: string;
  movie_id?: string | null;
  genre?: string;
  language?: string;
  mood?: string;
  lyrics?: string;
  lyrics_type?: "plain" | "lrc";
  description?: string;
  cover_url?: string | null;
  audio_url?: string | null;
  cover_storage_path?: string | null;
  audio_storage_path?: string | null;
  video_url?: string | null;
  video_storage_path?: string | null;
  video_thumbnail?: string | null;
  has_video?: boolean;
  video_duration?: number;
  duration?: number;
  explicit?: boolean;
}

export interface CreatePlaylistPayload {
  title: string;
  description?: string;
  cover_url?: string;
  visibility?: "public" | "private";
}

export interface UpdatePlaylistPayload {
  title?: string;
  description?: string | null;
  cover_url?: string | null;
  visibility?: "public" | "private" | null;
  poster_url?: string | null;
  banner_url?: string | null;
  release_year?: number | null;
  language?: string | null;
  genre?: string | null;
  director?: string | null;
  cast?: string | null;
  trailer_url?: string | null;
  published?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// ==============================
// Movie Song
// ==============================

export interface MovieSong {
  id: string;
  movie_id: string;
  song_id: string;
  position: number;
  created_at: string;
  songs?: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string | null;
    duration?: number | null;
  } | null;
}

// ==============================
// Playlist Song
// ==============================

export interface PlaylistSong {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  added_at: string;
  songs?: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string | null;
    duration?: number | null;
  } | null;
}

// ==============================
// Support
// ==============================

export type TicketCategory =
  | "Music & Playback"
  | "Account & Profile"
  | "Playlist & Library"
  | "Playlists & Library"
  | "Artists & Movie Songs"
  | "Technical Issue"
  | "Payment/Billing"
  | "Downloads"
  | "Premium & Subscription"
  | "Social Support"
  | "Other";

export type TicketPriority = "Low" | "Normal" | "High" | "Urgent";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Waiting for User"
  | "Resolved"
  | "Closed";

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
  closed_at: string | null;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_type: string;
  message: string;
  created_at: string;
}

export interface CreateSupportTicketPayload {
  subject: string;
  category: TicketCategory;
  message: string;
  priority: TicketPriority;
  contact_method?: ContactMethod;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | undefined;
  support_email?: string | undefined;
  support_phone?: string | undefined;
}

export interface CreateSupportMessagePayload {
  ticket_id: string;
  message: string;
  sender_type?: string;
}

export interface UpdateSupportTicketPayload {
  status?: TicketStatus;
  priority?: TicketPriority;
  closed_at?: string | null;
}

// ==============================
// Feature Requests
// ==============================

export type FeatureCategory =
  | "Music"
  | "Player"
  | "Artists"
  | "Movie Songs"
  | "Playlists"
  | "Library"
  | "Download"
  | "Search"
  | "Account"
  | "UI/UX"
  | "Social"
  | "Other";

export type FeatureImportance = "Nice to have" | "Useful" | "Important" | "Very Important";

export type FeatureRequestStatus =
  | "Submitted"
  | "Under Review"
  | "Planned"
  | "In Development"
  | "Released"
  | "Declined";

export interface FeatureRequest {
  id: string;
  request_number: string;
  user_id: string;
  title: string;
  description: string;
  category: FeatureCategory;
  importance: FeatureImportance;
  status: FeatureRequestStatus;
  admin_response?: string;
  created_at: string;
  updated_at: string;
  released_at: string | null;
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

// ==============================
// Feedback
// ==============================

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
  rating?: number;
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

export type HalfDaySession = "morning" | "afternoon";

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval?: number;
  byDay?: string[];
  byMonthDay?: number[];
  byMonth?: number[];
  byYearDay?: number[];
  byWeekNumber?: number[];
  byDayOfWeek?: number[];
  bySetPos?: number;
  count?: number;
  until?: string;
  exceptDates?: string[];
}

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
  start_time?: string | null;
  end_time?: string | null;
  all_day?: boolean | null;
  location?: string | null;
  organizer?: string | null;
  reminder?: string | null;
  color?: string | null;
  related_profile_id?: string | null;
  related_user_id?: string | null;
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
  halfDaySession?: HalfDaySession | null;
  settings?: CompanyCalendarSettings | null;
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
  totalDays: number;
  workingDayPercentage: number;
}

export interface WeeklyStats {
  weekStart: string;
  workingDays: number;
  holidays: number;
  halfDays: number;
  events: number;
}

export interface YearlyStats {
  year: number;
  months: YearMonthStats[];
  totalWorkingDays: number;
  totalHolidays: number;
  totalHalfDays: number;
  totalEvents: number;
}

export interface YearMonthStats {
  month: number;
  year: number;
  workingDays: number;
  holidays: number;
  halfDays: number;
  events: number;
  totalDays: number;
  workingDayPercentage: number;
}

export interface CompanyCalendarSettings {
  id: string;
  key: string;
  timezone: string;
  working_days: number[];
  work_start_time: string;
  work_end_time: string;
  half_day_morning_cutoff: string;
  holiday_behavior: "block_work" | "allow_work";
  half_day_behavior: "block_morning" | "block_afternoon" | "allow_work";
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  announcement_date: string;
  priority: "normal" | "important" | "urgent";
  is_active: boolean;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason?: string | null;
  status: LeaveStatus;
  approved_by?: string | null;
  approved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarConflict {
  date: string;
  conflictingEvents: CompanyCalendarEvent[];
  message: string;
}

export interface CalendarSearchParams {
  query?: string;
  eventTypes?: CalendarEventType[];
  startDate?: string;
  endDate?: string;
  status?: CalendarEventStatus;
  includeInactive?: boolean;
}

