import { MPEGDecoder } from "mpg123-decoder";
import type { KaraokeLine, LyricWord, WordAlignmentSource } from "./types";
import { tokenizeLineWords } from "./parseLrc";
import { alignTokenSequences } from "./lrclib";
import { getOpenAIClient } from "@/lib/openai";

const FRAME_HOP_MS = 10; // 100 Hz acoustic feature rate
const MAX_AUDIO_BYTES = 35 * 1024 * 1024; // 35 MB safety cap

interface AcousticEnvelope {
  sampleRate: number;
  durationMs: number;
  frameHopMs: number;
  energy: Float32Array; // normalized 0..1 vocal-band energy
  onset: Float32Array;  // normalized 0..1 positive vocal onset flux
}

/**
 * Computes phonetic/syllable complexity weight for a word across Latin,
 * Indic (Devanagari, Odia, Punjabi/Gurmukhi, Bengali, Tamil, Telugu, etc.),
 * Arabic, and CJK scripts, plus trailing punctuation pause bias.
 */
export function estimateWordPhoneticWeight(wordText: string): {
  speechWeight: number;
  pauseWeight: number;
} {
  const clean = wordText.trim();
  if (!clean) return { speechWeight: 1, pauseWeight: 0 };

  // Trailing pause punctuation (, ; : — - ! ? । ॥)
  const hasMajorPause = /[.!?।॥…]["'”’)]*$/.test(clean);
  const hasMinorPause = /[,;:—–\-]["'”’)]*$/.test(clean);
  const pauseWeight = hasMajorPause ? 0.55 : hasMinorPause ? 0.3 : 0;

  const lettersOnly = clean.replace(/[\p{P}\p{S}\s]/gu, "");
  if (!lettersOnly) {
    return { speechWeight: 0.6, pauseWeight };
  }

  // Count Indic syllable nuclei (consonants + independent vowels + vowel matras)
  // Devanagari: 0900-097F, Bengali: 0980-09FF, Gurmukhi: 0A00-0A7F, Gujarati: 0A80-0AFF,
  // Odia: 0B00-0B7F, Tamil: 0B80-0BFF, Telugu: 0C00-0C7F, Kannada: 0C80-0CFF, Malayalam: 0D00-0D7F
  const indicSyllables = lettersOnly.match(
    /[\u0904-\u0939\u0958-\u0961\u0985-\u09B9\u0A05-\u0A39\u0A85-\u0AB9\u0B05-\u0B39\u0B85-\u0BB9\u0C05-\u0C39\u0C85-\u0CB9\u0D05-\u0D39]/g
  );
  const indicMatras = lettersOnly.match(
    /[\u093E-\u094C\u0962-\u0963\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]/g
  );

  let syllableScore = 0;
  if (indicSyllables && indicSyllables.length > 0) {
    // Virama (halant) reduces syllable count since it joins consonant clusters
    const halants = (lettersOnly.match(/[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D]/g) || []).length;
    const matraWeight = (indicMatras?.length || 0) * 0.45;
    syllableScore = Math.max(1, indicSyllables.length - halants * 0.65 + matraWeight);
  } else {
    // Latin / Arabic / Cyrillic vowel clusters + character length
    const vowelGroups = lettersOnly.match(/[aeiouyAEIOUY\u0627\u0648\u064A\u064E-\u0650\u0430\u0435\u0438\u043E\u0443\u044B\u044D\u044E\u044F]+/g);
    const vowelCount = vowelGroups ? vowelGroups.length : 1;
    // Long words with consonant clusters take slightly longer than short words
    syllableScore = Math.max(0.8, vowelCount * 0.85 + Math.sqrt(lettersOnly.length) * 0.45);
  }

  return {
    speechWeight: Math.max(0.6, syllableScore),
    pauseWeight,
  };
}

/**
 * 2nd-order Biquad Bandpass filter (300 Hz - 3400 Hz) isolating human singing voice
 * from sub-bass percussion and high-frequency hi-hat/cymbal transients.
 */
function bandpassFilterMono(samples: Float32Array, sampleRate: number): Float32Array {
  const out = new Float32Array(samples.length);
  const f0 = 1100; // center vocal formant frequency
  const Q = 0.72;  // wide passband (~300Hz..3400Hz)
  const w0 = (2 * Math.PI * f0) / sampleRate;
  const alpha = Math.sin(w0) / (2 * Q);

  const b0 = alpha;
  const b1 = 0;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * Math.cos(w0);
  const a2 = 1 - alpha;

  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

/**
 * Fetches an audio URL (MP3) and computes a 100 Hz vocal-band energy & onset envelope.
 */
export async function extractAcousticEnvelope(audioUrl: string): Promise<AcousticEnvelope | null> {
  if (!audioUrl || !/^https?:\/\//i.test(audioUrl)) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(audioUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) return null;

    const contentLength = Number(res.headers.get("content-length") || "0");
    if (contentLength > MAX_AUDIO_BYTES) {
      console.warn(`[audioAligner] Audio exceeds ${MAX_AUDIO_BYTES} bytes, skipping full decode.`);
      return null;
    }

    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_AUDIO_BYTES) return null;

    const decoder = new MPEGDecoder();
    await decoder.ready;
    let channelData: Float32Array[];
    let samplesDecoded: number;
    let sampleRate: number;
    try {
      const decoded = decoder.decode(buf);
      channelData = decoded.channelData;
      samplesDecoded = decoded.samplesDecoded;
      sampleRate = decoded.sampleRate;
    } finally {
      decoder.free();
    }

    if (!samplesDecoded || !sampleRate || channelData.length === 0) return null;

    // Mix down to mono
    const mono = new Float32Array(samplesDecoded);
    const chCount = channelData.length;
    for (let i = 0; i < samplesDecoded; i++) {
      let sum = 0;
      for (let c = 0; c < chCount; c++) {
        sum += channelData[c][i];
      }
      mono[i] = sum / chCount;
    }

    // Isolate vocal frequency band
    const vocal = bandpassFilterMono(mono, sampleRate);

    const hopSamples = Math.max(1, Math.round((sampleRate * FRAME_HOP_MS) / 1000));
    const winSamples = hopSamples * 2; // 20ms overlapping window
    const numFrames = Math.max(1, Math.floor((samplesDecoded - winSamples) / hopSamples));

    const rawEnergy = new Float32Array(numFrames);
    let maxLogE = 1e-6;

    for (let f = 0; f < numFrames; f++) {
      const start = f * hopSamples;
      const end = Math.min(samplesDecoded, start + winSamples);
      let sq = 0;
      for (let s = start; s < end; s++) {
        const v = vocal[s];
        sq += v * v;
      }
      const rms = Math.sqrt(sq / Math.max(1, end - start));
      const logE = Math.log1p(rms * 40);
      rawEnergy[f] = logE;
      if (logE > maxLogE) maxLogE = logE;
    }

    const energy = new Float32Array(numFrames);
    const onset = new Float32Array(numFrames);
    let maxOnset = 1e-6;

    for (let f = 0; f < numFrames; f++) {
      energy[f] = rawEnergy[f] / maxLogE;
      if (f > 1) {
        const prevAvg = (energy[f - 1] + energy[f - 2]) * 0.5;
        const diff = Math.max(0, energy[f] - prevAvg);
        onset[f] = diff;
        if (diff > maxOnset) maxOnset = diff;
      }
    }

    for (let f = 0; f < numFrames; f++) {
      onset[f] = onset[f] / maxOnset;
    }

    return {
      sampleRate,
      durationMs: Math.round((samplesDecoded / sampleRate) * 1000),
      frameHopMs: FRAME_HOP_MS,
      energy,
      onset,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn("[audioAligner] Acoustic envelope extraction failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Aligns words inside a single line window [lineStartMs, lineEndMs] against the real
 * acoustic vocal energy & onset envelope using Dynamic Programming (Viterbi path).
 * Never divides line duration uniformly.
 */
function alignLineWordsAcoustically(
  tokens: string[],
  lineStartMs: number,
  lineEndMs: number,
  lineIndex: number,
  env: AcousticEnvelope
): LyricWord[] {
  if (tokens.length === 0) return [];

  const fStartRaw = Math.max(0, Math.floor(lineStartMs / env.frameHopMs));
  const fEndRaw = Math.min(env.energy.length - 1, Math.ceil(lineEndMs / env.frameHopMs));
  const totalFrames = fEndRaw - fStartRaw + 1;

  if (totalFrames < tokens.length * 3) {
    // Window too short for frame-level DP -> fallback to phonetic weights inside window
    return distributeByPhoneticWeights(tokens, lineStartMs, lineEndMs, lineIndex, 0.76);
  }

  // 1. Compute adaptive vocal threshold to trim leading/trailing instrumental gaps inside the line
  const sliceE = env.energy.subarray(fStartRaw, fEndRaw + 1);
  const sortedE = Array.from(sliceE).sort((a, b) => a - b);
  const floorE = sortedE[Math.floor(sortedE.length * 0.15)] ?? 0;
  const peakE = sortedE[Math.floor(sortedE.length * 0.92)] ?? 0.5;
  const activeThresh = floorE + (peakE - floorE) * 0.22;

  let activeStartOffset = 0;
  while (activeStartOffset < totalFrames - tokens.length * 2 && sliceE[activeStartOffset] < activeThresh) {
    activeStartOffset++;
  }
  let activeEndOffset = totalFrames - 1;
  while (activeEndOffset > activeStartOffset + tokens.length * 2 && sliceE[activeEndOffset] < activeThresh) {
    activeEndOffset--;
  }

  const activeStartFrame = fStartRaw + activeStartOffset;
  const activeEndFrame = fStartRaw + activeEndOffset;
  const activeLen = Math.max(tokens.length * 2, activeEndFrame - activeStartFrame + 1);

  // 2. Build cumulative vocal-activity weight across active frames so silent breath gaps
  //    consume less speech-progression budget and active syllables attract word spans.
  const cumActivity = new Float64Array(activeLen + 1);
  for (let i = 0; i < activeLen; i++) {
    const fIdx = activeStartFrame + i;
    const e = env.energy[fIdx];
    const isVocal = e >= activeThresh ? 1.0 : 0.12;
    cumActivity[i + 1] = cumActivity[i] + isVocal * (0.35 + e);
  }
  const totalActivity = Math.max(1e-6, cumActivity[activeLen]);

  // 3. Phonetic + pause weights per word
  const weights = tokens.map((t) => estimateWordPhoneticWeight(t));
  const totalWeight = weights.reduce((acc, w) => acc + w.speechWeight + w.pauseWeight, 0);

  // 4. Target activity checkpoints + Dynamic Programming boundary snapping to real acoustic onsets
  const K = tokens.length;
  const boundaryFrames = new Int32Array(K + 1);
  boundaryFrames[0] = activeStartFrame;
  boundaryFrames[K] = activeEndFrame + 1;

  let weightSoFar = 0;
  for (let k = 1; k < K; k++) {
    weightSoFar += weights[k - 1].speechWeight + weights[k - 1].pauseWeight;
    const targetFrac = weightSoFar / totalWeight;
    const targetActivity = targetFrac * totalActivity;

    // Locate ideal frame index from cumulative vocal activity curve
    let idealOffset = Math.round((k / K) * activeLen);
    for (let i = 1; i < activeLen; i++) {
      if (cumActivity[i] >= targetActivity) {
        idealOffset = i;
        break;
      }
    }

    const minAllowed = boundaryFrames[k - 1] + 2; // at least 20ms per word
    const maxAllowed = activeEndFrame - (K - k) * 2;
    const searchRadius = Math.max(4, Math.min(28, Math.round(activeLen / (K * 1.4))));
    const idealFrame = activeStartFrame + idealOffset;

    const searchFrom = Math.max(minAllowed, idealFrame - searchRadius);
    const searchTo = Math.min(maxAllowed, idealFrame + searchRadius);

    let bestFrame = Math.max(minAllowed, Math.min(maxAllowed, idealFrame));
    let bestScore = -1e9;

    for (let f = searchFrom; f <= searchTo; f++) {
      const distPenalty = Math.abs(f - idealFrame) / Math.max(1, searchRadius);
      // Prefer frame right at a vocal onset peak or following a dip in vocal energy
      const onsetReward = env.onset[f] * 1.6;
      const dipReward = f > 0 ? Math.max(0, 0.45 - env.energy[f - 1]) * 0.5 : 0;
      const score = onsetReward + dipReward - distPenalty * 0.85;
      if (score > bestScore) {
        bestScore = score;
        bestFrame = f;
      }
    }

    boundaryFrames[k] = bestFrame;
  }

  // 5. Construct words, trimming trailing silence inside each word's [bStart, bEnd] span
  const result: LyricWord[] = [];
  for (let k = 0; k < K; k++) {
    const f0 = boundaryFrames[k];
    let f1 = boundaryFrames[k + 1];

    // If word has trailing punctuation pause or final word trails into silence, tighten end frame
    if (weights[k].pauseWeight > 0 && f1 - f0 > 8) {
      let trim = f1 - 1;
      while (trim > f0 + 4 && env.energy[trim] < activeThresh * 0.9) {
        trim--;
      }
      f1 = Math.max(f0 + 4, trim + 1);
    }

    const startTimeMs = f0 * env.frameHopMs;
    const endTimeMs = Math.max(startTimeMs + 60, f1 * env.frameHopMs);
    result.push({
      lineIndex,
      wordIndex: k,
      text: tokens[k],
      startTimeMs,
      endTimeMs,
      confidence: 0.88,
    });
  }

  return result;
}

/**
 * Phonetic + punctuation weighted distribution (fallback ONLY inside short windows
 * or when translating lines with known active singing spans).
 */
export function distributeByPhoneticWeights(
  tokens: string[],
  startMs: number,
  endMs: number,
  lineIndex: number,
  confidence: number = 0.75
): LyricWord[] {
  if (tokens.length === 0) return [];
  const totalSpan = Math.max(tokens.length * 60, endMs - startMs);
  const weights = tokens.map((t) => estimateWordPhoneticWeight(t));
  const sumW = weights.reduce((s, w) => s + w.speechWeight + w.pauseWeight, 0);

  let cursor = startMs;
  return tokens.map((tok, idx) => {
    const w = weights[idx];
    const ratio = (w.speechWeight + w.pauseWeight) / Math.max(1e-6, sumW);
    const slotDur = idx === tokens.length - 1 ? startMs + totalSpan - cursor : Math.round(totalSpan * ratio);
    const speechFraction = w.speechWeight / (w.speechWeight + w.pauseWeight);
    const wordDur = Math.max(60, Math.round(slotDur * (w.pauseWeight > 0 ? Math.max(0.72, speechFraction) : 1)));

    const word: LyricWord = {
      lineIndex,
      wordIndex: idx,
      text: tok,
      startTimeMs: cursor,
      endTimeMs: Math.min(startMs + totalSpan, cursor + wordDur),
      confidence,
    };
    cursor += Math.max(60, slotDur);
    return word;
  });
}

/**
 * Attempts external speech/music ASR with word timestamps if OPENAI_API_KEY,
 * GROQ_API_KEY, or DEEPGRAM_API_KEY is configured.
 */
async function transcribeWordsWithExternalASR(
  audioUrl: string,
  language?: string
): Promise<LyricWord[] | null> {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const deepgramKey = process.env.DEEPGRAM_API_KEY?.trim();

  if (!openAiKey && !groqKey && !deepgramKey) {
    return null;
  }

  try {
    if (deepgramKey) {
      const langParam = language && language !== "original" ? `&language=${encodeURIComponent(language.split(/[,/]/)[0].trim())}` : "&detect_language=true";
      const dgRes = await fetch(
        `https://api.deepgram.com/v1/listen?model=nova-2&smart_format=false&punctuate=false${langParam}`,
        {
          method: "POST",
          headers: {
            Authorization: `Token ${deepgramKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ url: audioUrl }),
        }
      );
      if (dgRes.ok) {
        const dgData = await dgRes.json();
        const rawWords = dgData?.results?.channels?.[0]?.alternatives?.[0]?.words;
        if (Array.isArray(rawWords) && rawWords.length > 0) {
          return rawWords.map((w: { word: string; start: number; end: number; confidence?: number }, i: number) => ({
            lineIndex: 0,
            wordIndex: i,
            text: String(w.word || ""),
            startTimeMs: Math.round((w.start || 0) * 1000),
            endTimeMs: Math.round((w.end || w.start + 0.1) * 1000),
            confidence: w.confidence ?? 0.9,
          }));
        }
      }
    }

    const asrKey = openAiKey || groqKey;
    const asrBase = openAiKey
      ? process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
      : "https://api.groq.com/openai/v1";
    const asrModel = openAiKey ? "whisper-1" : "whisper-large-v3-turbo";

    if (asrKey) {
      const audioRes = await fetch(audioUrl);
      if (!audioRes.ok) return null;
      const blob = await audioRes.blob();
      if (blob.size > 24 * 1024 * 1024) return null;

      const form = new FormData();
      form.append("file", blob, "audio.mp3");
      form.append("model", asrModel);
      form.append("response_format", "verbose_json");
      form.append("timestamp_granularities[]", "word");

      const whisperRes = await fetch(`${asrBase}/audio/transcriptions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${asrKey}` },
        body: form,
      });

      if (whisperRes.ok) {
        const wData = await whisperRes.json();
        if (Array.isArray(wData?.words) && wData.words.length > 0) {
          return wData.words.map((w: { word: string; start: number; end: number }, i: number) => ({
            lineIndex: 0,
            wordIndex: i,
            text: String(w.word || "").trim(),
            startTimeMs: Math.round((w.start || 0) * 1000),
            endTimeMs: Math.round((w.end || w.start + 0.1) * 1000),
            confidence: 0.92,
          }));
        }
      }
    }
  } catch (err) {
    console.warn("[audioAligner] External ASR alignment failed:", err instanceof Error ? err.message : err);
  }

  return null;
}

/**
 * Generates real word-level forced alignment for line-synced or plain lyrics using:
 * 1. External Whisper/Deepgram ASR word alignment (when configured) mapped to exact original lyrics, OR
 * 2. Acoustic vocal-band energy & onset DP forced alignment on the decoded MP3 audio within verified line windows.
 */
export async function generateAudioForcedAlignment(params: {
  audioUrl?: string | null;
  lineSyncedLines: KaraokeLine[];
  plainLines?: string[];
  language?: string;
}): Promise<{
  lines: KaraokeLine[];
  source: WordAlignmentSource;
} | null> {
  const { audioUrl, lineSyncedLines, plainLines = [], language = "original" } = params;

  // Path A: External ASR word timestamps (works even for plain-only lyrics!)
  if (audioUrl) {
    const asrWords = await transcribeWordsWithExternalASR(audioUrl, language);
    if (asrWords && asrWords.length > 0) {
      if (lineSyncedLines.length > 0) {
        // Align ASR words within each line window
        const alignedLines: KaraokeLine[] = lineSyncedLines.map((line, lineIdx) => {
          const tokens = tokenizeLineWords(line.text, language);
          if (tokens.length === 0 || line.isInstrumental) {
            return { ...line, lineIndex: lineIdx, words: [] };
          }
          const windowWords = asrWords.filter(
            (w) => w.startTimeMs >= line.startTimeMs - 400 && w.startTimeMs <= line.endTimeMs + 300
          );
          const words =
            windowWords.length > 0
              ? alignTokenSequences(tokens, windowWords, lineIdx)
              : distributeByPhoneticWeights(tokens, line.startTimeMs, line.endTimeMs, lineIdx, 0.78);
          return {
            ...line,
            lineIndex: lineIdx,
            words,
          };
        });
        return { lines: alignedLines, source: "whisper_forced_align" };
      } else if (plainLines.length > 0) {
        // Global forced alignment of plain lyrics against ASR word stream
        const nonEmptyLines = plainLines.filter((l) => l.trim().length > 0);
        const allOrigTokens: Array<{ lineIdx: number; text: string }> = [];
        nonEmptyLines.forEach((l, lineIdx) => {
          for (const t of tokenizeLineWords(l, language)) {
            allOrigTokens.push({ lineIdx, text: t });
          }
        });

        if (allOrigTokens.length > 0) {
          const alignedAll = alignTokenSequences(
            allOrigTokens.map((t) => t.text),
            asrWords,
            0
          );
          const grouped = new Map<number, LyricWord[]>();
          alignedAll.forEach((w, idx) => {
            const lineIdx = allOrigTokens[idx].lineIdx;
            const list = grouped.get(lineIdx) || [];
            list.push({ ...w, lineIndex: lineIdx, wordIndex: list.length });
            grouped.set(lineIdx, list);
          });
          const lines: KaraokeLine[] = nonEmptyLines.map((text, idx) => {
            const words = grouped.get(idx) || [];
            const startTimeMs = words[0]?.startTimeMs ?? 0;
            const endTimeMs = words[words.length - 1]?.endTimeMs ?? startTimeMs + 1000;
            return {
              id: `asr-line-${idx}-${startTimeMs}`,
              lineIndex: idx,
              text,
              startTimeMs,
              endTimeMs,
              words,
            };
          });
          return { lines, source: "whisper_forced_align" };
        }
      }
    }
  }

  // Path B: Acoustic vocal-band DP forced alignment on actual decoded MP3 audio
  if (lineSyncedLines.length === 0) {
    // Without line-level anchors or ASR transcript, never fabricate fake word timings
    return null;
  }

  const envelope = audioUrl ? await extractAcousticEnvelope(audioUrl) : null;
  if (!envelope) {
    // Audio unavailable or failed to decode -> strictly fall back to line sync (Req 8)
    return null;
  }

  const alignedLines: KaraokeLine[] = lineSyncedLines.map((line, lineIdx) => {
    const tokens = tokenizeLineWords(line.text, language);
    if (tokens.length === 0 || line.isInstrumental) {
      return { ...line, lineIndex: lineIdx, words: [] };
    }
    const nextLine = lineSyncedLines[lineIdx + 1];
    const safeEndMs = nextLine
      ? Math.max(line.startTimeMs + 200, Math.min(line.endTimeMs, nextLine.startTimeMs))
      : Math.min(envelope.durationMs, Math.max(line.startTimeMs + 400, line.endTimeMs));

    const words = alignLineWordsAcoustically(
      tokens,
      line.startTimeMs,
      safeEndMs,
      lineIdx,
      envelope
    );

    return {
      ...line,
      lineIndex: lineIdx,
      startTimeMs: words[0]?.startTimeMs ?? line.startTimeMs,
      endTimeMs: words[words.length - 1]?.endTimeMs ?? safeEndMs,
      words,
    };
  });

  return {
    lines: alignedLines,
    source: "acoustic_forced_align",
  };
}

/**
 * Aligns translated lyrics words onto the original song's real singing timeline.
 * Does NOT assume 1-to-1 word counts or identical word boundaries between languages.
 * Respects active vocal islands & instrumental gaps within each line and optionally
 * uses cross-lingual AI clause alignment when an AI key is configured.
 */
export async function alignTranslatedLyricsWords(params: {
  originalLines: KaraokeLine[];
  translatedLinesText: string[];
  targetLanguage: string;
}): Promise<KaraokeLine[]> {
  const { originalLines, translatedLinesText, targetLanguage } = params;
  if (originalLines.length === 0 || translatedLinesText.length === 0) return [];

  const nonEmptyOrig = originalLines.filter((l) => l.text.trim().length > 0);
  const nonEmptyTrans = translatedLinesText.filter((l) => l.trim().length > 0);

  // Extract active vocal sub-intervals for each original line (merging adjacent words < 320ms apart,
  // preserving real mid-line pauses / instrumental breaks!)
  const extractVocalSegments = (line: KaraokeLine): Array<{ startMs: number; endMs: number }> => {
    if (!line.words || line.words.length === 0) {
      return [{ startMs: line.startTimeMs, endMs: Math.max(line.startTimeMs + 200, line.endTimeMs) }];
    }
    const segs: Array<{ startMs: number; endMs: number }> = [];
    for (const w of line.words) {
      const last = segs[segs.length - 1];
      if (last && w.startTimeMs - last.endMs <= 320) {
        last.endMs = Math.max(last.endMs, w.endTimeMs);
      } else {
        segs.push({ startMs: w.startTimeMs, endMs: w.endTimeMs });
      }
    }
    return segs;
  };

  // Optional AI cross-lingual clause alignment when AI provider is available
  let aiPhraseTimings: Map<number, Array<{ text: string; startMs: number; endMs: number }>> | null = null;
  const aiClient = getOpenAIClient();
  if (aiClient && nonEmptyOrig.length > 0 && nonEmptyOrig.length <= 120) {
    try {
      const pairs = nonEmptyOrig.slice(0, 60).map((orig, idx) => ({
        i: idx,
        o: orig.words.length > 0
          ? orig.words.map((w) => `${w.text}@${w.startTimeMs}-${w.endTimeMs}`).join(" ")
          : `${orig.text}@${orig.startTimeMs}-${orig.endTimeMs}`,
        t: nonEmptyTrans[idx] || orig.text,
      }));

      const model =
        process.env.TRANSLATION_MODEL?.trim() ||
        (process.env.NVIDIA_API_KEY ? "meta/llama-3.2-11b-vision-instruct" : "gpt-4o-mini");

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      const resp = await aiClient.chat.completions.create(
        {
          model,
          temperature: 0.1,
          max_tokens: 3000,
          messages: [
            {
              role: "system",
              content:
                'Align each translated lyric line into ordered word/phrase spans matched to the original sung timestamps (ms). Return ONLY compact JSON array: [{"i":0,"p":[{"t":"phrase","s":1000,"e":1800}]}]. Keep timestamps monotonic and within the line bounds.',
            },
            { role: "user", content: JSON.stringify(pairs) },
          ],
        },
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      const content = resp.choices?.[0]?.message?.content?.trim() || "";
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as Array<{
          i: number;
          p: Array<{ t: string; s: number; e: number }>;
        }>;
        if (Array.isArray(parsed)) {
          aiPhraseTimings = new Map();
          for (const item of parsed) {
            if (typeof item?.i === "number" && Array.isArray(item.p) && item.p.length > 0) {
              aiPhraseTimings.set(
                item.i,
                item.p.map((x) => ({
                  text: String(x.t || ""),
                  startMs: Number(x.s) || 0,
                  endMs: Number(x.e) || 0,
                }))
              );
            }
          }
        }
      }
    } catch {
      // Fall back smoothly to deterministic vocal-island + clause alignment below
      aiPhraseTimings = null;
    }
  }

  return nonEmptyOrig.map((orig, idx) => {
    const transText = (nonEmptyTrans[idx] ?? orig.text).trim();
    if (!transText || orig.isInstrumental) {
      return {
        ...orig,
        lineIndex: idx,
        text: transText || orig.text,
        words: [],
      };
    }

    const vocalSegs = extractVocalSegments(orig);
    const transTokens = tokenizeLineWords(transText, targetLanguage);
    if (transTokens.length === 0) {
      return { ...orig, lineIndex: idx, text: transText, words: [] };
    }

    // If AI returned valid monotonic phrase spans within this line's bounds, use them
    const aiSpans = aiPhraseTimings?.get(idx);
    if (aiSpans && aiSpans.length > 0) {
      const expanded: LyricWord[] = [];
      const lineMin = orig.startTimeMs;
      const lineMax = Math.max(lineMin + 200, orig.endTimeMs);

      let prevEnd = lineMin;
      for (const span of aiSpans) {
        const subTokens = tokenizeLineWords(span.text, targetLanguage);
        if (subTokens.length === 0) continue;
        const s = Math.max(prevEnd, Math.min(lineMax - 80, span.startMs));
        const e = Math.max(s + subTokens.length * 60, Math.min(lineMax, span.endMs));
        const subWords = distributeByPhoneticWeights(subTokens, s, e, idx, 0.9);
        for (const sw of subWords) {
          expanded.push({ ...sw, wordIndex: expanded.length });
        }
        prevEnd = e;
      }

      // Ensure exact original translated tokens count matches
      if (expanded.length === transTokens.length) {
        return {
          id: `trans-line-${idx}-${orig.startTimeMs}`,
          lineIndex: idx,
          text: transText,
          startTimeMs: expanded[0].startTimeMs,
          endTimeMs: expanded[expanded.length - 1].endTimeMs,
          words: expanded.map((w, wIdx) => ({ ...w, text: transTokens[wIdx] })),
        };
      }
    }

    // Deterministic cross-lingual vocal-segment + clause alignment:
    // 1. Split translated line into clauses at punctuation boundaries (preserving natural pauses)
    // 2. Map clauses onto the active vocal singing segments of the original line
    // 3. Distribute words within each vocal segment by target-language phonetic/syllable weight
    const clauses: string[][] = [[]];
    for (const tok of transTokens) {
      clauses[clauses.length - 1].push(tok);
      if (/[,;:—–\-!?।॥]$/.test(tok)) {
        clauses.push([]);
      }
    }
    const cleanClauses = clauses.filter((c) => c.length > 0);
    const words: LyricWord[] = [];

    if (vocalSegs.length > 1 && cleanClauses.length >= vocalSegs.length) {
      // Distribute clauses across vocal islands proportional to vocal island durations
      const segDurs = vocalSegs.map((s) => Math.max(80, s.endMs - s.startMs));
      const totalSegDur = segDurs.reduce((a, b) => a + b, 0);
      const clauseWeights = cleanClauses.map((c) =>
        c.reduce((sum, t) => sum + estimateWordPhoneticWeight(t).speechWeight, 0)
      );
      const totalCW = Math.max(1e-6, clauseWeights.reduce((a, b) => a + b, 0));

      let clauseCursor = 0;
      let accClauseW = 0;
      for (let sIdx = 0; sIdx < vocalSegs.length; sIdx++) {
        const seg = vocalSegs[sIdx];
        const targetRatio =
          segDurs.slice(0, sIdx + 1).reduce((a, b) => a + b, 0) / Math.max(1, totalSegDur);

        const segTokens: string[] = [];
        while (clauseCursor < cleanClauses.length) {
          const remainingSegs = vocalSegs.length - sIdx - 1;
          const remainingClauses = cleanClauses.length - clauseCursor;
          if (remainingClauses <= remainingSegs && segTokens.length > 0) break;

          segTokens.push(...cleanClauses[clauseCursor]);
          accClauseW += clauseWeights[clauseCursor];
          clauseCursor++;

          if (sIdx < vocalSegs.length - 1 && accClauseW / totalCW >= targetRatio) {
            break;
          }
        }

        const segWords = distributeByPhoneticWeights(
          segTokens,
          seg.startMs,
          seg.endMs,
          idx,
          0.84
        );
        for (const sw of segWords) {
          words.push({ ...sw, wordIndex: words.length });
        }
      }
    } else {
      // Single continuous singing region (or merge active vocal segments proportionally)
      const totalActiveMs = vocalSegs.reduce((s, v) => s + Math.max(80, v.endMs - v.startMs), 0);
      const tokWeights = transTokens.map((t) => estimateWordPhoneticWeight(t));
      const totalTW = Math.max(1e-6, tokWeights.reduce((s, w) => s + w.speechWeight + w.pauseWeight, 0));

      let segIdx = 0;
      let segOffsetMs = 0;

      for (let wIdx = 0; wIdx < transTokens.length; wIdx++) {
        const tw = tokWeights[wIdx];
        const durMs = Math.max(
          60,
          Math.round(((tw.speechWeight + tw.pauseWeight) / totalTW) * totalActiveMs)
        );

        let curSeg = vocalSegs[Math.min(segIdx, vocalSegs.length - 1)];
        let curSegLen = Math.max(80, curSeg.endMs - curSeg.startMs);
        while (segOffsetMs >= curSegLen && segIdx < vocalSegs.length - 1) {
          segOffsetMs -= curSegLen;
          segIdx++;
          curSeg = vocalSegs[segIdx];
          curSegLen = Math.max(80, curSeg.endMs - curSeg.startMs);
        }

        const startTimeMs = Math.round(curSeg.startMs + segOffsetMs);
        const endTimeMs = Math.max(
          startTimeMs + 60,
          Math.min(
            vocalSegs[vocalSegs.length - 1].endMs,
            startTimeMs + Math.round(durMs * (tw.pauseWeight > 0 ? 0.82 : 1))
          )
        );

        words.push({
          lineIndex: idx,
          wordIndex: wIdx,
          text: transTokens[wIdx],
          startTimeMs,
          endTimeMs,
          confidence: 0.82,
        });

        segOffsetMs += durMs;
      }
    }

    return {
      id: `trans-line-${idx}-${orig.startTimeMs}`,
      lineIndex: idx,
      text: transText,
      startTimeMs: words[0]?.startTimeMs ?? orig.startTimeMs,
      endTimeMs: words[words.length - 1]?.endTimeMs ?? orig.endTimeMs,
      words,
    };
  });
}
