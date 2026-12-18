"use client";

import { safePlay } from "./media";
import {
  AUDIO_LAB_FREQUENCIES,
  AUDIO_LAB_20_FREQUENCIES,
  type AudioStudioEffects,
  type EqBandMode,
} from "@/types/audio-lab";
import { clampGain, clampPreamp } from "@/lib/audio-lab/presets";

/*
 * ============================================================================
 * TuneX Audio Engine
 * ============================================================================
 *
 * One persistent <audio> element, one AudioContext and exactly one
 * MediaElementAudioSourceNode for the whole application.
 *
 * ---------------------------------------------------------------------------
 * MASTER VOLUME STRATEGY (single source of truth)
 * ---------------------------------------------------------------------------
 * The engine uses TWO output stages and both of them are ALWAYS driven with
 * the identical value `outputGain = muted || volume === 0 ? 0 : volume / 100`:
 *
 *   1. HTMLAudioElement.volume  -> the media element gain stage
 *   2. HTMLAudioElement.muted    -> hard mute flag
 *   3. Web Audio GainNode        -> the graph gain stage
 *
 * The stages are multiplied by the browser, so once both stages receive the
 * same value there is no "one path audible, one path silent" combination
 * left. In particular the slider can NEVER show 0 % while audio is still
 * audible, because the same 0 is written to the element volume, the element
 * muted flag AND the graph gain.
 *
 * The GainNode is intentionally only ever written by
 * `applyMasterVolume()` (unity gain) and by `getGainNode()` consumers that
 * perform a deliberate, transient fade (none ship by default). Writing a
 * permanent value into the gain node anywhere else is what previously made
 * the UI volume and the real output disagree.
 *
 * ---------------------------------------------------------------------------
 * 100 % SILENT STARTUPS
 * ---------------------------------------------------------------------------
 * After `play()` the AudioContext is awaited to the `running` state. A
 * suspended context after a legitimate user gesture produces the classic
 * "100 % but no sound for a few seconds" bug: the media element reports
 * `paused === false` while the Web Audio render quantum that is routed into
 * the context never produces samples.
 */

const MAX_VOLUME = 100;
const MIN_VOLUME = 0;
const DEFAULT_VOLUME = 100;
const VOLUME_STORAGE_KEY = "tunex-preferences-volume";
const AUDIO_LAB_STORAGE_KEY = "tunex-preferences-audio-lab";

export { AUDIO_LAB_FREQUENCIES };

export type TenBandArray = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number
];

type EqPreset = {
  low: number;
  mid: number;
  high: number;
};

type Engine = {
  audio: HTMLAudioElement | null;

  context: AudioContext | null;
  source: MediaElementAudioSourceNode | null;
  sourceOwner: HTMLAudioElement | null;

  gain: GainNode | null;
  analyser: AnalyserNode | null;

  preamp: GainNode | null;
  eqFilters: BiquadFilterNode[];
  bassBoostFilter: BiquadFilterNode | null;
  vocalFilter: BiquadFilterNode | null;
  trebleBoostFilter: BiquadFilterNode | null;
  stereoPanner: StereoPannerNode | null;
  compressor: DynamicsCompressorNode | null;
  spatialDryGain: GainNode | null;
  spatialWetGain: GainNode | null;

  lowShelf: BiquadFilterNode | null;
  peaking: BiquadFilterNode | null;
  highShelf: BiquadFilterNode | null;

  eqEnabled: boolean;
  eqMode: EqBandMode;
  eqBands: TenBandArray;
  eqBands20: number[];
  preampGainDb: number;
  bassBoostDb: number;
  trebleBoostDb: number;
  vocalEnhanceDb: number;
  spatial3DEnabled: boolean;
  stereoPan: number;
  volumeNormalization: boolean;
  preferredQuality: "auto" | "high" | "standard";

  initialized: boolean;
  initializationPromise: Promise<void> | null;
  webAudioAvailable: boolean;
  webAudioFailureCount: number;

  volume: number;
  muted: boolean;
  previousVolume: number;

  eqPreset: EqPreset;

  /*
   * Logical source currently loaded into the
   * persistent audio element.
   */
  loadedSource: string;

  /*
   * Prevent multiple source changes at once.
   */
  sourceChangeInProgress: boolean;
};

function readStoredNumber(key: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    /*
     * The engine keeps its own copy of the persisted volume as a safety net
     * so a freshly mounted <audio> element is never written with the
     * browser default of 1 before the player store hydrates.
     */
    const own = window.localStorage.getItem(key);
    if (own !== null) {
      const parsed = Number(own);
      if (Number.isFinite(parsed) && parsed >= MIN_VOLUME && parsed <= MAX_VOLUME) {
        return parsed;
      }
    }

    const persisted = window.localStorage.getItem("player-storage");
    if (persisted) {
      const parsedStore = JSON.parse(persisted) as {
        state?: { volume?: unknown; isMuted?: unknown };
      };

      const storedVolume = parsedStore?.state?.volume;
      if (typeof storedVolume === "number" && Number.isFinite(storedVolume)) {
        const safe = clampVolume(storedVolume);
        if (parsedStore?.state?.isMuted === true) return 0;
        return safe;
      }
    }
  } catch {
    // ignore storage / parse errors
  }
  return null;
}

function readStoredVolume(): number {
  const stored = readStoredNumber(VOLUME_STORAGE_KEY);
  if (stored === null) return DEFAULT_VOLUME;
  return clampVolume(stored);
}

function readStoredAudioLabState(): {
  enabled: boolean;
  eqMode: EqBandMode;
  bands: TenBandArray;
  bands20: number[];
  preamp: number;
  bassBoostDb: number;
  trebleBoostDb: number;
  vocalEnhanceDb: number;
  spatial3DEnabled: boolean;
  stereoPan: number;
  volumeNormalization: boolean;
  preferredQuality: "auto" | "high" | "standard";
} {
  const defaultBands: TenBandArray = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const defaultBands20: number[] = Array(20).fill(0);
  const defaults = {
    enabled: true,
    eqMode: "10-band" as EqBandMode,
    bands: defaultBands,
    bands20: defaultBands20,
    preamp: 0,
    bassBoostDb: 0,
    trebleBoostDb: 0,
    vocalEnhanceDb: 0,
    spatial3DEnabled: false,
    stereoPan: 0,
    volumeNormalization: false,
    preferredQuality: "auto" as const,
  };
  if (typeof window === "undefined") {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_LAB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const enabled = typeof parsed.enabled === "boolean" ? parsed.enabled : true;
      const eqMode: EqBandMode = parsed.eqMode === "20-band" ? "20-band" : "10-band";
      const preamp = typeof parsed.preamp === "number" ? clampPreamp(parsed.preamp) : 0;
      let bands = defaultBands;
      if (Array.isArray(parsed.bands) && parsed.bands.length === 10) {
        bands = parsed.bands.map((b: number) => clampGain(b)) as TenBandArray;
      }
      let bands20 = defaultBands20;
      if (Array.isArray(parsed.bands20) && parsed.bands20.length === 20) {
        bands20 = parsed.bands20.map((b: number) => clampGain(b));
      }
      const bassBoostDb = typeof parsed.bassBoostDb === "number" ? Math.max(0, Math.min(12, parsed.bassBoostDb)) : 0;
      const trebleBoostDb = typeof parsed.trebleBoostDb === "number" ? Math.max(0, Math.min(12, parsed.trebleBoostDb)) : 0;
      const vocalEnhanceDb = typeof parsed.vocalEnhanceDb === "number" ? Math.max(-6, Math.min(10, parsed.vocalEnhanceDb)) : 0;
      const spatial3DEnabled = Boolean(parsed.spatial3DEnabled);
      const stereoPan = typeof parsed.stereoPan === "number" ? Math.max(-1, Math.min(1, parsed.stereoPan)) : 0;
      const volumeNormalization = Boolean(parsed.volumeNormalization);
      const preferredQuality =
        parsed.preferredQuality === "high" || parsed.preferredQuality === "standard"
          ? parsed.preferredQuality
          : "auto";
      return {
        enabled,
        eqMode,
        bands,
        bands20,
        preamp,
        bassBoostDb,
        trebleBoostDb,
        vocalEnhanceDb,
        spatial3DEnabled,
        stereoPan,
        volumeNormalization,
        preferredQuality,
      };
    }
  } catch {}
  return defaults;
}

const engine: Engine = {
  audio: null,

  context: null,
  source: null,
  sourceOwner: null,

  gain: null,
  analyser: null,

  preamp: null,
  eqFilters: [],
  bassBoostFilter: null,
  vocalFilter: null,
  trebleBoostFilter: null,
  stereoPanner: null,
  compressor: null,
  spatialDryGain: null,
  spatialWetGain: null,

  lowShelf: null,
  peaking: null,
  highShelf: null,

  eqEnabled: true,
  eqMode: "10-band",
  eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  eqBands20: Array(20).fill(0),
  preampGainDb: 0,
  bassBoostDb: 0,
  trebleBoostDb: 0,
  vocalEnhanceDb: 0,
  spatial3DEnabled: false,
  stereoPan: 0,
  volumeNormalization: false,
  preferredQuality: "auto",

  initialized: false,
  initializationPromise: null,
  webAudioAvailable: true,
  webAudioFailureCount: 0,

  volume: DEFAULT_VOLUME,
  muted: false,
  previousVolume: DEFAULT_VOLUME,

  eqPreset: {
    low: 0,
    mid: 0,
    high: 0,
  },

  loadedSource: "",

  sourceChangeInProgress: false,
};

/*
 * Hydrate the persisted volume and Audio Lab state BEFORE the first audio element is attached.
 */
if (typeof window !== "undefined") {
  engine.volume = readStoredVolume();
  engine.previousVolume =
    engine.volume > 0
      ? engine.volume
      : DEFAULT_VOLUME;

  const storedLab = readStoredAudioLabState();
  engine.eqEnabled = storedLab.enabled;
  engine.eqMode = storedLab.eqMode;
  engine.eqBands = storedLab.bands;
  engine.eqBands20 = storedLab.bands20;
  engine.preampGainDb = storedLab.preamp;
  engine.bassBoostDb = storedLab.bassBoostDb;
  engine.trebleBoostDb = storedLab.trebleBoostDb;
  engine.vocalEnhanceDb = storedLab.vocalEnhanceDb;
  engine.spatial3DEnabled = storedLab.spatial3DEnabled;
  engine.stereoPan = storedLab.stereoPan;
  engine.volumeNormalization = storedLab.volumeNormalization;
  engine.preferredQuality = storedLab.preferredQuality;
}

const listeners = new Set<() => void>();

/*
 * Tracks HTMLMediaElement instances that have already been wired to a
 * MediaElementAudioSourceNode.  Per the Web Audio API spec, an element
 * can only be wired to ONE source node for its entire lifetime — calling
 * `createMediaElementSource` again always throws InvalidStateError,
 * even after the previous AudioContext has been closed.
 */
const boundMediaElements = new WeakSet<HTMLMediaElement>();

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

function notify() {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (error) {
      console.error(
        "[AudioEngine] Listener error:",
        error,
      );
    }
  }
}

export function onAudioEngineChange(
  fn: () => void,
) {
  listeners.add(fn);

  return () => {
    listeners.delete(fn);
  };
}

/* -------------------------------------------------------------------------- */
/* Getters                                                                    */
/* -------------------------------------------------------------------------- */

export function getAudioElement() {
  return engine.audio;
}

export function getLoadedSource(): string {
  return engine.loadedSource;
}

export function getAudioContext() {
  return engine.context;
}

export function getSourceNode() {
  return engine.source;
}

export function getGainNode() {
  return engine.gain;
}

export function getAnalyserNode() {
  return engine.analyser;
}

export function getLowShelf() {
  return engine.lowShelf;
}

export function getPeaking() {
  return engine.peaking;
}

export function getHighShelf() {
  return engine.highShelf;
}

export function getSourceOwner() {
  return engine.sourceOwner;
}

export function getVolume(): number {
  return engine.volume;
}

export function getMuted(): boolean {
  return engine.muted;
}

export function getOutputVolume(): number {
  return outputGainFor(
    engine.volume,
    engine.muted,
  );
}

export function isWebAudioAvailable(): boolean {
  return engine.webAudioAvailable;
}

export function getPreampNode() {
  return engine.preamp;
}

export function getEqFilters() {
  return engine.eqFilters;
}

export function isAudioLabAvailable(): boolean {
  return engine.webAudioAvailable && Boolean(engine.audio && !audioAlreadySourceBound(engine.audio));
}

export function isAudioLabActive(): boolean {
  return Boolean(
    engine.initialized &&
      engine.eqFilters.length >= 10 &&
      engine.context &&
      engine.context.state === "running" &&
      engine.eqEnabled
  );
}

export function isAudioLabEnabled(): boolean {
  return engine.eqEnabled;
}

export function getAudioLabEqMode(): EqBandMode {
  return engine.eqMode;
}

export function getAudioLabBands(): TenBandArray {
  return [...engine.eqBands] as TenBandArray;
}

export function getAudioLabBands20(): number[] {
  return [...engine.eqBands20];
}

export function getAudioLabPreamp(): number {
  return engine.preampGainDb;
}

export function getAudioStudioEffects(): AudioStudioEffects {
  return {
    eqMode: engine.eqMode,
    bassBoostDb: engine.bassBoostDb,
    trebleBoostDb: engine.trebleBoostDb,
    vocalEnhanceDb: engine.vocalEnhanceDb,
    spatial3DEnabled: engine.spatial3DEnabled,
    stereoPan: engine.stereoPan,
    volumeNormalization: engine.volumeNormalization,
    preferredQuality: engine.preferredQuality,
  };
}

/* -------------------------------------------------------------------------- */
/* URL helpers                                                                */
/* -------------------------------------------------------------------------- */

function normalizeSource(
  value: string,
): string {
  const source =
    String(value || "").trim();

  if (!source) {
    return "";
  }

  if (typeof window === "undefined") {
    return source;
  }

  try {
    return new URL(
      source,
      window.location.href,
    ).href;
  } catch {
    return source;
  }
}

function isSameSource(
  first: string,
  second: string,
): boolean {
  if (!first || !second) {
    return false;
  }

  return (
    normalizeSource(first) ===
    normalizeSource(second)
  );
}

/* -------------------------------------------------------------------------- */
/* Volume helpers                                                             */
/* -------------------------------------------------------------------------- */

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return MIN_VOLUME;
  return Math.min(
    MAX_VOLUME,
    Math.max(MIN_VOLUME, Math.round(value)),
  );
}

/*
 * The single value used for every output stage.
 */
export function outputGainFor(
  volume: number,
  muted: boolean,
): number {
  const safeVolume = clampVolume(volume);

  if (muted) return 0;
  if (safeVolume <= 0) return 0;

  const ratio = safeVolume / MAX_VOLUME;

  /*
   * Perceptually even ramp. 1 (100 %) maps to 1.0 so playback is never
   * quieter than the source material, and no level can ever exceed the
   * element's own full-scale output (no clipping).
   */
  return Math.min(
    1,
    Math.max(0, ratio),
  );
}

/* -------------------------------------------------------------------------- */
/* AudioContext                                                               */
/* -------------------------------------------------------------------------- */

function getAudioContextClass():
  | typeof AudioContext
  | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  return (
    window.AudioContext ||
    (
      window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext
  );
}

/*
 * ---------------------------------------------------------------------------
 * Autoplay policy
 * ---------------------------------------------------------------------------
 * A context that was never unlocked by a user activation stays `suspended`
 * and renders no samples, even while the media element reports
 * `paused === false`. That is the classic "volume at 100 % but silence, then
 * audio appears a moment later" bug.
 *
 * The first genuine interaction anywhere in the document unlocks the
 * existing context. This is not a timer and does not delay playback: it only
 * hooks a browser requirement.
 */
let activationListenerInstalled = false;

function installActivationListener() {
  if (
    activationListenerInstalled ||
    typeof window === "undefined"
  ) {
    return;
  }

  activationListenerInstalled = true;

  const unlock = () => {
    const context = engine.context;

    if (context && context.state === "suspended") {
      void context
        .resume()
        .catch(() => {});
    }

    if (engine.audio) {
      applyMasterVolume();
    }
  };

  const events = [
    "pointerdown",
    "keydown",
    "touchstart",
  ] as const;

  for (const event of events) {
    window.addEventListener(
      event,
      unlock,
      { capture: true },
    );
  }
}

/* -------------------------------------------------------------------------- */
/* Output state                                                               */
/* -------------------------------------------------------------------------- */

/*
 * Pushes `outputGain` into every output stage of the engine.
 *
 * Called from every volume relevant code path so no stage can hold a stale
 * value while another one already changed.
 */
function applyMasterVolume() {
  const outputGain = outputGainFor(
    engine.volume,
    engine.muted,
  );

  writeOutputStages(
    outputGain,
  );
}

function writeOutputStages(
  outputGain: number,
) {
  const audio = engine.audio;

  if (audio) {
    try {
      /*
       * Always write the real value. Never rely on a previous render to
       * have applied it.
       */
      audio.volume = Math.max(
        0,
        Math.min(1, outputGain),
      );
    } catch {}

    try {
      /*
       * `muted` is the hard mute flag. It is reliable with and without a
       * Web Audio graph attached.
       */
      audio.muted = outputGain <= 0;
    } catch {}
  }

  const gain = engine.gain;

  if (gain) {
    try {
      /*
       * Immediate value change (no ramps) so a volume change is audible on
       * the next render quantum.
       */
      if (gain.gain.value !== outputGain) {
        gain.gain.cancelScheduledValues(0);
        gain.gain.setValueAtTime(
          outputGain,
          0,
        );
      }
    } catch {
      try {
        gain.gain.value = outputGain;
      } catch {}
    }
  }
}

/*
 * Sets the volume of a *separate* media element (video view) so that the
 * video output follows the very same master volume as the audio element.
 */
export function applyVolumeToMediaElement(
  el: HTMLMediaElement | null | undefined,
) {
  if (!el) return;

  const outputGain = outputGainFor(
    engine.volume,
    engine.muted,
  );

  try {
    el.volume = Math.max(
      0,
      Math.min(1, outputGain),
    );
  } catch {}

  try {
    el.muted = outputGain <= 0;
  } catch {}
}

function persistVolumeState() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      VOLUME_STORAGE_KEY,
      String(engine.volume),
    );
  } catch {
    // Ignore localStorage errors.
  }
}

function persistAudioLabState() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      AUDIO_LAB_STORAGE_KEY,
      JSON.stringify({
        enabled: engine.eqEnabled,
        eqMode: engine.eqMode,
        bands: engine.eqBands,
        bands20: engine.eqBands20,
        preamp: engine.preampGainDb,
        bassBoostDb: engine.bassBoostDb,
        trebleBoostDb: engine.trebleBoostDb,
        vocalEnhanceDb: engine.vocalEnhanceDb,
        spatial3DEnabled: engine.spatial3DEnabled,
        stereoPan: engine.stereoPan,
        volumeNormalization: engine.volumeNormalization,
        preferredQuality: engine.preferredQuality,
      })
    );
  } catch {}
}

function applyAudioLabDsp() {
  const context = engine.context;
  const isEnabled = engine.eqEnabled;
  const currentTime = context ? context.currentTime : 0;

  // 1. Master Preamp
  if (engine.preamp && context) {
    const linearGain = isEnabled
      ? Math.pow(10, clampPreamp(engine.preampGainDb) / 20)
      : 1.0;
    try {
      engine.preamp.gain.cancelScheduledValues(currentTime);
      engine.preamp.gain.setTargetAtTime(linearGain, currentTime, 0.025);
    } catch {
      try {
        engine.preamp.gain.value = linearGain;
      } catch {}
    }
  }

  // 2. 10-Band or 20-Band Equalizer Frequency Filters
  if (engine.eqFilters && engine.eqFilters.length === 20 && context) {
    for (let i = 0; i < 20; i++) {
      const filter = engine.eqFilters[i];
      if (!filter) continue;
      let targetGain = 0;
      if (isEnabled) {
        if (engine.eqMode === "20-band") {
          targetGain = clampGain(engine.eqBands20[i] ?? 0);
        } else {
          // 10-band maps to even filter slots (0, 2, 4, ..., 18); odd slots pass through at 0 dB
          targetGain = i % 2 === 0 ? clampGain(engine.eqBands[i / 2] ?? 0) : 0;
        }
      }
      try {
        filter.Q.value = engine.eqMode === "20-band" ? 2.2 : 1.41;
        filter.gain.cancelScheduledValues(currentTime);
        filter.gain.setTargetAtTime(targetGain, currentTime, 0.025);
      } catch {
        try {
          filter.gain.value = targetGain;
        } catch {}
      }
    }
  }

  // 3. Bass Boost, Vocal Enhancement, Treble Boost
  if (engine.bassBoostFilter && context) {
    const val = isEnabled ? Math.max(0, Math.min(12, engine.bassBoostDb)) : 0;
    try {
      engine.bassBoostFilter.gain.setTargetAtTime(val, currentTime, 0.025);
    } catch {}
  }
  if (engine.vocalFilter && context) {
    const val = isEnabled ? Math.max(-6, Math.min(10, engine.vocalEnhanceDb)) : 0;
    try {
      engine.vocalFilter.gain.setTargetAtTime(val, currentTime, 0.025);
    } catch {}
  }
  if (engine.trebleBoostFilter && context) {
    const val = isEnabled ? Math.max(0, Math.min(12, engine.trebleBoostDb)) : 0;
    try {
      engine.trebleBoostFilter.gain.setTargetAtTime(val, currentTime, 0.025);
    } catch {}
  }

  // 4. Stereo Panning (L/R balance)
  if (engine.stereoPanner && context) {
    const pan = isEnabled ? Math.max(-1, Math.min(1, engine.stereoPan)) : 0;
    try {
      engine.stereoPanner.pan.setTargetAtTime(pan, currentTime, 0.025);
    } catch {}
  }

  // 5. 3D Spatial Audio (Haas crossfeed wet/dry mix)
  if (engine.spatialDryGain && engine.spatialWetGain && context) {
    const spatialActive = isEnabled && engine.spatial3DEnabled;
    try {
      engine.spatialDryGain.gain.setTargetAtTime(spatialActive ? 0.86 : 1.0, currentTime, 0.03);
      engine.spatialWetGain.gain.setTargetAtTime(spatialActive ? 0.28 : 0.0, currentTime, 0.03);
    } catch {}
  }

  // 6. Volume Normalization (DynamicsCompressor)
  if (engine.compressor && context) {
    const normActive = isEnabled && engine.volumeNormalization;
    try {
      engine.compressor.threshold.setTargetAtTime(normActive ? -18 : 0, currentTime, 0.03);
      engine.compressor.ratio.setTargetAtTime(normActive ? 4 : 1, currentTime, 0.03);
      engine.compressor.knee.setTargetAtTime(normActive ? 18 : 0, currentTime, 0.03);
    } catch {}
  }
}

/* -------------------------------------------------------------------------- */
/* EQ                                                                         */
/* -------------------------------------------------------------------------- */

function applyStoredEqPreset() {
  applyAudioLabDsp();
}

/* -------------------------------------------------------------------------- */
/* Audio Element                                                              */
/* -------------------------------------------------------------------------- */

export function setAudioElement(
  el: HTMLAudioElement | null,
) {
  /*
   * Same element:
   * DO NOT rebuild the Web Audio graph.
   */
  if (engine.audio === el) {
    if (el) {
      applyMasterVolume();
    }

    return el;
  }

  /*
   * React has supplied another <audio>.
   *
   * Disconnect old nodes, but keep the
   * AudioContext alive so the (user activated)
   * context state is not lost.
   */
  disconnectGraph(false);

  engine.audio = el;

  engine.loadedSource = "";

  engine.sourceChangeInProgress =
    false;

  if (!el) {
    engine.initialized =
      false;

    engine.initializationPromise =
      null;

    notify();

    return null;
  }

  try {
    el.preload = "auto";

    type PlaysInlineElement = HTMLMediaElement & {
      playsInline?: boolean;
    };

    if (typeof (el as PlaysInlineElement).playsInline !== "undefined") {
      (el as PlaysInlineElement).playsInline = true;
    }

    /*
     * Cross origin must be set before any remote
     * media is loaded, otherwise the media element
     * source cannot be created.
     */
    el.crossOrigin = "anonymous";

    if (
      !Number.isFinite(el.playbackRate) ||
      el.playbackRate <= 0
    ) {
      el.playbackRate = 1;
    }

    /*
     * Apply the persisted volume immediately: an
     * element that mounts at volume 1 and only
     * later gets corrected can be heard for one
     * render quantum.
     */
    applyMasterVolume();
  } catch {}

  engine.initialized =
    false;

  engine.initializationPromise =
    null;

  /*
   * Browsers block the AudioContext until a user activates the document.
   * Install the unlock hook now so the very first real gesture resumes the
   * context that playback depends on.
   */
  installActivationListener();

  notify();

  return el;
}

/* -------------------------------------------------------------------------- */
/* Graph initialization                                                       */
/* -------------------------------------------------------------------------- */

function graphIsValid() {
  return Boolean(
    engine.initialized &&
      engine.source &&
      engine.sourceOwner === engine.audio &&
      engine.gain &&
      engine.analyser &&
      engine.preamp &&
      engine.eqFilters &&
      engine.eqFilters.length === 20
  );
}

/*
 * Check whether the given media element has already been wired to a
 * MediaElementAudioSourceNode.  `disconnect()` on the source node does
 * NOT unbind the element — once bound, the element can never receive
 * another `createMediaElementSource` call without throwing
 * InvalidStateError, even in a new AudioContext.
 */
function audioAlreadySourceBound(
  audio: HTMLMediaElement,
): boolean {
  return boundMediaElements.has(audio);
}

export async function ensureInitialized() {
  const audio =
    engine.audio;

  if (!audio) {
    return;
  }

  /*
   * Existing graph is already valid.
   */
  if (graphIsValid()) {
    applyStoredEqPreset();
    applyMasterVolume();

    return;
  }

  /*
   * Another initialization is already running.
   */
  if (
    engine.initializationPromise
  ) {
    return engine.initializationPromise;
  }

  const promise =
    initializeGraph();

  engine.initializationPromise =
    promise;

  try {
    await promise;
  } finally {
    if (
      engine.initializationPromise ===
      promise
    ) {
      engine.initializationPromise =
        null;
    }
  }
}

async function initializeGraph() {
  const audio =
    engine.audio;

  if (!audio) {
    return;
  }

  /*
   * Web Audio is optional. When it is unavailable (or keeps failing) the
   * engine must still play audio through the element volume stage.
   */
  if (!engine.webAudioAvailable) {
    return;
  }

  const AudioContextClass =
    getAudioContextClass();

  if (!AudioContextClass) {
    engine.webAudioAvailable = false;
    console.warn(
      "[AudioEngine] Web Audio API is not available; falling back to element volume.",
    );

    return;
  }

  /*
   * ONE AudioContext for the entire player.
   */
  if (
    !engine.context ||
    engine.context.state ===
      "closed"
  ) {
    engine.context =
      new AudioContextClass({
        latencyHint: "playback",
      });

     engine.source = null;
    engine.sourceOwner = null;

    engine.gain = null;
    engine.analyser = null;

    engine.preamp = null;
    engine.eqFilters = [];

    engine.lowShelf = null;
    engine.peaking = null;
    engine.highShelf = null;

    installActivationListener();
    installVisibilityResume();

    engine.initialized =
      false;
  }

  const context =
    engine.context;

  /*
   * Never route media through a context that has
   * never been unlocked: it would mute the
   * playback entirely.
   */
  if (context.state === "suspended") {
    try {
      await context.resume();
    } catch (error) {
      console.warn(
        "[AudioEngine] Could not resume AudioContext:",
        error,
      );
    }
  }

  /*
    * Same audio element already owns the graph.
    */
  if (graphIsValid()) {
    applyStoredEqPreset();
    applyMasterVolume();

    return;
  }

  /*
    * The HTMLMediaElement may already be wired to a
    * MediaElementAudioSourceNode from a previous graph
    * (or a different AudioContext).  `disconnect()` on the
    * source node does NOT unlink the element — calling
    * `createMediaElementSource` again would throw
    * InvalidStateError.  Detect this and bail out instead
    * of throwing.
    */
  if (audioAlreadySourceBound(audio)) {
    engine.webAudioFailureCount += 1;

    if (
      engine.webAudioFailureCount >=
      3
    ) {
      engine.webAudioAvailable = false;
      console.warn(
        "[AudioEngine] Disabling Web Audio after repeated failures; using element volume only.",
      );
    }

    console.warn(
      "[AudioEngine] Audio element already has a MediaElementSource; falling back to element volume.",
    );
    return;
  }

  disconnectGraph(false);

  try {
    try {
      audio.crossOrigin =
        "anonymous";
    } catch {}

    /*
     * IMPORTANT:
     * Exactly one MediaElementSource
     * for this HTMLAudioElement.
     */
    const source =
      context.createMediaElementSource(
        audio,
      );

    const preamp =
      context.createGain();

    const eqFilters: BiquadFilterNode[] = [];
    for (let i = 0; i < AUDIO_LAB_20_FREQUENCIES.length; i++) {
      const filter = context.createBiquadFilter();
      const freq = AUDIO_LAB_20_FREQUENCIES[i];
      if (i === 0) {
        filter.type = "lowshelf";
      } else if (i === AUDIO_LAB_20_FREQUENCIES.length - 1) {
        filter.type = "highshelf";
      } else {
        filter.type = "peaking";
        filter.Q.value = engine.eqMode === "20-band" ? 2.2 : 1.41;
      }
      filter.frequency.value = freq;
      filter.gain.value = 0;
      eqFilters.push(filter);
    }

    // Studio Tone Shaping Filters (Bass Boost, Vocal Clarity, Treble Boost)
    const bassBoostFilter = context.createBiquadFilter();
    bassBoostFilter.type = "lowshelf";
    bassBoostFilter.frequency.value = 85;
    bassBoostFilter.gain.value = 0;

    const vocalFilter = context.createBiquadFilter();
    vocalFilter.type = "peaking";
    vocalFilter.frequency.value = 2200;
    vocalFilter.Q.value = 1.1;
    vocalFilter.gain.value = 0;

    const trebleBoostFilter = context.createBiquadFilter();
    trebleBoostFilter.type = "highshelf";
    trebleBoostFilter.frequency.value = 9500;
    trebleBoostFilter.gain.value = 0;

    // Stereo Balance Panner
    const stereoPanner = typeof context.createStereoPanner === "function"
      ? context.createStereoPanner()
      : null;
    if (stereoPanner) {
      stereoPanner.pan.value = 0;
    }

    // Volume Normalization Compressor
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = 0;
    compressor.ratio.value = 1;
    compressor.knee.value = 0;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.18;

    // 3D Spatial Audio (Dry + Haas Stereo Cross-Delay Stage)
    const spatialDryGain = context.createGain();
    spatialDryGain.gain.value = 1.0;

    const spatialWetGain = context.createGain();
    spatialWetGain.gain.value = 0.0;

    const spatialSplitter = context.createChannelSplitter(2);
    const spatialMerger = context.createChannelMerger(2);
    const spatialDelayL = context.createDelay(0.05);
    const spatialDelayR = context.createDelay(0.05);
    spatialDelayL.delayTime.value = 0.012;
    spatialDelayR.delayTime.value = 0.017;

    const gain =
      context.createGain();

    const analyser =
      context.createAnalyser();

    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -10;

    /*
     * Audio graph architecture:
     * HTMLAudioElement -> MediaElementSource -> Preamp -> 20-Band EQ ->
     * Bass/Vocal/Treble Studio Shapers -> Compressor (Normalization) ->
     * StereoPanner -> [Dry + 3D Haas Crossfeed] -> Master Gain -> Analyser -> Destination
     */
    source.connect(preamp);
    let prevNode: AudioNode = preamp;
    for (const filter of eqFilters) {
      prevNode.connect(filter);
      prevNode = filter;
    }
    prevNode.connect(bassBoostFilter);
    bassBoostFilter.connect(vocalFilter);
    vocalFilter.connect(trebleBoostFilter);
    trebleBoostFilter.connect(compressor);

    let postCompNode: AudioNode = compressor;
    if (stereoPanner) {
      compressor.connect(stereoPanner);
      postCompNode = stereoPanner;
    }

    // Dry + 3D Wet parallel path
    postCompNode.connect(spatialDryGain);
    spatialDryGain.connect(gain);

    postCompNode.connect(spatialSplitter);
    spatialSplitter.connect(spatialDelayL, 0);
    spatialSplitter.connect(spatialDelayR, 1);
    spatialDelayL.connect(spatialMerger, 0, 1);
    spatialDelayR.connect(spatialMerger, 0, 0);
    spatialMerger.connect(spatialWetGain);
    spatialWetGain.connect(gain);

    gain.connect(analyser);
    analyser.connect(context.destination);

    engine.source = source;
    boundMediaElements.add(audio);
    engine.sourceOwner = audio;

    engine.preamp = preamp;
    engine.eqFilters = eqFilters;
    engine.bassBoostFilter = bassBoostFilter;
    engine.vocalFilter = vocalFilter;
    engine.trebleBoostFilter = trebleBoostFilter;
    engine.stereoPanner = stereoPanner;
    engine.compressor = compressor;
    engine.spatialDryGain = spatialDryGain;
    engine.spatialWetGain = spatialWetGain;

    engine.lowShelf = eqFilters[2];  // 62 Hz backward compatibility
    engine.peaking = eqFilters[10];  // 1000 Hz backward compatibility
    engine.highShelf = eqFilters[16];// 8000 Hz backward compatibility

    engine.gain = gain;
    engine.analyser = analyser;
    engine.initialized = true;
    engine.webAudioFailureCount = 0;

    applyAudioLabDsp();
    applyStoredEqPreset();
    applyMasterVolume();

    notify();
  } catch (error) {
    console.error(
      "[AudioEngine] Graph initialization failed:",
      error,
    );

    disconnectGraph(false);

    engine.webAudioFailureCount += 1;

    if (
      engine.webAudioFailureCount >=
      3
    ) {
      engine.webAudioAvailable = false;

      console.warn(
        "[AudioEngine] Disabling Web Audio after repeated failures; using element volume only.",
      );
    }

    return;
  }
}

/* -------------------------------------------------------------------------- */
/* SOURCE LOADING                                                             */
/* -------------------------------------------------------------------------- */

export function loadSource(
  src: string,
) {
  const audio =
    engine.audio;

  if (!audio) {
    console.warn(
      "[AudioEngine] No audio element.",
    );

    return;
  }

  const nextSource =
    String(src || "").trim();

  /*
   * Empty source.
   */
  if (!nextSource) {
    if (
      engine.loadedSource
    ) {
      try {
        audio.pause();
      } catch {}

      try {
        audio.removeAttribute(
          "src",
        );

        audio.load();
      } catch {}

      engine.loadedSource =
        "";

      notify();
    }

    return;
  }

  /*
   * ============================================================
   * CRITICAL FIX
   * ============================================================
   *
   * If this is the SAME song:
   *
   * DO ABSOLUTELY NOTHING.
   *
   * Do not:
   * - pause
   * - load()
   * - change src
   * - reset currentTime
   * - restart playback
   */
  if (
    isSameSource(
      engine.loadedSource,
      nextSource,
    )
  ) {
    return;
  }

  /*
   * Browser's normalized source can also
   * tell us that the same file is already loaded.
   */
  const browserSource =
    audio.currentSrc ||
    audio.src ||
    "";

  if (
    isSameSource(
      browserSource,
      nextSource,
    )
  ) {
    engine.loadedSource =
      nextSource;

    applyMasterVolume();

    return;
  }

  /*
   * Ignore concurrent source changes.
   */
  if (
    engine.sourceChangeInProgress
  ) {
    return;
  }

  engine.sourceChangeInProgress =
    true;

  try {
    /*
     * Genuine NEW song.
     */
    try {
      audio.pause();
    } catch {}

    /*
     * Store logical source BEFORE
     * assigning HTML src.
     *
     * This is important because React
     * effects/listeners may immediately
     * fire again.
     */
    engine.loadedSource =
      nextSource;

    /*
     * Remove old media source.
     *
     * This happens ONLY for a genuinely
     * different song.
     */
    try {
      audio.removeAttribute(
        "src",
      );

      audio.load();
    } catch {}

    try {
      audio.crossOrigin =
        "anonymous";
    } catch {}

    audio.src =
      nextSource;

    /*
     * Apply current volume state immediately after loading new source so
     * the element can never start a new song at the browser default of 1.
     */
    applyMasterVolume();

    if (currentPlaybackRate && currentPlaybackRate !== 1) {
      try {
        audio.playbackRate = currentPlaybackRate;
      } catch {}
    }

    /*
     * New song starts at 0.
     *
     * This NEVER happens for the same song.
     */
    try {
      audio.currentTime = 0;
    } catch {}

    try {
      audio.load();
    } catch (error) {
      console.warn(
        "[AudioEngine] audio.load() failed:",
        error,
      );
    }

    notify();
  } finally {
    engine.sourceChangeInProgress =
      false;
  }
}

/* -------------------------------------------------------------------------- */
/* PLAYBACK                                                                   */
/* -------------------------------------------------------------------------- */

export async function play() {
  const audio =
    engine.audio;

  if (!audio) {
    console.warn(
      "[AudioEngine] play() called without audio.",
    );

    return;
  }

  /*
   * IMPORTANT:
   * play() NEVER changes currentTime.
   */
  await ensureInitialized();

  /*
   * Ensure the AudioContext is resumed if possible without blocking playback
   */
  const context = engine.context;
  if (context && context.state === "suspended") {
    try {
      void context.resume().catch(() => {});
    } catch {}
  }

  /*
   * Apply volume state before playback to ensure
   * audio is immediately audible at the correct level.
   */
  applyMasterVolume();

  try {
    await safePlay(audio);
  } catch (error) {
    console.warn(
      "[AudioEngine] safePlay failed, attempting direct audio element play:",
      error,
    );

    try {
      await audio.play();
    } catch (fallbackError) {
      console.error(
        "[AudioEngine] Direct playback also failed:",
        fallbackError,
      );
      throw fallbackError;
    }
  }

  // Ensure AudioContext is running after user playback engagement
  if (context && context.state === "suspended") {
    void context.resume().catch(() => {});
  }

  applyMasterVolume();

  notify();
}

export function pause() {
  const audio =
    engine.audio;

  if (!audio) {
    return;
  }

  try {
    audio.pause();
  } catch (error) {
    console.warn(
      "[AudioEngine] Pause failed:",
      error,
    );
  }
}

/* -------------------------------------------------------------------------- */
/* SEEK                                                                       */
/* -------------------------------------------------------------------------- */

export function seek(
  time: number,
) {
  const audio =
    engine.audio;

  if (!audio) {
    return;
  }

  if (
    !Number.isFinite(time)
  ) {
    return;
  }

  try {
    const duration =
      Number.isFinite(
        audio.duration,
      )
        ? audio.duration
        : Infinity;

    const target =
      Math.max(
        0,
        Math.min(
          time,
          duration,
        ),
      );

    audio.currentTime =
      target;
  } catch (error) {
    console.warn(
      "[AudioEngine] Seek failed:",
      error,
    );
  }
}

/* -------------------------------------------------------------------------- */
/* PLAYBACK SPEED                                                             */
/* -------------------------------------------------------------------------- */

let currentPlaybackRate = 1;

export function setPlaybackRate(
  rate: number,
) {
  const safeRate =
    Number.isFinite(rate) &&
    rate > 0
      ? Math.min(
          4,
          Math.max(
            0.25,
            rate,
          ),
        )
      : 1;

  currentPlaybackRate = safeRate;

  const audio =
    engine.audio;

  if (!audio) {
    return;
  }

  try {
    audio.playbackRate =
      safeRate;
  } catch {}
}

export function getPlaybackRate(): number {
  return currentPlaybackRate;
}

export function applyPlaybackRateToMediaElement(
  el: HTMLMediaElement | null | undefined,
  rate: number,
) {
  if (!el) return;
  const safeRate =
    Number.isFinite(rate) && rate > 0
      ? Math.min(4, Math.max(0.25, rate))
      : 1;
  try {
    el.playbackRate = safeRate;
  } catch {}
}

/* -------------------------------------------------------------------------- */
/* VOLUME                                                                     */
/* -------------------------------------------------------------------------- */

export function setVolume(
  value: number,
) {
  const safe =
    clampVolume(value);

  if (
    safe > 0 &&
    engine.volume !== safe
  ) {
    engine.previousVolume =
      safe;
  }

  engine.volume = safe;

  engine.muted =
    safe <= 0;

  applyMasterVolume();
  persistVolumeState();

  notify();
}

export function applyAudioOutputState(
  volume: number,
  isMuted: boolean,
) {
  const safe =
    clampVolume(volume);

  if (
    safe > 0 &&
    engine.volume !== safe
  ) {
    engine.previousVolume =
      safe;
  }

  engine.volume = safe;

  engine.muted =
    isMuted || safe <= 0;

  applyMasterVolume();
  persistVolumeState();

  notify();
}

/* -------------------------------------------------------------------------- */
/* MUTE                                                                       */
/* -------------------------------------------------------------------------- */

export function setMute(
  muted: boolean,
) {
  engine.muted = muted;

  if (
    !muted &&
    engine.volume <= 0
  ) {
    engine.volume =
      engine.previousVolume >
        0
        ? engine.previousVolume
        : DEFAULT_VOLUME;
  }

  applyMasterVolume();
  persistVolumeState();

  notify();
}

export function toggleMute(
  currentVolume?: number,
): boolean {
  const isCurrentlyMuted =
    engine.muted ||
    outputGainFor(
      engine.volume,
      engine.muted,
    ) <= 0;

  if (isCurrentlyMuted) {
    const restored =
      Number.isFinite(
        currentVolume as number,
      ) &&
      (currentVolume as number) >
        0
        ? clampVolume(
            currentVolume as number,
          )
        : engine.volume > 0
          ? engine.volume
          : engine.previousVolume >
              0
            ? engine.previousVolume
            : DEFAULT_VOLUME;

    engine.volume = restored;
    engine.previousVolume =
      restored;
    engine.muted = false;

    applyMasterVolume();
    persistVolumeState();

    notify();

    return false;
  }

  engine.muted = true;

  applyMasterVolume();
  persistVolumeState();

  notify();

  return true;
}

/* -------------------------------------------------------------------------- */
/* EQ                                                                         */
/* -------------------------------------------------------------------------- */

export function applyEqPreset(
  preset: EqPreset,
) {
  const low = Number.isFinite(preset.low) ? clampGain(preset.low) : 0;
  const mid = Number.isFinite(preset.mid) ? clampGain(preset.mid) : 0;
  const high = Number.isFinite(preset.high) ? clampGain(preset.high) : 0;

  engine.eqPreset = { low, mid, high };

  // Map 3-band shelf/peaking preset cleanly onto the 10-band DSP chain so both stay in sync
  engine.eqBands = [
    low,
    low,
    Math.round(low * 0.6),
    Math.round(mid * 0.4),
    mid,
    mid,
    Math.round(mid * 0.6),
    Math.round(high * 0.5),
    high,
    high,
  ] as TenBandArray;

  applyAudioLabDsp();
  persistAudioLabState();

  notify();
}

export function setAudioLabBandGain(bandIndex: number, gainDb: number) {
  if (bandIndex < 0 || bandIndex >= 10) return;
  const safe = clampGain(gainDb);
  engine.eqBands[bandIndex] = safe;
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLabBands(gains: number[]) {
  if (!Array.isArray(gains)) return;
  for (let i = 0; i < 10; i++) {
    if (i < gains.length && Number.isFinite(gains[i])) {
      engine.eqBands[i] = clampGain(gains[i]);
    }
  }
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLabPreamp(gainDb: number) {
  engine.preampGainDb = clampPreamp(gainDb);
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLabEnabled(enabled: boolean) {
  engine.eqEnabled = Boolean(enabled);
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function resetAudioLabBands() {
  engine.eqBands = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  engine.eqBands20 = Array(20).fill(0);
  engine.preampGainDb = 0;
  engine.bassBoostDb = 0;
  engine.trebleBoostDb = 0;
  engine.vocalEnhanceDb = 0;
  engine.spatial3DEnabled = false;
  engine.stereoPan = 0;
  engine.volumeNormalization = false;
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLabEqMode(mode: EqBandMode) {
  engine.eqMode = mode === "20-band" ? "20-band" : "10-band";
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLab20BandGain(bandIndex: number, gainDb: number) {
  if (bandIndex < 0 || bandIndex >= 20) return;
  engine.eqBands20[bandIndex] = clampGain(gainDb);
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioLab20Bands(gains: number[]) {
  if (!Array.isArray(gains)) return;
  for (let i = 0; i < 20; i++) {
    if (i < gains.length && Number.isFinite(gains[i])) {
      engine.eqBands20[i] = clampGain(gains[i]);
    }
  }
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function setAudioStudioEffects(effects: Partial<AudioStudioEffects>) {
  if (effects.eqMode !== undefined) {
    engine.eqMode = effects.eqMode === "20-band" ? "20-band" : "10-band";
  }
  if (typeof effects.bassBoostDb === "number" && Number.isFinite(effects.bassBoostDb)) {
    engine.bassBoostDb = Math.max(0, Math.min(12, effects.bassBoostDb));
  }
  if (typeof effects.trebleBoostDb === "number" && Number.isFinite(effects.trebleBoostDb)) {
    engine.trebleBoostDb = Math.max(0, Math.min(12, effects.trebleBoostDb));
  }
  if (typeof effects.vocalEnhanceDb === "number" && Number.isFinite(effects.vocalEnhanceDb)) {
    engine.vocalEnhanceDb = Math.max(-6, Math.min(10, effects.vocalEnhanceDb));
  }
  if (typeof effects.spatial3DEnabled === "boolean") {
    engine.spatial3DEnabled = effects.spatial3DEnabled;
  }
  if (typeof effects.stereoPan === "number" && Number.isFinite(effects.stereoPan)) {
    engine.stereoPan = Math.max(-1, Math.min(1, effects.stereoPan));
  }
  if (typeof effects.volumeNormalization === "boolean") {
    engine.volumeNormalization = effects.volumeNormalization;
  }
  if (effects.preferredQuality === "auto" || effects.preferredQuality === "high" || effects.preferredQuality === "standard") {
    engine.preferredQuality = effects.preferredQuality;
  }
  applyAudioLabDsp();
  persistAudioLabState();
  notify();
}

export function getAudioLabStatus(): {
  available: boolean;
  active: boolean;
  enabled: boolean;
  contextState: AudioContextState | "unsupported" | null;
  usingFallback: boolean;
  reason?: string;
} {
  const context = engine.context;
  const isWebAudio = engine.webAudioAvailable && !!getAudioContextClass();

  if (!isWebAudio) {
    return {
      available: false,
      active: false,
      enabled: engine.eqEnabled,
      contextState: "unsupported",
      usingFallback: true,
      reason: "Web Audio API is not supported in this environment. Playing via standard audio output.",
    };
  }

  if (!engine.audio) {
    return {
      available: true,
      active: false,
      enabled: engine.eqEnabled,
      contextState: context?.state ?? null,
      usingFallback: false,
      reason: "No active audio stream loaded.",
    };
  }

  if (context?.state === "suspended") {
    return {
      available: true,
      active: false,
      enabled: engine.eqEnabled,
      contextState: "suspended",
      usingFallback: false,
      reason: "Audio graph is waiting for user gesture to unlock (browser autoplay policy).",
    };
  }

  if (!engine.initialized) {
    return {
      available: true,
      active: false,
      enabled: engine.eqEnabled,
      contextState: context?.state ?? null,
      usingFallback: true,
      reason: "Audio processing graph is initializing...",
    };
  }

  return {
    available: true,
    active: engine.eqEnabled,
    enabled: engine.eqEnabled,
    contextState: context?.state ?? null,
    usingFallback: false,
    reason: engine.eqEnabled ? undefined : "Equalizer DSP processing is currently bypassed.",
  };
}

/* -------------------------------------------------------------------------- */
/* CLEANUP                                                                    */
/* -------------------------------------------------------------------------- */

function disconnectGraph(
  closeContext = false,
) {
  try {
    engine.source?.disconnect();
  } catch {}

  try {
    engine.preamp?.disconnect();
  } catch {}

  if (engine.eqFilters) {
    for (const f of engine.eqFilters) {
      try {
        f.disconnect();
      } catch {}
    }
  }

  try { engine.bassBoostFilter?.disconnect(); } catch {}
  try { engine.vocalFilter?.disconnect(); } catch {}
  try { engine.trebleBoostFilter?.disconnect(); } catch {}
  try { engine.stereoPanner?.disconnect(); } catch {}
  try { engine.compressor?.disconnect(); } catch {}
  try { engine.spatialDryGain?.disconnect(); } catch {}
  try { engine.spatialWetGain?.disconnect(); } catch {}

  try {
    engine.lowShelf?.disconnect();
  } catch {}

  try {
    engine.peaking?.disconnect();
  } catch {}

  try {
    engine.highShelf?.disconnect();
  } catch {}

  try {
    engine.gain?.disconnect();
  } catch {}

  try {
    engine.analyser?.disconnect();
  } catch {}

  engine.source =
    null;

  engine.sourceOwner =
    null;

  engine.preamp =
    null;

  engine.eqFilters =
    [];

  engine.bassBoostFilter = null;
  engine.vocalFilter = null;
  engine.trebleBoostFilter = null;
  engine.stereoPanner = null;
  engine.compressor = null;
  engine.spatialDryGain = null;
  engine.spatialWetGain = null;

  engine.lowShelf =
    null;

  engine.peaking =
    null;

  engine.highShelf =
    null;

  engine.gain =
    null;

  engine.analyser =
    null;

  engine.initialized =
    false;

  /*
   * `engine.audio` must always remain usable: when the graph is torn down
   * the element volume is the only remaining output stage, so it is
   * refreshed here as well.
   */
  if (engine.audio) {
    try {
      engine.audio.volume = outputGainFor(
        engine.volume,
        engine.muted,
      );

      engine.audio.muted =
        engine.muted ||
        engine.volume <= 0;
    } catch {}
  }

  if (
    closeContext &&
    engine.context
  ) {
    try {
      void engine.context.close();
    } catch {}

    engine.context =
      null;
  }
}

/* -------------------------------------------------------------------------- */
/* CONTEXT RESUME (visibility / user gesture)                                */
/* -------------------------------------------------------------------------- */

let visibilityListenerInstalled = false;

function installVisibilityResume() {
  if (
    visibilityListenerInstalled ||
    typeof window === "undefined"
  ) {
    return;
  }

  visibilityListenerInstalled = true;

  const onVisibilityChange = () => {
    const context = engine.context;
    const audio = engine.audio;

    if (
      !context ||
      !audio
    ) {
      return;
    }

    /*
     * When the tab becomes visible again, the browser may have
     * suspended the AudioContext. Resume it and re-apply volume
     * so playback recovers without a page refresh.
     */
    if (
      document.visibilityState === "visible" &&
      context.state === "suspended"
    ) {
      void context
        .resume()
        .catch(() => {})
        .then(() => {
          applyMasterVolume();
        });
    }

    /*
     * When the tab is hidden, the browser may suspend the context.
     * We don't need to do anything special — when the tab becomes
     * visible again, the listener above will resume it.
     */
  };

  document.addEventListener(
    "visibilitychange",
    onVisibilityChange,
  );
}

export function resumeContextIfNeeded(): Promise<void> {
  const context = engine.context;

  if (!context) {
    return Promise.resolve();
  }

  if (context.state === "suspended") {
    try {
      return context
        .resume()
        .then(() => {
          applyMasterVolume();
        })
        .catch(() => {
          /* Swallow resume errors; play() will retry on next gesture. */
        });
    } catch {
      return Promise.resolve();
    }
  }

  return Promise.resolve();
}

/* -------------------------------------------------------------------------- */
/* DEBUG                                                                      */
/* -------------------------------------------------------------------------- */

export function getDebugState() {
  const audio =
    engine.audio;

  if (!audio) {
    return null;
  }

  const context =
    engine.context;

  return {
    src:
      audio.currentSrc ||
      audio.src ||
      null,

    loadedSource:
      engine.loadedSource,

    readyState:
      audio.readyState,

    networkState:
      audio.networkState,

    paused:
      audio.paused,

    ended:
      audio.ended,

    currentTime:
      audio.currentTime,

    duration:
      audio.duration,

    playbackRate:
      audio.playbackRate,

    muted:
      engine.muted ||
      audio.muted,

    volume:
      engine.volume,

    previousVolume:
      engine.previousVolume,

    elementVolume:
      audio.volume,

    contextState:
      context?.state ??
      null,

    contextSampleRate:
      context?.sampleRate ??
      null,

    hasSource:
      !!engine.source,

    hasGain:
      !!engine.gain,

    hasAnalyser:
      !!engine.analyser,

    hasEq:
      !!engine.lowShelf &&
      !!engine.peaking &&
      !!engine.highShelf,

    hasAudioLab: engine.eqFilters.length >= 10,
    audioLabEnabled: engine.eqEnabled,
    audioLabPreamp: engine.preampGainDb,
    audioLabBands: [...engine.eqBands],

    sourceOwnerMatches:
      engine.sourceOwner ===
        audio,

    initialized:
      engine.initialized,

    sourceChangeInProgress:
      engine.sourceChangeInProgress,

    outputGain:
      outputGainFor(
        engine.volume,
        engine.muted,
      ),

    gainNodeValue:
      engine.gain?.gain.value ??
      null,

    webAudioAvailable:
      engine.webAudioAvailable,

    destinationConnected:
      !!engine.analyser &&
      !!engine.context &&
      context?.state !==
        "closed",
  };
}

/* -------------------------------------------------------------------------- */
/* DESTROY                                                                    */
/* -------------------------------------------------------------------------- */

export function destroy() {
  if (engine.audio) {
    try {
      engine.audio.pause();
    } catch {}
  }

  disconnectGraph(true);

  /*
   * Volume/mute and Audio Lab settings are user preferences and must survive
   * a player unmount (a route change must never reset user settings).
   */
  const preservedVolume =
    engine.volume;

  const preservedMuted =
    engine.muted;

  const preservedPrevious =
    engine.previousVolume;

  const preservedEqEnabled =
    engine.eqEnabled;

  const preservedEqBands =
    [...engine.eqBands] as TenBandArray;

  const preservedPreamp =
    engine.preampGainDb;

  engine.audio = null;

  engine.loadedSource =
    "";

  engine.sourceChangeInProgress =
    false;

  engine.initialized =
    false;

  engine.initializationPromise =
    null;

  engine.webAudioFailureCount = 0;

  engine.volume =
    preservedVolume;

  engine.muted =
    preservedMuted;

  engine.previousVolume =
    preservedPrevious;

  engine.eqEnabled =
    preservedEqEnabled;

  engine.eqBands =
    preservedEqBands;

  engine.preampGainDb =
    preservedPreamp;

  persistVolumeState();
  persistAudioLabState();

  notify();
}

