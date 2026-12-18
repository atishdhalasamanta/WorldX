import type {
  ActiveKaraokePosition,
  KaraokeLine,
  LyricWord,
  SongLyricsWordRecord,
} from "./types";

export type LyricLine = {
  id?: string;
  time: number;
  endTime?: number;
  text: string;
  isInstrumental?: boolean;
};

export interface LyricsMetadata {
  title?: string;
  artist?: string;
  album?: string;
  author?: string;
  offsetMs: number;
}

export interface ParsedLyricsResult {
  lines: LyricLine[];
  metadata: LyricsMetadata;
  hasTimestamps: boolean;
  plainLines: string[];
}

export interface ParsedKaraokeResult {
  lines: KaraokeLine[];
  metadata: LyricsMetadata;
  hasLineTimestamps: boolean;
  hasWordTimestamps: boolean;
  plainLines: string[];
}

/**
 * Matches LRC line timestamps like:
 * [01:23.45], [01:23.456], [1:23.45], [120:30.00], [01:23:45], [01:23]
 */
const LRC_TIMESTAMP_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Matches Enhanced LRC inline word timestamps like:
 * <01:23.45>, <01:23.456>, <1:23.4>
 */
const ENHANCED_WORD_TAG_REGEX = /<(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?>/g;

/**
 * Matches standard LRC metadata tags like:
 * [ti:Song Title], [ar:Artist Name], [al:Album Name], [by:Creator], [offset:+500]
 */
const METADATA_TAG_REGEX = /^\[(ti|ar|al|by|offset|length):([^\]]*)\]$/i;

/**
 * Parses millisecond / hundredth fraction safely.
 * 2 digits = hundredths of a second (e.g. "45" -> 450ms).
 * 3 digits = milliseconds (e.g. "456" -> 456ms).
 * 1 digit = tenths of a second (e.g. "5" -> 500ms).
 */
function parseFractionToSeconds(fractionStr?: string): number {
  if (!fractionStr) return 0;
  if (fractionStr.length === 1) {
    return parseInt(fractionStr, 10) / 10;
  }
  if (fractionStr.length === 2) {
    return parseInt(fractionStr, 10) / 100;
  }
  return parseInt(fractionStr.slice(0, 3), 10) / 1000;
}

function parseTimestampMatchMs(
  minutesStr: string,
  secondsStr: string,
  fractionStr?: string,
  offsetMs: number = 0
): number | null {
  const minutes = parseInt(minutesStr, 10);
  const seconds = parseInt(secondsStr, 10);
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds < 0 || seconds >= 60) {
    return null;
  }
  const fractionSec = parseFractionToSeconds(fractionStr);
  return Math.max(0, Math.round((minutes * 60 + seconds + fractionSec) * 1000 + offsetMs));
}

/**
 * Tokenizes a lyric line into words while strictly preserving original
 * characters, Indic combining marks/matras, hyphens, and punctuation.
 * Uses Intl.Segmenter for CJK/Thai/Khmer/Burmese scripts without spaces.
 */
export function tokenizeLineWords(lineText: string, language: string = "en"): string[] {
  const trimmed = lineText.trim();
  if (!trimmed) return [];

  const hasUnspacedScript = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\u0e00-\u0e7f\u1000-\u109f\u1780-\u17ff]/.test(
    trimmed
  );

  if (!hasUnspacedScript) {
    return trimmed.split(/\s+/).filter(Boolean);
  }

  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    try {
      const locale = language && language !== "original" ? language : "und";
      const segmenter = new Intl.Segmenter(locale, { granularity: "word" });
      const tokens: string[] = [];
      let pendingPunct = "";

      for (const seg of segmenter.segment(trimmed)) {
        const s = seg.segment;
        if (!s || /^\s+$/.test(s)) continue;
        if (seg.isWordLike) {
          tokens.push(pendingPunct + s);
          pendingPunct = "";
        } else if (tokens.length > 0) {
          tokens[tokens.length - 1] += s;
        } else {
          pendingPunct += s;
        }
      }
      if (pendingPunct) {
        if (tokens.length > 0) tokens[tokens.length - 1] += pendingPunct;
        else tokens.push(pendingPunct);
      }
      if (tokens.length > 0) return tokens;
    } catch {
      // Fallback to whitespace split
    }
  }

  return trimmed.split(/\s+/).filter(Boolean);
}

/**
 * Safely parses an LRC string into normalized `LyricLine` objects.
 * Strips any inline Enhanced LRC <mm:ss.xx> tags from `text` so line display stays clean.
 */
export function parseLrc(
  lrc: string,
  options?: { offsetSeconds?: number }
): LyricLine[] {
  return parseLrcDetailed(lrc, options).lines;
}

/**
 * Detailed LRC parser that also extracts metadata (title, artist, offset)
 * and plain-text fallback lines.
 */
export function parseLrcDetailed(
  lrc: string,
  options?: { offsetSeconds?: number }
): ParsedLyricsResult {
  if (!lrc || typeof lrc !== "string" || !lrc.trim()) {
    return {
      lines: [],
      metadata: { offsetMs: 0 },
      hasTimestamps: false,
      plainLines: [],
    };
  }

  const metadata: LyricsMetadata = { offsetMs: 0 };
  const rawLines = lrc.replace(/\r\n/g, "\n").split("\n");
  const extractedLines: { time: number; text: string }[] = [];
  const plainLines: string[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const metaMatch = trimmed.match(METADATA_TAG_REGEX);
    if (metaMatch) {
      const tag = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      if (tag === "ti") metadata.title = val;
      else if (tag === "ar") metadata.artist = val;
      else if (tag === "al") metadata.album = val;
      else if (tag === "by") metadata.author = val;
      else if (tag === "offset") {
        const parsedOffset = parseInt(val, 10);
        if (Number.isFinite(parsedOffset)) {
          metadata.offsetMs = parsedOffset;
        }
      }
    }
  }

  const fileOffsetSec = (metadata.offsetMs || 0) / 1000;
  const userOffsetSec = options?.offsetSeconds || 0;
  const combinedOffsetSec = fileOffsetSec + userOffsetSec;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (METADATA_TAG_REGEX.test(trimmed)) continue;

    const timestamps: number[] = [];
    let match: RegExpExecArray | null;

    LRC_TIMESTAMP_REGEX.lastIndex = 0;
    while ((match = LRC_TIMESTAMP_REGEX.exec(trimmed)) !== null) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fractionSec = parseFractionToSeconds(match[3]);

      if (Number.isFinite(minutes) && Number.isFinite(seconds) && seconds >= 0 && seconds < 60) {
        const computedTime = Math.max(0, minutes * 60 + seconds + fractionSec + combinedOffsetSec);
        timestamps.push(computedTime);
      }
    }

    const text = trimmed
      .replace(LRC_TIMESTAMP_REGEX, "")
      .replace(ENHANCED_WORD_TAG_REGEX, "")
      .replace(/\s+/g, " ")
      .trim();

    if (text) {
      plainLines.push(text);
    }

    if (timestamps.length > 0) {
      const displayText = text || "♪";
      for (const time of timestamps) {
        extractedLines.push({ time, text: displayText });
      }
    }
  }

  extractedLines.sort((a, b) => a.time - b.time);

  const deduplicated: LyricLine[] = [];
  for (let i = 0; i < extractedLines.length; i++) {
    const curr = extractedLines[i];
    const prev = deduplicated[deduplicated.length - 1];

    if (prev && Math.abs(prev.time - curr.time) < 0.05) {
      if (curr.text && curr.text !== prev.text && curr.text !== "♪") {
        if (prev.text === "♪") {
          prev.text = curr.text;
        } else {
          prev.text = `${prev.text} / ${curr.text}`;
        }
      }
      continue;
    }

    deduplicated.push({
      id: `lyric-${deduplicated.length}-${Math.round(curr.time * 100)}`,
      time: curr.time,
      text: curr.text,
      isInstrumental: curr.text === "♪" || /^\(instrumental\)$/i.test(curr.text),
    });
  }

  for (let i = 0; i < deduplicated.length; i++) {
    const nextLine = deduplicated[i + 1];
    deduplicated[i].endTime = nextLine ? nextLine.time : deduplicated[i].time + 8;
  }

  return {
    lines: deduplicated,
    metadata,
    hasTimestamps: deduplicated.length > 0,
    plainLines: plainLines.length > 0 ? plainLines : deduplicated.map((l) => l.text),
  };
}

/**
 * Parses Enhanced LRC containing inline <mm:ss.xx> word timestamps.
 */
export function parseEnhancedLrc(
  lrc: string,
  options?: { offsetSeconds?: number; language?: string }
): ParsedKaraokeResult {
  if (!lrc || typeof lrc !== "string" || !lrc.trim()) {
    return {
      lines: [],
      metadata: { offsetMs: 0 },
      hasLineTimestamps: false,
      hasWordTimestamps: false,
      plainLines: [],
    };
  }

  const baseParsed = parseLrcDetailed(lrc, options);
  const metadata = baseParsed.metadata;
  const totalOffsetMs = Math.round(
    (metadata.offsetMs || 0) + (options?.offsetSeconds || 0) * 1000
  );
  const rawLines = lrc.replace(/\r\n/g, "\n").split("\n");

  const extracted: Array<{
    startTimeMs: number;
    endTimeMs: number;
    text: string;
    isInstrumental: boolean;
    words: Array<{ text: string; startTimeMs: number; endTimeMs: number }>;
  }> = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed || METADATA_TAG_REGEX.test(trimmed)) continue;

    const lineTimestampsMs: number[] = [];
    let lm: RegExpExecArray | null;
    LRC_TIMESTAMP_REGEX.lastIndex = 0;
    while ((lm = LRC_TIMESTAMP_REGEX.exec(trimmed)) !== null) {
      const ms = parseTimestampMatchMs(lm[1], lm[2], lm[3], totalOffsetMs);
      if (ms !== null) lineTimestampsMs.push(ms);
    }

    const bodyAfterLineTags = trimmed.replace(LRC_TIMESTAMP_REGEX, "").trim();
    ENHANCED_WORD_TAG_REGEX.lastIndex = 0;
    const hasInlineWordTags = ENHANCED_WORD_TAG_REGEX.test(bodyAfterLineTags);

    if (lineTimestampsMs.length === 0 && !hasInlineWordTags) continue;

    if (!hasInlineWordTags) {
      const cleanText = bodyAfterLineTags || "♪";
      const isInst = cleanText === "♪" || /^\(instrumental\)$/i.test(cleanText);
      for (const ts of lineTimestampsMs) {
        extracted.push({
          startTimeMs: ts,
          endTimeMs: ts + 4000,
          text: cleanText,
          isInstrumental: isInst,
          words: [],
        });
      }
      continue;
    }

    const segments: Array<{ timeMs: number | null; text: string }> = [];
    ENHANCED_WORD_TAG_REGEX.lastIndex = 0;
    let lastIdx = 0;
    let wm: RegExpExecArray | null;

    while ((wm = ENHANCED_WORD_TAG_REGEX.exec(bodyAfterLineTags)) !== null) {
      const textBefore = bodyAfterLineTags.slice(lastIdx, wm.index);
      if (segments.length === 0 && textBefore.trim()) {
        segments.push({
          timeMs: lineTimestampsMs[0] ?? null,
          text: textBefore,
        });
      } else if (segments.length > 0) {
        segments[segments.length - 1].text += textBefore;
      }

      const tagMs = parseTimestampMatchMs(wm[1], wm[2], wm[3], totalOffsetMs);
      segments.push({ timeMs: tagMs, text: "" });
      lastIdx = ENHANCED_WORD_TAG_REGEX.lastIndex;
    }

    const trailingText = bodyAfterLineTags.slice(lastIdx);
    if (segments.length > 0) {
      segments[segments.length - 1].text += trailingText;
    }

    let explicitEndMs: number | null = null;
    if (
      segments.length > 1 &&
      !segments[segments.length - 1].text.trim() &&
      segments[segments.length - 1].timeMs !== null
    ) {
      explicitEndMs = segments.pop()!.timeMs;
    }

    const baseLineStartMs =
      lineTimestampsMs[0] ??
      segments.find((s) => s.timeMs !== null)?.timeMs ??
      0;

    const words: Array<{ text: string; startTimeMs: number; endTimeMs: number }> = [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segStart = seg.timeMs ?? baseLineStartMs;
      const nextSeg = segments[i + 1];
      const segEnd =
        nextSeg?.timeMs ??
        explicitEndMs ??
        Math.max(segStart + 350, baseLineStartMs + 4000);

      const subTokens = tokenizeLineWords(seg.text, options?.language);
      if (subTokens.length === 0) continue;

      if (subTokens.length === 1) {
        words.push({
          text: subTokens[0],
          startTimeMs: segStart,
          endTimeMs: Math.max(segStart + 60, segEnd),
        });
      } else {
        const totalChars = subTokens.reduce((sum, t) => sum + Math.max(1, t.length), 0);
        const span = Math.max(subTokens.length * 80, segEnd - segStart);
        let cursor = segStart;
        for (let j = 0; j < subTokens.length; j++) {
          const w = Math.max(1, subTokens[j].length) / totalChars;
          const dur = j === subTokens.length - 1 ? segStart + span - cursor : Math.round(span * w);
          words.push({
            text: subTokens[j],
            startTimeMs: cursor,
            endTimeMs: Math.max(cursor + 60, cursor + dur),
          });
          cursor += dur;
        }
      }
    }

    const cleanLineText = words.map((w) => w.text).join(" ").trim() || "♪";
    const isInst = cleanLineText === "♪" || /^\(instrumental\)$/i.test(cleanLineText);
    const firstWordStart = words[0]?.startTimeMs ?? baseLineStartMs;
    const lastWordEnd =
      explicitEndMs ??
      words[words.length - 1]?.endTimeMs ??
      firstWordStart + 4000;

    const repeatOffsets =
      lineTimestampsMs.length > 1
        ? lineTimestampsMs.map((ts) => ts - lineTimestampsMs[0])
        : [0];

    for (const delta of repeatOffsets) {
      extracted.push({
        startTimeMs: Math.max(0, firstWordStart + delta),
        endTimeMs: Math.max(0, lastWordEnd + delta),
        text: cleanLineText,
        isInstrumental: isInst,
        words: words.map((w) => ({
          text: w.text,
          startTimeMs: Math.max(0, w.startTimeMs + delta),
          endTimeMs: Math.max(0, w.endTimeMs + delta),
        })),
      });
    }
  }

  extracted.sort((a, b) => a.startTimeMs - b.startTimeMs);

  let hasWordTimestamps = false;
  const lines: KaraokeLine[] = extracted.map((item, lineIdx) => {
    const nextItem = extracted[lineIdx + 1];
    const lineEndMs = nextItem
      ? Math.max(item.startTimeMs + 100, Math.min(item.endTimeMs, nextItem.startTimeMs))
      : item.endTimeMs;

    const lineWords: LyricWord[] = item.words.map((w, wordIdx) => {
      hasWordTimestamps = true;
      const nextWord = item.words[wordIdx + 1];
      const clampedEnd = nextWord
        ? Math.max(w.startTimeMs + 50, Math.min(w.endTimeMs, nextWord.startTimeMs))
        : Math.max(w.startTimeMs + 80, Math.min(w.endTimeMs, lineEndMs));
      return {
        lineIndex: lineIdx,
        wordIndex: wordIdx,
        text: w.text,
        startTimeMs: w.startTimeMs,
        endTimeMs: clampedEnd,
        confidence: 1,
      };
    });

    return {
      id: `kline-${lineIdx}-${item.startTimeMs}`,
      lineIndex: lineIdx,
      text: item.text,
      startTimeMs: item.startTimeMs,
      endTimeMs: lineEndMs,
      isInstrumental: item.isInstrumental,
      words: lineWords,
    };
  });

  return {
    lines,
    metadata,
    hasLineTimestamps: lines.length > 0,
    hasWordTimestamps,
    plainLines: baseParsed.plainLines,
  };
}

/**
 * Reconstructs `KaraokeLine[]` from flat `song_lyrics_words` rows.
 */
export function hydrateKaraokeLinesFromWordRecords(
  records: SongLyricsWordRecord[],
  offsetMs: number = 0
): KaraokeLine[] {
  if (!records || records.length === 0) return [];

  const sorted = [...records].sort((a, b) =>
    a.line_index !== b.line_index
      ? a.line_index - b.line_index
      : a.word_index - b.word_index
  );

  const byLine = new Map<number, SongLyricsWordRecord[]>();
  for (const row of sorted) {
    const arr = byLine.get(row.line_index) || [];
    arr.push(row);
    byLine.set(row.line_index, arr);
  }

  const lines: KaraokeLine[] = [];
  const lineEntries = [...byLine.entries()].sort((a, b) => a[0] - b[0]);

  for (let i = 0; i < lineEntries.length; i++) {
    const [origLineIdx, rows] = lineEntries[i];
    const words: LyricWord[] = rows.map((r, wIdx) => {
      const start = Math.max(0, r.start_time_ms + offsetMs);
      const end = Math.max(start + 40, r.end_time_ms + offsetMs);
      return {
        lineIndex: i,
        wordIndex: wIdx,
        text: r.word_text,
        startTimeMs: start,
        endTimeMs: end,
        confidence: r.confidence ?? 1,
      };
    });

    const firstStart = words[0]?.startTimeMs ?? 0;
    const lastEnd = words[words.length - 1]?.endTimeMs ?? firstStart + 1000;
    const explicitLineStart = rows[0]?.line_start_time_ms;
    const explicitLineEnd = rows[0]?.line_end_time_ms;

    const startTimeMs =
      typeof explicitLineStart === "number"
        ? Math.max(0, explicitLineStart + offsetMs)
        : firstStart;
    const endTimeMs =
      typeof explicitLineEnd === "number"
        ? Math.max(lastEnd, explicitLineEnd + offsetMs)
        : lastEnd;

    const text =
      rows[0]?.line_text?.trim() ||
      words.map((w) => w.text).join(" ").trim() ||
      "♪";

    lines.push({
      id: `db-line-${origLineIdx}-${startTimeMs}`,
      lineIndex: i,
      text,
      startTimeMs,
      endTimeMs,
      isInstrumental: text === "♪" || /^\(instrumental\)$/i.test(text),
      words,
    });
  }

  return lines;
}

/**
 * Serializes `KaraokeLine[]` to Enhanced LRC text.
 */
export function serializeKaraokeToEnhancedLrc(lines: KaraokeLine[]): string {
  return lines
    .map((line) => {
      const lineTag = formatLyricTimestamp(line.startTimeMs / 1000);
      if (!line.words || line.words.length === 0) {
        return `${lineTag} ${line.text}`;
      }
      const wordsPart = line.words
        .map((w) => `${formatWordTimestamp(w.startTimeMs / 1000)}${w.text}`)
        .join(" ");
      const endTag = formatWordTimestamp(line.endTimeMs / 1000);
      return `${lineTag}${wordsPart}${endTag}`;
    })
    .join("\n");
}

function formatWordTimestamp(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "<00:00.00>";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const hundredths = Math.floor((totalSeconds % 1) * 100);
  return `<${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}>`;
}

/**
 * Detects if the lyrics payload contains timestamped lines or enhanced word tags.
 */
export function detectLyricsType(
  lyrics: string | null | undefined
): "plain" | "lrc" {
  if (!lyrics || typeof lyrics !== "string" || !lyrics.trim()) return "plain";
  return /[\[<]\d{1,3}:\d{2}(?:[.:]\d{1,3})?[\]>]/.test(lyrics) ? "lrc" : "plain";
}

export function hasEnhancedWordTags(lyrics: string | null | undefined): boolean {
  if (!lyrics || typeof lyrics !== "string") return false;
  return /<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/.test(lyrics);
}

/**
 * Finds the index of the currently active line for a given playback time.
 * Uses binary search for O(log n) efficiency.
 */
export function getActiveLineIndex(
  lines: LyricLine[],
  currentTime: number,
  offsetSeconds: number = 0
): number {
  if (!lines || lines.length === 0) return -1;

  const effectiveTime = Math.max(0, currentTime + offsetSeconds);

  if (effectiveTime < lines[0].time) {
    return -1;
  }

  if (effectiveTime >= lines[lines.length - 1].time) {
    return lines.length - 1;
  }

  let low = 0;
  let high = lines.length - 1;
  let result = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].time <= effectiveTime) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}

/**
 * O(log L + log W) binary search resolving the exact active line, active word,
 * intra-word progress (0..1), and instrumental break state at `currentTimeMs`.
 */
export function getActiveKaraokePosition(
  lines: KaraokeLine[],
  currentTimeMs: number,
  offsetMs: number = 0
): ActiveKaraokePosition {
  if (!lines || lines.length === 0) {
    return { lineIndex: -1, wordIndex: -1, wordProgress: 0, isInstrumentalGap: false };
  }

  const t = Math.max(0, currentTimeMs + offsetMs);

  if (t < lines[0].startTimeMs) {
    return {
      lineIndex: -1,
      wordIndex: -1,
      wordProgress: 0,
      isInstrumentalGap: lines[0].startTimeMs > 2500,
    };
  }

  let low = 0;
  let high = lines.length - 1;
  let lineIdx = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].startTimeMs <= t) {
      lineIdx = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const line = lines[lineIdx];
  const words = line.words;

  if (!words || words.length === 0) {
    const pastEnd = t > line.endTimeMs + 1500;
    return {
      lineIndex: pastEnd ? -1 : lineIdx,
      wordIndex: -1,
      wordProgress: 0,
      isInstrumentalGap: Boolean(line.isInstrumental) || pastEnd,
    };
  }

  const lastWord = words[words.length - 1];
  if (t > lastWord.endTimeMs) {
    const nextLine = lines[lineIdx + 1];
    const gapAfterMs = t - lastWord.endTimeMs;
    const gapToNextMs = nextLine ? nextLine.startTimeMs - lastWord.endTimeMs : 99999;
    const isGap = gapAfterMs > 350 && gapToNextMs > 1800;
    return {
      lineIndex: lineIdx,
      wordIndex: -1,
      wordProgress: 0,
      isInstrumentalGap: isGap || Boolean(line.isInstrumental),
    };
  }

  if (t < words[0].startTimeMs) {
    return {
      lineIndex: lineIdx,
      wordIndex: -1,
      wordProgress: 0,
      isInstrumentalGap: words[0].startTimeMs - line.startTimeMs > 1500,
    };
  }

  let wLow = 0;
  let wHigh = words.length - 1;
  let wIdx = 0;

  while (wLow <= wHigh) {
    const wMid = (wLow + wHigh) >> 1;
    if (words[wMid].startTimeMs <= t) {
      wIdx = wMid;
      wLow = wMid + 1;
    } else {
      wHigh = wMid - 1;
    }
  }

  const activeWord = words[wIdx];

  if (t > activeWord.endTimeMs) {
    const nextWord = words[wIdx + 1];
    const interWordGap = nextWord ? nextWord.startTimeMs - activeWord.endTimeMs : 0;
    if (interWordGap > 280) {
      return {
        lineIndex: lineIdx,
        wordIndex: -1,
        wordProgress: 0,
        isInstrumentalGap: interWordGap > 1800,
      };
    }
    return {
      lineIndex: lineIdx,
      wordIndex: wIdx,
      wordProgress: 1,
      isInstrumentalGap: false,
    };
  }

  const span = Math.max(1, activeWord.endTimeMs - activeWord.startTimeMs);
  const progress = Math.max(0, Math.min(1, (t - activeWord.startTimeMs) / span));

  return {
    lineIndex: lineIdx,
    wordIndex: wIdx,
    wordProgress: progress,
    isInstrumentalGap: Boolean(line.isInstrumental),
  };
}

/**
 * Cleans and formats raw lyrics into readable plain-text lines.
 * Strips timestamps, metadata tags, and collapses excess blank lines.
 */
export function cleanPlainLyrics(lyrics: string | null | undefined): string[] {
  if (!lyrics || typeof lyrics !== "string" || !lyrics.trim()) return [];

  const rawLines = lyrics.replace(/\r\n/g, "\n").split("\n");
  const cleaned: string[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (cleaned.length > 0 && cleaned[cleaned.length - 1] !== "") {
        cleaned.push("");
      }
      continue;
    }

    if (METADATA_TAG_REGEX.test(trimmed)) continue;

    const text = trimmed
      .replace(LRC_TIMESTAMP_REGEX, "")
      .replace(ENHANCED_WORD_TAG_REGEX, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text) {
      cleaned.push(text);
    }
  }

  return cleaned;
}

/**
 * Formats a time in seconds as [mm:ss.xx]
 */
export function formatLyricTimestamp(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "[00:00.00]";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const hundredths = Math.floor((totalSeconds % 1) * 100);

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  const xx = String(hundredths).padStart(2, "0");

  return `[${mm}:${ss}.${xx}]`;
}
