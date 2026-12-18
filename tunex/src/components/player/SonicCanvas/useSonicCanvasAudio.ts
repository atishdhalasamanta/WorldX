"use client";

import { useEffect, useRef, useState } from "react";
import * as audioEngine from "@/lib/audioEngine";
import type { SonicCanvasAudioMetrics } from "./types";

interface UseSonicCanvasAudioOptions {
  isPlaying: boolean;
  isActive: boolean;
  sensitivity?: number;
}

export function useSonicCanvasAudio({
  isPlaying,
  isActive,
  sensitivity = 1.0,
}: UseSonicCanvasAudioOptions) {
  const analyserRef = useRef<AnalyserNode | null>(null);
  const [isAudioReal, setIsAudioReal] = useState<boolean>(false);
  const [isFallbackActive, setIsFallbackActive] = useState<boolean>(false);

  // Reusable data arrays
  const freqBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(128));
  const timeBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(128));

  // Current metrics ref for 60fps canvas access without React re-renders
  const metricsRef = useRef<SonicCanvasAudioMetrics>({
    frequencyData: new Uint8Array(128),
    timeDomainData: new Uint8Array(128),
    bassEnergy: 0,
    midEnergy: 0,
    trebleEnergy: 0,
    overallEnergy: 0,
    isRealAudio: false,
    isFallback: false,
  });

  // Track signal status changes to avoid excessive React state updates
  const lastSignalStateRef = useRef<boolean | null>(null);

  // Subscribe to audio engine changes
  useEffect(() => {
    const updateAnalyser = () => {
      const node = audioEngine.getAnalyserNode();
      if (node) {
        // Set optimal FFT configuration for music visualization
        try {
          node.fftSize = 256;
          node.smoothingTimeConstant = 0.8;
          node.minDecibels = -90;
          node.maxDecibels = -10;
        } catch {
          // Ignore if already set
        }

        analyserRef.current = node;
        if (freqBufferRef.current.length !== node.frequencyBinCount) {
          freqBufferRef.current = new Uint8Array(node.frequencyBinCount);
          timeBufferRef.current = new Uint8Array(node.frequencyBinCount);
        }
      } else {
        analyserRef.current = null;
      }
    };

    updateAnalyser();
    const unsubscribe = audioEngine.onAudioEngineChange(updateAnalyser);
    return unsubscribe;
  }, []);

  // Ensure AudioContext is resumed when Sonic Canvas opens
  useEffect(() => {
    if (isActive) {
      void audioEngine.resumeContextIfNeeded();
    }
  }, [isActive]);

  // Frame tick update function called by canvas render loop
  const updateMetrics = (timestamp: number, currentPlayTime = 0): SonicCanvasAudioMetrics => {
    const analyser = analyserRef.current;
    const freq = freqBufferRef.current;
    const time = timeBufferRef.current;
    const active = isPlaying && isActive;

    let isReal = false;
    let overallEnergy = 0;
    let bassEnergy = 0;
    let midEnergy = 0;
    let trebleEnergy = 0;

    if (analyser && active) {
      try {
        analyser.getByteFrequencyData(freq);
        analyser.getByteTimeDomainData(time);

        // Calculate sum to determine if we have real non-zero audio samples
        let sum = 0;
        const len = freq.length;
        for (let i = 0; i < len; i++) {
          sum += freq[i];
        }

        const avg = sum / len;
        // Check threshold for genuine audio output
        if (avg > 1.5) {
          isReal = true;
          overallEnergy = Math.min(1, (avg / 160) * sensitivity);

          // Bass band (lower 20% bins)
          const bassBins = Math.max(1, Math.floor(len * 0.2));
          let bassSum = 0;
          for (let i = 0; i < bassBins; i++) {
            bassSum += freq[i];
          }
          bassEnergy = Math.min(1, (bassSum / bassBins / 180) * sensitivity);

          // Mid band (20% to 65% bins)
          const midEnd = Math.floor(len * 0.65);
          let midSum = 0;
          for (let i = bassBins; i < midEnd; i++) {
            midSum += freq[i];
          }
          midEnergy = Math.min(1, (midSum / (midEnd - bassBins) / 160) * sensitivity);

          // Treble band (65% to 100% bins)
          let trebleSum = 0;
          for (let i = midEnd; i < len; i++) {
            trebleSum += freq[i];
          }
          trebleEnergy = Math.min(1, (trebleSum / (len - midEnd) / 140) * sensitivity);
        }
      } catch (err) {
        console.warn("[SonicCanvas] Analyser read exception:", err);
      }
    }

    // If real audio is not available or outputting 0 (due to silence, CORS, or suspended context)
    // generate an organic, harmonic synthetic rhythm based on song playback time
    const isFallback = !isReal && active;

    if (isFallback) {
      const t = currentPlayTime > 0 ? currentPlayTime : timestamp * 0.001;
      const bpm = 120; // 2 beats per second baseline
      const beatProgress = (t * (bpm / 60)) % 1;
      const kickPulse = Math.pow(1 - beatProgress, 3); // Sharp punch with decay

      const harmonicWave1 = Math.sin(t * 3.5) * 0.5 + 0.5;
      const harmonicWave2 = Math.cos(t * 2.1) * 0.5 + 0.5;
      const harmonicWave3 = Math.sin(t * 5.2 + 1.2) * 0.5 + 0.5;

      bassEnergy = Math.min(1, (kickPulse * 0.8 + harmonicWave1 * 0.2) * sensitivity);
      midEnergy = Math.min(1, (harmonicWave2 * 0.7 + kickPulse * 0.3) * sensitivity);
      trebleEnergy = Math.min(1, (harmonicWave3 * 0.6 + harmonicWave1 * 0.4) * sensitivity);
      overallEnergy = (bassEnergy * 0.5 + midEnergy * 0.3 + trebleEnergy * 0.2);

      // Populate synthetic frequency bins with natural harmonic slope
      const len = freq.length;
      for (let i = 0; i < len; i++) {
        const normalizedIndex = i / len;
        const decaySlope = Math.pow(1 - normalizedIndex, 0.7);
        const flutter = Math.sin(t * 8 + i * 0.4) * 15;
        const binValue = Math.min(
          255,
          Math.max(
            8,
            (bassEnergy * 200 * decaySlope + flutter + midEnergy * 60)
          )
        );
        freq[i] = Math.round(binValue);
        // Time domain wave (sine)
        time[i] = Math.round(128 + Math.sin(i * 0.2 + t * 6) * overallEnergy * 60);
      }
    } else if (!active) {
      // Idle state
      freq.fill(0);
      time.fill(128);
    }

    // Update state flags if signal changed (throttled to avoid re-renders)
    if (lastSignalStateRef.current !== isReal) {
      lastSignalStateRef.current = isReal;
      setIsAudioReal(isReal);
      setIsFallbackActive(isFallback);
    }

    const currentMetrics: SonicCanvasAudioMetrics = {
      frequencyData: freq,
      timeDomainData: time,
      bassEnergy,
      midEnergy,
      trebleEnergy,
      overallEnergy,
      isRealAudio: isReal,
      isFallback,
    };

    metricsRef.current = currentMetrics;
    return currentMetrics;
  };

  return {
    metricsRef,
    updateMetrics,
    isAudioReal,
    isFallbackActive,
  };
}
