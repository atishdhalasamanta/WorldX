import type { Song } from "@/lib/playerStore";

export type ConnectionDimension =
  | "artist"
  | "genre"
  | "language"
  | "project"
  | "mood"
  | "era"
  | "serendipity";

export interface DimensionScore {
  score: number;
  maxScore: number;
  percentage: number;
  matchedValues: string[];
  reason: string;
}

export interface SongDnaScore {
  overallScore: number; // 0 - 100
  dimensions: {
    artist: DimensionScore;
    genre: DimensionScore;
    language: DimensionScore;
    project: DimensionScore;
    mood: DimensionScore;
    era: DimensionScore;
  };
  primaryConnection: ConnectionDimension;
  primaryExplanation: string;
  isSerendipitous: boolean;
  serendipityBridge?: string;
  badgeLabel: string;
  badgeColor: string;
}

export interface SongWithDna {
  song: Song;
  dna: SongDnaScore;
}

export interface ArtistCollaborator {
  id: string;
  name: string;
  slug?: string;
  photoUrl?: string;
  role?: string;
  sharedTracksCount: number;
}

export type DnaNodeType = "source_song" | "related_song" | "artist" | "dimension_hub";

export interface SongDnaNode {
  id: string;
  type: DnaNodeType;
  label: string;
  subLabel?: string;
  imageUrl?: string;
  song?: Song;
  score?: number;
  connectionType?: ConnectionDimension;
  color: string;
  glowColor: string;
  radius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed?: boolean;
}

export interface SongDnaEdge {
  id: string;
  source: string; // node id
  target: string; // node id
  weight: number; // 0 - 1
  connectionType: ConnectionDimension;
  color: string;
  dashed?: boolean;
}

export interface SongDnaGraphData {
  centerNode: SongDnaNode;
  nodes: SongDnaNode[];
  edges: SongDnaEdge[];
}

export interface SongDnaAnalysis {
  sourceSong: Song;
  closestMatches: SongWithDna[];
  artistKinship: SongWithDna[];
  genreAndLanguageKinship: SongWithDna[];
  serendipityMatches: SongWithDna[];
  graphData: SongDnaGraphData;
  collaborators: ArtistCollaborator[];
  catalogueStats: {
    totalAnalyzed: number;
    genreMatchCount: number;
    artistMatchCount: number;
    soundtrackMatchCount: number;
  };
}
