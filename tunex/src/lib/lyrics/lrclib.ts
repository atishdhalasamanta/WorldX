import type { KaraokeLine, LyricWord } from "./types";
import { cleanPlainLyrics, parseLrcDetailed, tokenizeLineWords } from "./parseLrc";

export interface LrclibCandidate {
  id: number;
  name?: string;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  hasWordSync?: boolean;
  plainLyrics?: string;
  syncedLyrics?: string;
  lyricsfile?: string;
}

export interface LrclibLookupResult {
  matched: boolean;
  hasWordSync: boolean;
  hasLineSync: boolean;
  lines: KaraokeLine[];
  syncedLrc?: string;
  confidence: number;
  trackId?: number;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\p{P}\p{S}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function unquoteYamlString(raw: string): string {
  const s = raw.trim();
  if (s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s.startsWith('"') && s.endsWith('"')) {
    return s
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");
  }
  return s;
}

/**
 * Parses LRCLIB's YAML `lyricsfile` format into structured lines + word timings.
 */
export function parseLrclibLyricsfile(yamlText: string): KaraokeLine[] {
  if (!yamlText || typeof yamlText !== "string") return [];

  const rawLines = yamlText.replace(/\r\n/g, "\n").split("\n");
  const lines: KaraokeLine[] = [];

  let inLinesSection = false;
  let inWordsSection = false;
  let currentLine: {
    text: string;
    startMs: number;
    endMs: number;
    words: Array<{ text: string; startMs: number }>;
  } | null = null;
  let currentWord: { text: string; startMs: number } | null = null;

  const flushWord = () => {
    if (currentWord && currentLine) {
      const cleaned = currentWord.text.trim();
      if (cleaned) {
        currentLine.words.push({
          text: cleaned,
          startMs: Math.max(0, Math.round(currentWord.startMs)),
        });
      }
    }
    currentWord = null;
  };

  const flushLine = () => {
    flushWord();
    if (currentLine) {
      const lineIdx = lines.length;
      const startTimeMs = Math.max(0, Math.round(currentLine.startMs));
      const endTimeMs = Math.max(startTimeMs + 100, Math.round(currentLine.endMs));
      const rawWords = currentLine.words;

      const words: LyricWord[] = rawWords.map((w, wIdx) => {
        const nextW = rawWords[wIdx + 1];
        const wStart = Math.max(startTimeMs, w.startMs);
        const wEnd = nextW
          ? Math.max(wStart + 40, nextW.startMs)
          : Math.max(wStart + 80, endTimeMs);
        return {
          lineIndex: lineIdx,
          wordIndex: wIdx,
          text: w.text,
          startTimeMs: wStart,
          endTimeMs: wEnd,
          confidence: 0.96,
        };
      });

      const lineText = currentLine.text.trim() || words.map((w) => w.text).join(" ");
      if (lineText || words.length > 0) {
        lines.push({
          id: `lrc-${lineIdx}-${startTimeMs}`,
          lineIndex: lineIdx,
          text: lineText || "♪",
          startTimeMs,
          endTimeMs,
          isInstrumental: lineText === "♪",
          words,
        });
      }
    }
    currentLine = null;
  };

  for (const raw of rawLines) {
    const line = raw.replace(/\t/g, "  ");
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^lines:\s*$/.test(trimmed)) {
      inLinesSection = true;
      inWordsSection = false;
      continue;
    }
    if (/^[a-zA-Z0-9_]+:/.test(line) && !line.startsWith(" ")) {
      flushLine();
      inLinesSection = false;
      inWordsSection = false;
      continue;
    }

    if (!inLinesSection) continue;

    if (line.startsWith("- text:") || line.startsWith("-  text:")) {
      flushLine();
      inWordsSection = false;
      currentLine = {
        text: unquoteYamlString(line.replace(/^-\s*text:\s*/, "")),
        startMs: 0,
        endMs: 0,
        words: [],
      };
      continue;
    }

    if (!currentLine) continue;

    if (/^\s+words:\s*$/.test(line)) {
      inWordsSection = true;
      continue;
    }

    if (inWordsSection && /^\s+-\s+text:/.test(line)) {
      flushWord();
      currentWord = {
        text: unquoteYamlString(line.replace(/^\s+-\s+text:\s*/, "")),
        startMs: currentLine.startMs,
      };
      continue;
    }

    if (inWordsSection && currentWord && /^\s+start_ms:/.test(line)) {
      const n = Number(line.replace(/^\s+start_ms:\s*/, "").trim());
      if (Number.isFinite(n)) currentWord.startMs = n;
      continue;
    }

    if (!inWordsSection && /^\s+start_ms:/.test(line)) {
      const n = Number(line.replace(/^\s+start_ms:\s*/, "").trim());
      if (Number.isFinite(n)) currentLine.startMs = n;
      continue;
    }

    if (!inWordsSection && /^\s+end_ms:/.test(line)) {
      const n = Number(line.replace(/^\s+end_ms:\s*/, "").trim());
      if (Number.isFinite(n)) currentLine.endMs = n;
      continue;
    }
  }

  flushLine();

  // Merge split hyphenated sub-tokens (e.g. "ख़्वाब-" + "ख़्वाब") only if they share no space
  // Wait: LRCLIB preserves trailing spaces inside quoted strings; keeping individual sub-words or
  // joining cleanly is fine, and aligning onto original song.lyrics will preserve original formatting!
  return lines;
}

/**
 * Computes Jaccard/overlap similarity between two lyrics texts (0..1).
 */
export function computeLyricsSimilarity(a: string, b: string): number {
  const wordsA = new Set(normalizeForMatch(a).split(" ").filter((w) => w.length > 1));
  const wordsB = new Set(normalizeForMatch(b).split(" ").filter((w) => w.length > 1));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;

  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection++;
  }
  return intersection / Math.max(1, Math.min(wordsA.size, wordsB.size));
}

function charSimilarity(a: string, b: string): number {
  const na = normalizeForMatch(a);
  const nb = normalizeForMatch(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;

  const setA = new Set(na.split(""));
  const setB = new Set(nb.split(""));
  let common = 0;
  for (const ch of setA) if (setB.has(ch)) common++;
  return (2 * common) / (setA.size + setB.size);
}

/**
 * Projects LRCLIB word timestamps onto the song's exact original lyrics & punctuation
 * using dynamic programming line + word alignment so original text is 100% preserved.
 */
export function projectWordSyncOntoOriginalLyrics(
  externalLines: KaraokeLine[],
  originalLyrics: string,
  language: string = "original"
): KaraokeLine[] {
  const origCleanLines = cleanPlainLyrics(originalLyrics).filter((l) => l.trim().length > 0);
  if (origCleanLines.length === 0) {
    return externalLines;
  }
  if (externalLines.length === 0) return [];

  // If external text and original text have high line alignment similarity, align line-by-line via DP
  const n = origCleanLines.length;
  const m = externalLines.length;

  // Compute DP alignment between original lines and external lines
  const score: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(-1e9));
  const parent: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  score[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    score[i][0] = -i * 0.35;
    parent[i][0] = 1;
  }
  for (let j = 1; j <= m; j++) {
    score[0][j] = -j * 0.25;
    parent[0][j] = 2;
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sim = charSimilarity(origCleanLines[i - 1], externalLines[j - 1].text);
      const diag = score[i - 1][j - 1] + (sim > 0.35 ? sim * 2 : -0.4);
      const up = score[i - 1][j] - 0.35;
      const left = score[i][j - 1] - 0.25;

      if (diag >= up && diag >= left) {
        score[i][j] = diag;
        parent[i][j] = 0;
      } else if (up >= left) {
        score[i][j] = up;
        parent[i][j] = 1;
      } else {
        score[i][j] = left;
        parent[i][j] = 2;
      }
    }
  }

  const matchedExtForOrig = new Array<number>(n).fill(-1);
  let ci = n;
  let cj = m;
  while (ci > 0 || cj > 0) {
    const p = parent[ci][cj];
    if (p === 0 && ci > 0 && cj > 0) {
      const sim = charSimilarity(origCleanLines[ci - 1], externalLines[cj - 1].text);
      if (sim >= 0.35) {
        matchedExtForOrig[ci - 1] = cj - 1;
      }
      ci--;
      cj--;
    } else if (p === 1 && ci > 0) {
      ci--;
    } else {
      cj--;
    }
  }

  const matchedCount = matchedExtForOrig.filter((x) => x >= 0).length;
  // If original lyrics are in a different script (e.g. Romanized Hindi in DB vs Devanagari in LRCLIB),
  // keep externalLines if match ratio is very low (<25%), otherwise map onto original!
  if (matchedCount / n < 0.25) {
    return externalLines;
  }

  const result: KaraokeLine[] = [];
  for (let i = 0; i < n; i++) {
    const origText = origCleanLines[i];
    const extIdx = matchedExtForOrig[i];

    if (extIdx >= 0) {
      const extLine = externalLines[extIdx];
      const origTokens = tokenizeLineWords(origText, language);
      const extWords = extLine.words;

      if (origTokens.length === 0) continue;

      if (extWords.length === 0) {
        result.push({
          id: `proj-${i}-${extLine.startTimeMs}`,
          lineIndex: result.length,
          text: origText,
          startTimeMs: extLine.startTimeMs,
          endTimeMs: extLine.endTimeMs,
          words: [],
        });
        continue;
      }

      const alignedWords = alignTokenSequences(origTokens, extWords, result.length);
      result.push({
        id: `proj-${i}-${extLine.startTimeMs}`,
        lineIndex: result.length,
        text: origText,
        startTimeMs: alignedWords[0]?.startTimeMs ?? extLine.startTimeMs,
        endTimeMs: alignedWords[alignedWords.length - 1]?.endTimeMs ?? extLine.endTimeMs,
        words: alignedWords,
      });
    } else {
      // Unmatched original line (e.g. repeated chorus or missing line in external source):
      // Interpolate its window cleanly between neighboring matched lines.
      let prevEnd = 0;
      for (let k = i - 1; k >= 0; k--) {
        if (matchedExtForOrig[k] >= 0) {
          prevEnd = externalLines[matchedExtForOrig[k]].endTimeMs;
          break;
        }
      }
      let nextStart = prevEnd + 4000;
      let gapLineCount = 1;
      for (let k = i + 1; k < n; k++) {
        if (matchedExtForOrig[k] >= 0) {
          nextStart = externalLines[matchedExtForOrig[k]].startTimeMs;
          break;
        }
        gapLineCount++;
      }

      const startMs = Math.max(0, prevEnd + 80);
      const endMs = Math.max(startMs + 800, Math.round(startMs + (nextStart - startMs) / gapLineCount));
      const origTokens = tokenizeLineWords(origText, language);
      const words = weightTokensWithinSpan(origTokens, startMs, endMs, result.length, 0.72);
      result.push({
        id: `interp-${i}-${startMs}`,
        lineIndex: result.length,
        text: origText,
        startTimeMs: startMs,
        endTimeMs: endMs,
        words,
      });
    }
  }

  return result;
}

/**
 * Aligns `origTokens` (preserving exact punctuation) onto `extWords` timestamps.
 */
export function alignTokenSequences(
  origTokens: string[],
  extWords: LyricWord[],
  lineIndex: number
): LyricWord[] {
  if (origTokens.length === 0) return [];
  if (extWords.length === 0) return [];

  if (origTokens.length === extWords.length) {
    return origTokens.map((tok, idx) => ({
      lineIndex,
      wordIndex: idx,
      text: tok,
      startTimeMs: extWords[idx].startTimeMs,
      endTimeMs: extWords[idx].endTimeMs,
      confidence: extWords[idx].confidence ?? 0.95,
    }));
  }

  // Monotonic DP mapping origTokens[i] -> extWords[j]
  const n = origTokens.length;
  const m = extWords.length;
  const lineStart = extWords[0].startTimeMs;
  const lineEnd = extWords[m - 1].endTimeMs;

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(-1e9));
  const bt: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  dp[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    dp[i][0] = -i * 0.4;
    bt[i][0] = 1;
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = -j * 0.2;
    bt[0][j] = 2;
  }

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sim = charSimilarity(origTokens[i - 1], extWords[j - 1].text);
      const diag = dp[i - 1][j - 1] + (sim > 0.25 ? sim * 2 : -0.2);
      const up = dp[i - 1][j] - 0.35;
      const left = dp[i][j - 1] - 0.2;
      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        bt[i][j] = 0;
      } else if (up >= left) {
        dp[i][j] = up;
        bt[i][j] = 1;
      } else {
        dp[i][j] = left;
        bt[i][j] = 2;
      }
    }
  }

  const matched = new Array<number>(n).fill(-1);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const op = bt[i][j];
    if (op === 0 && i > 0 && j > 0) {
      matched[i - 1] = j - 1;
      i--;
      j--;
    } else if (op === 1 && i > 0) {
      i--;
    } else {
      j--;
    }
  }

  // Fill any unmatched original tokens smoothly using neighboring matched word boundaries
  const result: LyricWord[] = [];
  for (let k = 0; k < n; k++) {
    const extIdx = matched[k];
    if (extIdx >= 0) {
      const ew = extWords[extIdx];
      result.push({
        lineIndex,
        wordIndex: k,
        text: origTokens[k],
        startTimeMs: ew.startTimeMs,
        endTimeMs: ew.endTimeMs,
        confidence: ew.confidence ?? 0.94,
      });
    } else {
      const prevEnd = k > 0 ? result[k - 1].endTimeMs : lineStart;
      let nextStart = lineEnd;
      let unmatchedSpan = 1;
      for (let r = k + 1; r < n; r++) {
        if (matched[r] >= 0) {
          nextStart = extWords[matched[r]].startTimeMs;
          break;
        }
        unmatchedSpan++;
      }
      const dur = Math.max(80, Math.round((nextStart - prevEnd) / unmatchedSpan));
      result.push({
        lineIndex,
        wordIndex: k,
        text: origTokens[k],
        startTimeMs: prevEnd,
        endTimeMs: Math.max(prevEnd + 60, prevEnd + dur),
        confidence: 0.78,
      });
    }
  }

  // Enforce strictly monotonic non-overlapping times
  for (let k = 0; k < result.length; k++) {
    if (k > 0 && result[k].startTimeMs < result[k - 1].endTimeMs) {
      const mid = Math.round((result[k - 1].startTimeMs + result[k].endTimeMs) / 2);
      result[k - 1].endTimeMs = Math.max(result[k - 1].startTimeMs + 50, mid);
      result[k].startTimeMs = result[k - 1].endTimeMs;
    }
    if (result[k].endTimeMs <= result[k].startTimeMs) {
      result[k].endTimeMs = result[k].startTimeMs + 80;
    }
  }

  return result;
}

function weightTokensWithinSpan(
  tokens: string[],
  startMs: number,
  endMs: number,
  lineIndex: number,
  confidence: number
): LyricWord[] {
  if (tokens.length === 0) return [];
  const totalSpan = Math.max(tokens.length * 80, endMs - startMs);
  const weights = tokens.map((t) => Math.max(1, t.replace(/[\p{P}\p{S}]/gu, "").length));
  const sumW = weights.reduce((a, b) => a + b, 0);

  let cursor = startMs;
  return tokens.map((tok, idx) => {
    const dur =
      idx === tokens.length - 1
        ? Math.max(60, startMs + totalSpan - cursor)
        : Math.max(60, Math.round((weights[idx] / sumW) * totalSpan));
    const w: LyricWord = {
      lineIndex,
      wordIndex: idx,
      text: tok,
      startTimeMs: cursor,
      endTimeMs: cursor + dur,
      confidence,
    };
    cursor += dur;
    return w;
  });
}

/**
 * Searches LRCLIB for verified word-synced or line-synced lyrics matching
 * title, artist, duration, and existing lyrics text.
 */
export async function lookupLrclibSync(params: {
  title: string;
  artist?: string;
  durationSec?: number;
  existingLyrics?: string;
  language?: string;
}): Promise<LrclibLookupResult> {
  const { title, artist, durationSec, existingLyrics, language } = params;
  if (!title?.trim()) {
    return { matched: false, hasWordSync: false, hasLineSync: false, lines: [], confidence: 0 };
  }

  const cleanTitle = title
    .replace(/^[^-]+-\s*/, "")
    .replace(/\(From[^)]*\)/gi, "")
    .trim();

  const queries = Array.from(
    new Set([title.trim(), cleanTitle].filter((q) => q.length >= 2))
  );

  const allCandidates = new Map<number, LrclibCandidate>();

  for (const q of queries) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "TuneX-Karaoke/2.0" },
      });
      if (res.ok) {
        const list = (await res.json()) as LrclibCandidate[];
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item?.id) allCandidates.set(item.id, item);
          }
        }
      }
    } catch {
      // Ignore transient lookup failure
    } finally {
      clearTimeout(timer);
    }
  }

  if (allCandidates.size === 0) {
    return { matched: false, hasWordSync: false, hasLineSync: false, lines: [], confidence: 0 };
  }

  const normTitle = normalizeForMatch(cleanTitle);
  const normArtist = normalizeForMatch(artist || "");

  const scored = [...allCandidates.values()]
    .map((cand) => {
      let score = 0;
      const candTitle = normalizeForMatch(cand.trackName || cand.name || "");
      const candArtist = normalizeForMatch(cand.artistName || "");

      if (candTitle === normTitle) score += 40;
      else if (candTitle.includes(normTitle) || normTitle.includes(candTitle)) score += 25;

      if (normArtist && candArtist) {
        const artistTokens = normArtist.split(" ").filter((t) => t.length > 2);
        const matches = artistTokens.filter((t) => candArtist.includes(t)).length;
        if (matches > 0) score += Math.min(25, matches * 12);
      }

      if (durationSec && durationSec > 0 && cand.duration) {
        const diff = Math.abs(cand.duration - durationSec);
        if (diff <= 3) score += 35;
        else if (diff <= 10) score += 22;
        else if (diff <= 20) score += 8;
        else score -= 35;
      }

      if (existingLyrics && (cand.plainLyrics || cand.syncedLyrics)) {
        const sim = computeLyricsSimilarity(
          existingLyrics,
          cand.plainLyrics || cand.syncedLyrics || ""
        );
        score += sim * 45;
      }

      if (cand.hasWordSync) score += 18;
      else if (cand.syncedLyrics) score += 8;

      return { cand, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score < 35) {
    return { matched: false, hasWordSync: false, hasLineSync: false, lines: [], confidence: 0 };
  }

  // Fetch full record to retrieve `lyricsfile` YAML word timings
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const fullRes = await fetch(`https://lrclib.net/api/get/${best.cand.id}`, {
      signal: controller.signal,
      headers: { "User-Agent": "TuneX-Karaoke/2.0" },
    });
    if (!fullRes.ok) {
      return { matched: false, hasWordSync: false, hasLineSync: false, lines: [], confidence: 0 };
    }
    const full = (await fullRes.json()) as LrclibCandidate;

    if (full.lyricsfile) {
      const parsedWordLines = parseLrclibLyricsfile(full.lyricsfile);
      if (parsedWordLines.length > 0 && parsedWordLines.some((l) => l.words.length > 0)) {
        const projected =
          existingLyrics && existingLyrics.trim()
            ? projectWordSyncOntoOriginalLyrics(parsedWordLines, existingLyrics, language)
            : parsedWordLines;

        return {
          matched: true,
          hasWordSync: true,
          hasLineSync: true,
          lines: projected,
          syncedLrc: full.syncedLyrics,
          confidence: Math.min(0.99, best.score / 120),
          trackId: full.id,
        };
      }
    }

    if (full.syncedLyrics) {
      const parsedLrc = parseLrcDetailed(full.syncedLyrics);
      if (parsedLrc.hasTimestamps && parsedLrc.lines.length > 0) {
        const lines: KaraokeLine[] = parsedLrc.lines.map((l, idx) => ({
          id: `lrclib-line-${idx}`,
          lineIndex: idx,
          text: l.text,
          startTimeMs: Math.round(l.time * 1000),
          endTimeMs: Math.round((l.endTime ?? l.time + 4) * 1000),
          isInstrumental: l.isInstrumental,
          words: [],
        }));

        return {
          matched: true,
          hasWordSync: false,
          hasLineSync: true,
          lines,
          syncedLrc: full.syncedLyrics,
          confidence: Math.min(0.9, best.score / 120),
          trackId: full.id,
        };
      }
    }
  } catch {
    // Ignore fetch error
  } finally {
    clearTimeout(timer);
  }

  return { matched: false, hasWordSync: false, hasLineSync: false, lines: [], confidence: 0 };
}
