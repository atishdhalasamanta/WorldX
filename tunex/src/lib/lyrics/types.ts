export type LyricsSyncMode = "word" | "line" | "plain";

export type WordAlignmentSource =
  | "enhanced_lrc"
  | "database_cache"
  | "lrclib_wordsync"
  | "whisper_forced_align"
  | "acoustic_forced_align"
  | "translation_aligned"
  | "line_fallback"
  | "plain";

export interface LyricWord {
  lineIndex: number;
  wordIndex: number;
  text: string;
  startTimeMs: number;
  endTimeMs: number;
  confidence?: number;
}

export interface KaraokeLine {
  id: string;
  lineIndex: number;
  text: string;
  startTimeMs: number;
  endTimeMs: number;
  isInstrumental?: boolean;
  words: LyricWord[];
}

export interface SongLyricsWordRecord {
  id?: string;
  song_id: string;
  language: string;
  line_index: number;
  word_index: number;
  word_text: string;
  start_time_ms: number;
  end_time_ms: number;
  line_text?: string | null;
  line_start_time_ms?: number | null;
  line_end_time_ms?: number | null;
  alignment_source: string;
  confidence?: number;
}

export interface WordSyncPayload {
  songId: string;
  language: string;
  syncMode: LyricsSyncMode;
  alignmentSource: WordAlignmentSource;
  lines: KaraokeLine[];
  plainLines: string[];
  cached: boolean;
  generatedAt: string;
}

export interface ActiveKaraokePosition {
  lineIndex: number;
  wordIndex: number;
  wordProgress: number; // 0..1 within active word
  isInstrumentalGap: boolean;
}
