import { createHash } from "node:crypto";
import { getOpenAIClient } from "@/lib/openai";
import {
  normalizeLanguageCode,
  toProviderLanguageCode,
  getLanguageOption,
} from "./languages";
import { resolveLanguageFromCatalog } from "./languageDiscovery";

export interface TranslateOptions {
  songId?: string;
  sourceLanguage?: string;
  targetLanguage: string;
  originalLyrics: string;
  songLanguageHint?: string;
  onProgress?: (progress: { completedChunks: number; totalChunks: number }) => void;
}

export interface TranslationResult {
  translatedLyrics: string;
  detectedSource: string;
  resolvedTarget: string;
  provider: "ai" | "nmt" | "ai+nmt";
  originalLyricsHash: string;
  lineCount: number;
}

const inFlightRequests = new Map<string, Promise<TranslationResult>>();
const memoryCache = new Map<string, { result: TranslationResult; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Computes a deterministic SHA-256 hash of normalized lyrics for cache invalidation.
 */
export function hashLyrics(lyrics: string): string {
  const normalized = lyrics.replace(/\r\n/g, "\n").trim();
  return createHash("sha256").update(normalized, "utf8").digest("hex");
}

interface ParsedLine {
  kind: "empty" | "metadata" | "section" | "instrumental" | "lyric";
  raw: string;
  timestampPrefix: string;
  text: string;
}

const METADATA_TAG_REGEX = /^\[(ti|ar|al|by|offset|length|re|ve):([^\]]*)\]$/i;
const SECTION_HEADER_REGEX =
  /^\[(verse|chorus|bridge|intro|outro|hook|pre-chorus|post-chorus|break|drop|interlude|solo|rap|refrain|part\s*\d+)[^\]]*\]$/i;
const LEADING_TIMESTAMPS_REGEX = /^((?:\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]\s*)+)(.*)$/;

function parseLyricsLines(lyrics: string): ParsedLine[] {
  const rawLines = lyrics.replace(/\r\n/g, "\n").split("\n");

  return rawLines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return { kind: "empty", raw: line, timestampPrefix: "", text: "" };
    }

    if (METADATA_TAG_REGEX.test(trimmed)) {
      return { kind: "metadata", raw: line, timestampPrefix: "", text: trimmed };
    }

    if (SECTION_HEADER_REGEX.test(trimmed)) {
      return { kind: "section", raw: line, timestampPrefix: "", text: trimmed };
    }

    const tsMatch = trimmed.match(LEADING_TIMESTAMPS_REGEX);
    if (tsMatch) {
      const prefix = tsMatch[1].trimEnd();
      const rest = tsMatch[2].trim();
      if (!rest || rest === "♪" || /^\(instrumental\)$/i.test(rest)) {
        return {
          kind: "instrumental",
          raw: line,
          timestampPrefix: prefix,
          text: rest,
        };
      }
      return {
        kind: "lyric",
        raw: line,
        timestampPrefix: prefix,
        text: rest,
      };
    }

    if (trimmed === "♪" || /^\(instrumental\)$/i.test(trimmed)) {
      return { kind: "instrumental", raw: line, timestampPrefix: "", text: trimmed };
    }

    return {
      kind: "lyric",
      raw: line,
      timestampPrefix: "",
      text: trimmed,
    };
  });
}

function reassembleLyrics(parsed: ParsedLine[], translatedTexts: string[]): string {
  let idx = 0;
  const output: string[] = [];

  for (const item of parsed) {
    if (item.kind === "empty") {
      output.push("");
    } else if (item.kind === "metadata" || item.kind === "section") {
      output.push(item.text);
    } else if (item.kind === "instrumental") {
      output.push(
        item.timestampPrefix
          ? item.text
            ? `${item.timestampPrefix} ${item.text}`
            : item.timestampPrefix
          : item.text
      );
    } else {
      const translated = (translatedTexts[idx] ?? item.text).trim();
      idx++;
      output.push(
        item.timestampPrefix ? `${item.timestampPrefix} ${translated}` : translated
      );
    }
  }

  return output.join("\n");
}

/**
 * Expected Unicode script ranges for non-Latin languages so we can verify
 * that a translation actually rendered in the target script instead of echoing English/Latin.
 */
const TARGET_SCRIPT_REGEX: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/,
  mr: /[\u0900-\u097F]/,
  ne: /[\u0900-\u097F]/,
  sa: /[\u0900-\u097F]/,
  mai: /[\u0900-\u097F]/,
  bho: /[\u0900-\u097F]/,
  awa: /[\u0900-\u097F]/,
  gom: /[\u0900-\u097F]/,
  doi: /[\u0900-\u097F]/,
  or: /[\u0B00-\u0B7F]/,
  bn: /[\u0980-\u09FF]/,
  as: /[\u0980-\u09FF]/,
  pa: /[\u0A00-\u0A7F]/,
  ta: /[\u0B80-\u0BFF]/,
  te: /[\u0C00-\u0C7F]/,
  kn: /[\u0C80-\u0CFF]/,
  ml: /[\u0D00-\u0D7F]/,
  gu: /[\u0A80-\u0AFF]/,
  ur: /[\u0600-\u06FF]/,
  ar: /[\u0600-\u06FF]/,
  fa: /[\u0600-\u06FF]/,
  ps: /[\u0600-\u06FF]/,
  sd: /[\u0600-\u06FF]/,
  he: /[\u0590-\u05FF]/,
  yi: /[\u0590-\u05FF]/,
  ja: /[\u3040-\u30FF\u4E00-\u9FFF]/,
  ko: /[\uAC00-\uD7AF\u1100-\u11FF]/,
  "zh-CN": /[\u4E00-\u9FFF]/,
  "zh-TW": /[\u4E00-\u9FFF]/,
  ru: /[\u0400-\u04FF]/,
  uk: /[\u0400-\u04FF]/,
  bg: /[\u0400-\u04FF]/,
  sr: /[\u0400-\u04FF]/,
  kk: /[\u0400-\u04FF]/,
  mn: /[\u0400-\u04FF]/,
  el: /[\u0370-\u03FF]/,
  th: /[\u0E00-\u0E7F]/,
  km: /[\u1780-\u17FF]/,
  my: /[\u1000-\u109F]/,
  si: /[\u0D80-\u0DFF]/,
  am: /[\u1200-\u137F]/,
  ka: /[\u10A0-\u10FF]/,
  hy: /[\u0530-\u058F]/,
  bo: /[\u0F00-\u0FFF]/,
  sat: /[\u1C50-\u1C7F]/,
  "mni-Mtei": /[\uABC0-\uABFF\u0980-\u09FF]/,
};

const NON_LATIN_ANY_REGEX =
  /[\u0370-\u03FF\u0400-\u04FF\u0530-\u058F\u0590-\u05FF\u0600-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u0F00-\u137F\u1780-\u17FF\u1C50-\u1C7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

function countIdenticalLines(sourceLines: string[], translatedLines: string[]): number {
  let identical = 0;
  for (let i = 0; i < sourceLines.length; i++) {
    const a = sourceLines[i]?.trim().toLowerCase() || "";
    const b = translatedLines[i]?.trim().toLowerCase() || "";
    if (a && a === b) identical++;
  }
  return identical;
}

function isEchoedNonEnglishOutput(
  sourceLines: string[],
  translatedLines: string[],
  targetLang: string,
  detectedSource?: string,
  songLanguageHint?: string
): boolean {
  if (sourceLines.length === 0) return false;
  const identicalRatio = countIdenticalLines(sourceLines, translatedLines) / sourceLines.length;
  if (identicalRatio < 0.85) return false;

  if (targetLang === "en") {
    if (detectedSource && detectedSource !== "auto" && detectedSource !== "en") {
      return true;
    }
    if (
      songLanguageHint &&
      !/\benglish\b/i.test(songLanguageHint) &&
      /\b(hindi|punjabi|urdu|bengali|odia|oriya|tamil|telugu|marathi|gujarati|kannada|malayalam|arabic|spanish|french|korean|japanese)\b/i.test(
        songLanguageHint
      )
    ) {
      return true;
    }
  } else if (targetLang !== detectedSource) {
    // Non-English target should not echo Latin/English source verbatim
    if (!TARGET_SCRIPT_REGEX[targetLang]) return false;
    return !hasExpectedTargetScript(translatedLines, targetLang);
  }

  return false;
}

function hasExpectedTargetScript(lines: string[], targetLang: string): boolean {
  const joined = lines.join(" ").trim();
  if (!joined) return true;

  if (targetLang === "en") {
    // English translations should not leave large amounts of non-Latin script untranslated
    const nonLatinMatches = joined.match(new RegExp(NON_LATIN_ANY_REGEX.source, "g"));
    const nonLatinCount = nonLatinMatches ? nonLatinMatches.length : 0;
    const totalChars = joined.replace(/\s+/g, "").length;
    if (totalChars > 0 && nonLatinCount / totalChars > 0.15) {
      return false;
    }
    return true;
  }

  const expectedRegex = TARGET_SCRIPT_REGEX[targetLang];
  if (!expectedRegex) return true;
  return expectedRegex.test(joined);
}

/**
 * Resolves the AI model, automatically upgrading legacy/broken sentence-only models.
 */
function resolveAIModel(): string {
  const configured =
    process.env.TRANSLATION_MODEL?.trim() || process.env.NVIDIA_MODEL?.trim();
  const legacyBroken = new Set([
    "z-ai/glm-5.3",
    "nvidia/riva-translate-4b-instruct-v2",
  ]);
  if (configured && !legacyBroken.has(configured)) {
    return configured;
  }
  return process.env.NVIDIA_API_KEY?.trim()
    ? "nvidia/nemotron-3.5-bolt-e4b"
    : "gpt-4o-mini";
}

function buildLineChunks(lines: string[], maxLines = 20, maxChars = 1800): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentChars = 0;

  for (const line of lines) {
    if (
      current.length >= maxLines ||
      (current.length > 0 && currentChars + line.length > maxChars)
    ) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(line);
    currentChars += line.length;
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Calls Google Neural Machine Translation for a batch of lines.
 */
async function translateBatchWithNMT(
  lines: string[],
  targetLang: string
): Promise<{ lines: string[]; detectedSource: string }> {
  if (lines.length === 0) return { lines: [], detectedSource: "auto" };

  const providerTarget = toProviderLanguageCode(targetLang);
  const DELIMITER = "\n@@@\n";
  const joinedText = lines.join(DELIMITER);

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    providerTarget
  )}&dt=t`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const params = new URLSearchParams();
    params.append("q", joinedText);

    const res = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: params.toString(),
    });
    clearTimeout(timeoutId);

    if (res.status === 429) {
      throw new Error("Translation rate limit reached. Please try again shortly.");
    }
    if (!res.ok) {
      throw new Error(`NMT service returned status ${res.status}`);
    }

    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error("Invalid NMT response format");
    }

    const fullTranslated = data[0]
      .map((item: unknown) => (Array.isArray(item) && typeof item[0] === "string" ? item[0] : ""))
      .join("");
    const detectedSource =
      typeof data[2] === "string" && data[2] ? normalizeLanguageCode(data[2]) : "auto";

    const split = fullTranslated.split(/\s*@@@\s*/);

    // If delimiter alignment holds, return exact mapped lines
    if (split.length === lines.length) {
      return {
        lines: split.map((s, idx) => (s.trim() ? s.trim() : lines[idx])),
        detectedSource,
      };
    }

    // If delimiter split misaligned and batch > 1, bisect to preserve 100% line alignment
    if (lines.length > 1) {
      const mid = Math.ceil(lines.length / 2);
      const left = await translateBatchWithNMT(lines.slice(0, mid), targetLang);
      const right = await translateBatchWithNMT(lines.slice(mid), targetLang);
      return {
        lines: [...left.lines, ...right.lines],
        detectedSource: left.detectedSource !== "auto" ? left.detectedSource : right.detectedSource,
      };
    }

    return {
      lines: [fullTranslated.trim() || lines[0]],
      detectedSource,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Translates a single chunk of lyric lines using AI JSON-indexed mapping.
 */
async function translateChunkWithAI(
  chunk: string[],
  targetLabel: string,
  targetLang: string,
  sourceHint: string
): Promise<{ lines: string[]; detectedSource?: string }> {
  const client = getOpenAIClient();
  if (!client) {
    throw new Error("AI provider not configured");
  }

  const model = resolveAIModel();
  const payload = chunk.map((t, i) => ({ i, t }));

  const systemPrompt = `You are an expert multilingual song lyrics translator.
Translate every lyric line in the JSON array into ${targetLabel}, preserving original meaning, emotion, poetic flow, idioms, and cultural context.

CRITICAL RULES:
1. ${sourceHint}
2. Lyrics may be in native script, Romanized/transliterated script (e.g., Hinglish, Romanized Hindi/Punjabi/Urdu/Bengali/Tamil), or mixed languages. ALWAYS translate non-target-language phrases by meaning into natural ${targetLabel} written in the authentic native script of ${targetLabel}.
3. Never invent extra lines or omit lines. Return a JSON object with this exact shape:
   {"sourceLanguage":"<iso-code>","translations":[{"i":0,"t":"..."},...]}
4. Include every index from 0 to ${chunk.length - 1} in order.
5. Output ONLY valid JSON. Do NOT wrap in markdown code fences.`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await client.chat.completions.create(
      {
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(payload) },
        ],
        temperature: 0.2,
        max_tokens: 4096,
      },
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    const rawContent = response.choices?.[0]?.message?.content?.trim();
    if (!rawContent) {
      throw new Error("AI returned empty response");
    }

    const cleaned = rawContent
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Try extracting JSON object or array substring if model added stray text
      const objMatch = cleaned.match(/\{[\s\S]*\}/);
      const arrMatch = cleaned.match(/\[[\s\S]*\]/);
      if (objMatch) parsed = JSON.parse(objMatch[0]);
      else if (arrMatch) parsed = JSON.parse(arrMatch[0]);
      else throw new Error("AI returned non-JSON translation payload");
    }

    let items: Array<{ i?: number; t?: string }> = [];
    let detectedSource: string | undefined;

    if (Array.isArray(parsed)) {
      items = parsed;
    } else if (parsed && typeof parsed === "object") {
      const obj = parsed as { sourceLanguage?: string; translations?: unknown };
      if (typeof obj.sourceLanguage === "string" && obj.sourceLanguage.trim()) {
        detectedSource = normalizeLanguageCode(obj.sourceLanguage);
      }
      if (Array.isArray(obj.translations)) {
        items = obj.translations;
      }
    }

    if (items.length === 0) {
      throw new Error("AI returned zero translated lines");
    }

    const mapByIdx = new Map<number, string>();
    for (let k = 0; k < items.length; k++) {
      const item = items[k];
      const idx = typeof item?.i === "number" ? item.i : k;
      const text = typeof item?.t === "string" ? item.t.trim() : "";
      if (text) mapByIdx.set(idx, text);
    }

    // Verify all lines in chunk are present
    const resultLines: string[] = [];
    let missingCount = 0;
    for (let idx = 0; idx < chunk.length; idx++) {
      const tr = mapByIdx.get(idx);
      if (!tr) missingCount++;
      resultLines.push(tr || chunk[idx]);
    }

    if (missingCount > Math.floor(chunk.length * 0.25)) {
      throw new Error(`AI dropped ${missingCount}/${chunk.length} lines`);
    }

    if (!hasExpectedTargetScript(resultLines, targetLang)) {
      throw new Error(`AI output did not match expected script for '${targetLang}'`);
    }

    return { lines: resultLines, detectedSource };
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Main translation orchestrator with safe chunking, AI + NMT hybrid fallback,
 * timestamp preservation, script validation, and deduplication.
 */
export async function executeLyricsTranslation(
  options: TranslateOptions
): Promise<TranslationResult> {
  const {
    songId,
    originalLyrics,
    sourceLanguage = "original",
    targetLanguage,
    songLanguageHint,
    onProgress,
  } = options;

  if (!originalLyrics || !originalLyrics.trim()) {
    throw new Error("No lyrics available to translate.");
  }

  if (originalLyrics.length > 50000) {
    throw new Error("Lyrics exceed the maximum allowable size (50KB).");
  }

  const normalizedTarget = normalizeLanguageCode(targetLanguage);
  const normalizedSource = normalizeLanguageCode(sourceLanguage);
  const lyricsHash = hashLyrics(originalLyrics);

  if (normalizedTarget === "original") {
    return {
      translatedLyrics: originalLyrics,
      detectedSource: normalizedSource,
      resolvedTarget: "original",
      provider: "nmt",
      originalLyricsHash: lyricsHash,
      lineCount: originalLyrics.split(/\r?\n/).length,
    };
  }

  if (normalizedTarget === normalizedSource && normalizedSource !== "original" && normalizedSource !== "auto") {
    throw new Error("Source and target languages are the same.");
  }

  // Memory cache lookup keyed by song + target + full lyrics SHA-256 hash
  const cacheKey = `${songId || "adhoc"}:${normalizedTarget}:${lyricsHash}`;
  const cachedEntry = memoryCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    return cachedEntry.result;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  const promise = (async (): Promise<TranslationResult> => {
    const parsed = parseLyricsLines(originalLyrics);
    const textsToTranslate = parsed
      .filter((item) => item.kind === "lyric")
      .map((item) => item.text);

    if (textsToTranslate.length === 0) {
      return {
        translatedLyrics: originalLyrics,
        detectedSource: normalizedSource,
        resolvedTarget: normalizedTarget,
        provider: "nmt",
        originalLyricsHash: lyricsHash,
        lineCount: parsed.length,
      };
    }

    const catalogMatch = await resolveLanguageFromCatalog(normalizedTarget);
    const targetOption = catalogMatch || getLanguageOption(normalizedTarget);
    const targetLabel = targetOption
      ? targetOption.nativeName && targetOption.nativeName !== targetOption.label
        ? `${targetOption.label} (${targetOption.nativeName})`
        : targetOption.label
      : normalizedTarget;

    const sourceHintParts: string[] = [];
    if (normalizedSource !== "original" && normalizedSource !== "auto") {
      const srcOpt = getLanguageOption(normalizedSource);
      sourceHintParts.push(
        `Source language is ${srcOpt ? `${srcOpt.label} (${srcOpt.nativeName})` : normalizedSource}.`
      );
    } else {
      sourceHintParts.push("Auto-detect the source language of the lyrics.");
    }
    if (songLanguageHint?.trim()) {
      sourceHintParts.push(`Song metadata language hint: ${songLanguageHint.trim()}.`);
    }
    const sourceHint = sourceHintParts.join(" ");

    const chunks = buildLineChunks(textsToTranslate, 20, 1800);
    const providerConfig = process.env.TRANSLATION_PROVIDER?.toLowerCase()?.trim() || "auto";
    const hasAIKey = Boolean(
      process.env.OPENAI_API_KEY?.trim() || process.env.NVIDIA_API_KEY?.trim()
    );

    // Some low-resource scripts are much better handled by Google NMT than a 4B model
    const preferNMT =
      providerConfig === "google" ||
      providerConfig === "nmt" ||
      !hasAIKey;

    const translatedChunks: string[][] = new Array(chunks.length);
    let usedAI = false;
    let usedNMT = false;
    let detectedSource = normalizedSource !== "original" ? normalizedSource : "auto";
    let completed = 0;

    // Process up to 2 chunks concurrently for speed while protecting rate limits
    const CONCURRENCY = 2;
    for (let i = 0; i < chunks.length; i += CONCURRENCY) {
      const batchIndices = Array.from(
        { length: Math.min(CONCURRENCY, chunks.length - i) },
        (_, offset) => i + offset
      );

      await Promise.all(
        batchIndices.map(async (chunkIdx) => {
          const chunk = chunks[chunkIdx];

          if (preferNMT) {
            try {
              const nmtRes = await translateBatchWithNMT(chunk, normalizedTarget);
              translatedChunks[chunkIdx] = nmtRes.lines;
              usedNMT = true;
              if (nmtRes.detectedSource && nmtRes.detectedSource !== "auto") {
                detectedSource = nmtRes.detectedSource;
              }
            } catch (nmtErr) {
              if (hasAIKey && providerConfig === "auto") {
                const aiRes = await translateChunkWithAI(
                  chunk,
                  targetLabel,
                  normalizedTarget,
                  sourceHint
                );
                translatedChunks[chunkIdx] = aiRes.lines;
                usedAI = true;
                if (aiRes.detectedSource) detectedSource = aiRes.detectedSource;
              } else {
                throw nmtErr;
              }
            }
          } else {
            try {
              const aiRes = await translateChunkWithAI(
                chunk,
                targetLabel,
                normalizedTarget,
                sourceHint
              );
              translatedChunks[chunkIdx] = aiRes.lines;
              usedAI = true;
              if (aiRes.detectedSource && aiRes.detectedSource !== "auto") {
                detectedSource = aiRes.detectedSource;
              }
            } catch (aiErr) {
              console.warn(
                `[translator] AI chunk ${chunkIdx + 1}/${chunks.length} failed (${
                  aiErr instanceof Error ? aiErr.message : String(aiErr)
                }), falling back to NMT...`
              );
              const nmtRes = await translateBatchWithNMT(chunk, normalizedTarget);
              translatedChunks[chunkIdx] = nmtRes.lines;
              usedNMT = true;
              if (nmtRes.detectedSource && nmtRes.detectedSource !== "auto") {
                detectedSource = nmtRes.detectedSource;
              }
            }
          }

          completed++;
          onProgress?.({ completedChunks: completed, totalChunks: chunks.length });
        })
      );
    }

    const allTranslatedLines = translatedChunks.flat();
    if (!hasExpectedTargetScript(allTranslatedLines, normalizedTarget)) {
      throw new Error(
        `Translation to ${targetLabel} did not produce valid target script output.`
      );
    }

    if (
      isEchoedNonEnglishOutput(
        textsToTranslate,
        allTranslatedLines,
        normalizedTarget,
        detectedSource,
        songLanguageHint
      )
    ) {
      throw new Error(
        `Translation provider echoed the original ${detectedSource !== "auto" ? detectedSource : "source"} lyrics instead of translating to ${targetLabel}.`
      );
    }

    const reassembled = reassembleLyrics(parsed, allTranslatedLines);
    if (!reassembled || !reassembled.trim()) {
      throw new Error("Translation returned an empty result.");
    }

    const provider: TranslationResult["provider"] =
      usedAI && usedNMT ? "ai+nmt" : usedAI ? "ai" : "nmt";

    return {
      translatedLyrics: reassembled,
      detectedSource,
      resolvedTarget: normalizedTarget,
      provider,
      originalLyricsHash: lyricsHash,
      lineCount: parsed.length,
    };
  })();

  inFlightRequests.set(cacheKey, promise);
  try {
    const res = await promise;
    memoryCache.set(cacheKey, { result: res, expiresAt: Date.now() + CACHE_TTL_MS });
    return res;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}
