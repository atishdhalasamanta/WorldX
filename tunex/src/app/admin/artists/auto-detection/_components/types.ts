"use client";

export type {
  ArtistAutoDetectionOverview,
  ArtistDetectionLogRow,
  AutoDetectionArtistRow,
  AutoDetectionFilterKey,
  AutoDetectionMetrics,
  DetectionJobRow,
  DetectionResultRow,
  DuplicateArtistSnapshot,
  DuplicatePairSummary,
  JobTelemetryDetails,
  WorkflowStatusKey,
} from "@/lib/artists/auto-detection-service";
export type {
  ArtistImageIntegrityReport,
  DetectableFieldName,
} from "@/lib/artists/enrichment-validators";
export type { ArtistDetectionSettings } from "@/lib/artists/detection-settings";
export type { SongDiscoveryCandidate, SongDiscoveryReport } from "@/lib/artists/song-discovery";

export type CommandCenterTab =
  | "artists"
  | "queue"
  | "images"
  | "duplicates"
  | "discovery"
  | "monitor"
  | "settings";

export type SortFieldKey =
  | "name"
  | "confidence"
  | "country"
  | "songs_count"
  | "missing_count"
  | "last_checked"
  | "created_at";

export type SortDirection = "asc" | "desc";
