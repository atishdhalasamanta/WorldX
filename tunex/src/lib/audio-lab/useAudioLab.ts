"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import * as audioEngine from "@/lib/audioEngine";
import {
  AudioLabPresetKey,
  AudioLabProfile,
  AudioLabEngineStatus,
  AudioStudioEffects,
  EqBandMode,
  TenBandArray,
} from "@/types/audio-lab";
import {
  AUDIO_LAB_PRESETS,
  detectMatchingPreset,
} from "./presets";
import { validateProfileName, validateAudioLabProfile } from "./validation";
import { usePlayerStore } from "@/lib/playerStore";

const DEFAULT_PROFILES: AudioLabProfile[] = [];

function getStorageKey(userId?: string | null): string {
  return `tunex-audio-lab-profiles-v1-${userId || "guest"}`;
}

function loadLocalProfiles(userId?: string | null): AudioLabProfile[] {
  if (typeof window === "undefined") return DEFAULT_PROFILES;
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return DEFAULT_PROFILES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid: AudioLabProfile[] = [];
      for (const item of parsed) {
        const res = validateAudioLabProfile(item);
        if (res.isValid && res.sanitized) {
          valid.push(res.sanitized);
        }
      }
      return valid;
    }
  } catch {}
  return DEFAULT_PROFILES;
}

function saveLocalProfiles(profiles: AudioLabProfile[], userId?: string | null) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(profiles));
  } catch {}
}

export function useAudioLab() {
  const { user, isLoaded } = useUser();
  const userId = user?.id ?? null;

  // Read state directly from audioEngine
  const [bands, setBands] = useState<TenBandArray>(() => audioEngine.getAudioLabBands());
  const [bands20, setBands20] = useState<number[]>(() => audioEngine.getAudioLabBands20());
  const [effects, setEffects] = useState<AudioStudioEffects>(() => audioEngine.getAudioStudioEffects());
  const [preamp, setPreamp] = useState<number>(() => audioEngine.getAudioLabPreamp());
  const [enabled, setEnabled] = useState<boolean>(() => audioEngine.isAudioLabEnabled());
  const [engineStatus, setEngineStatus] = useState<AudioLabEngineStatus>(() => audioEngine.getAudioLabStatus());
  
  // Custom profiles
  const [profiles, setProfiles] = useState<AudioLabProfile[]>(() => loadLocalProfiles(userId));
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Preset detection
  const [currentPresetKey, setCurrentPresetKey] = useState<AudioLabPresetKey>(() => {
    return detectMatchingPreset(audioEngine.getAudioLabBands(), audioEngine.getAudioLabPreamp());
  });

  const isServerHydratedRef = useRef(false);

  // Sync state from audioEngine on changes
  const refreshEngineState = useCallback(() => {
    const b = audioEngine.getAudioLabBands();
    const b20 = audioEngine.getAudioLabBands20();
    const eff = audioEngine.getAudioStudioEffects();
    const p = audioEngine.getAudioLabPreamp();
    const en = audioEngine.isAudioLabEnabled();
    const stat = audioEngine.getAudioLabStatus();

    setBands([...b] as TenBandArray);
    setBands20([...b20]);
    setEffects(eff);
    setPreamp(p);
    setEnabled(en);
    setEngineStatus(stat);
    setCurrentPresetKey(detectMatchingPreset(b, p));
  }, []);

  useEffect(() => {
    const unsubscribe = audioEngine.onAudioEngineChange(refreshEngineState);
    return unsubscribe;
  }, [refreshEngineState]);

  // Load and sync server profiles when user is authenticated
  useEffect(() => {
    if (!isLoaded) return;

    if (!userId) {
      isServerHydratedRef.current = false;
      return;
    }

    let isMounted = true;
    async function syncFromServer() {
      const local = loadLocalProfiles(userId);
      setIsSyncing(true);
      try {
        const res = await fetch("/api/user/audio-lab", {
          method: "GET",
          credentials: "include",
        });

        if (!isMounted) return;

        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const serverProfiles: AudioLabProfile[] = json.data.profiles || [];
            
            // Merge local and server profiles by id (favoring server or latest)
            const map = new Map<string, AudioLabProfile>();
            for (const p of local) map.set(p.id, p);
            for (const p of serverProfiles) map.set(p.id, p);
            const merged = Array.from(map.values());

            setProfiles(merged);
            saveLocalProfiles(merged, userId);

            if (json.data.activeProfileId) {
              setActiveProfileId(json.data.activeProfileId);
            }
            isServerHydratedRef.current = true;
          }
        }
      } catch (err) {
        console.warn("[AudioLab] Server sync skipped (offline or network error):", err);
      } finally {
        if (isMounted) setIsSyncing(false);
      }
    }

    void syncFromServer();

    return () => {
      isMounted = false;
    };
  }, [userId, isLoaded]);

  // Persist profiles to server helper
  const persistProfilesToServer = useCallback(
    async (nextProfiles: AudioLabProfile[], nextActiveId: string | null) => {
      saveLocalProfiles(nextProfiles, userId);
      if (!userId) return;

      try {
        await fetch("/api/user/audio-lab", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            profiles: nextProfiles,
            activeProfileId: nextActiveId,
            enabled: audioEngine.isAudioLabEnabled(),
          }),
        });
      } catch (err) {
        console.warn("[AudioLab] Background sync failed:", err);
      }
    },
    [userId]
  );

  // Band change handler
  const setBandGain = useCallback((bandIndex: number, gainDb: number) => {
    audioEngine.setAudioLabBandGain(bandIndex, gainDb);
    const updated = audioEngine.getAudioLabBands();
    const currentPreamp = audioEngine.getAudioLabPreamp();
    const detected = detectMatchingPreset(updated, currentPreamp);
    setCurrentPresetKey(detected);
    setActiveProfileId(null);
    usePlayerStore.getState().setEqPreset(detected);
  }, []);

  // Preamp change handler
  const setPreampGain = useCallback((gainDb: number) => {
    audioEngine.setAudioLabPreamp(gainDb);
    const updated = audioEngine.getAudioLabBands();
    const detected = detectMatchingPreset(updated, gainDb);
    setCurrentPresetKey(detected);
    setActiveProfileId(null);
    usePlayerStore.getState().setEqPreset(detected);
  }, []);

  // Toggle DSP enabled / bypassed
  const setDspEnabled = useCallback((nextEnabled: boolean) => {
    audioEngine.setAudioLabEnabled(nextEnabled);
    setEnabled(nextEnabled);
    setEngineStatus(audioEngine.getAudioLabStatus());
  }, []);

  // Reset entire equalizer & studio DSP
  const resetAll = useCallback(() => {
    audioEngine.resetAudioLabBands();
    setCurrentPresetKey("balanced");
    setActiveProfileId(null);
    usePlayerStore.getState().setEqPreset("balanced");
    toast.success("Audio Studio reset to Balanced (0 dB)", {
      description: "Equalizer bands, preamp, tone shapers, 3D audio, and stereo controls restored.",
    });
  }, []);

  const setEqMode = useCallback((mode: EqBandMode) => {
    audioEngine.setAudioLabEqMode(mode);
  }, []);

  const setBand20Gain = useCallback((bandIndex: number, gainDb: number) => {
    audioEngine.setAudioLab20BandGain(bandIndex, gainDb);
    setCurrentPresetKey("custom");
    setActiveProfileId(null);
  }, []);

  const resetBand20 = useCallback((bandIndex: number) => {
    audioEngine.setAudioLab20BandGain(bandIndex, 0);
  }, []);

  const updateEffects = useCallback((partial: Partial<AudioStudioEffects>) => {
    audioEngine.setAudioStudioEffects(partial);
  }, []);

  // Reset single band
  const resetBand = useCallback((bandIndex: number) => {
    audioEngine.setAudioLabBandGain(bandIndex, 0);
    const updated = audioEngine.getAudioLabBands();
    const currentPreamp = audioEngine.getAudioLabPreamp();
    const detected = detectMatchingPreset(updated, currentPreamp);
    setCurrentPresetKey(detected);
    setActiveProfileId(null);
    usePlayerStore.getState().setEqPreset(detected);
  }, []);

  // Select Preset
  const selectPreset = useCallback((presetKey: AudioLabPresetKey) => {
    const preset = AUDIO_LAB_PRESETS[presetKey];
    if (!preset) return;

    if (presetKey !== "custom") {
      audioEngine.setAudioLabBands([...preset.bands]);
      audioEngine.setAudioLabPreamp(preset.preamp);
    }
    setCurrentPresetKey(presetKey);
    setActiveProfileId(null);
    usePlayerStore.getState().setEqPreset(presetKey);

    toast.info(`Preset applied: ${preset.name}`, {
      description: preset.description,
    });
  }, []);

  // Save Current Settings as Custom Profile
  const saveProfile = useCallback(
    (name: string): boolean => {
      const val = validateProfileName(name);
      if (!val.isValid || !val.sanitized) {
        toast.error("Invalid Profile Name", { description: val.error || "Please enter a valid name." });
        return false;
      }

      const currentBands = audioEngine.getAudioLabBands();
      const currentPreamp = audioEngine.getAudioLabPreamp();

      const newProfile: AudioLabProfile = {
        id: `profile_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: val.sanitized,
        bands: [...currentBands] as TenBandArray,
        preamp: currentPreamp,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const nextProfiles = [newProfile, ...profiles.slice(0, 24)];
      setProfiles(nextProfiles);
      setActiveProfileId(newProfile.id);
      setCurrentPresetKey("custom");
      void persistProfilesToServer(nextProfiles, newProfile.id);

      toast.success("Sound Profile Saved", {
        description: `Profile "${newProfile.name}" saved to your private sound profiles.`,
      });
      return true;
    },
    [profiles, persistProfilesToServer]
  );

  // Rename Profile
  const renameProfile = useCallback(
    (profileId: string, newName: string): boolean => {
      const val = validateProfileName(newName);
      if (!val.isValid || !val.sanitized) {
        toast.error("Invalid Profile Name", { description: val.error });
        return false;
      }

      const nextProfiles = profiles.map((p) => {
        if (p.id === profileId) {
          return { ...p, name: val.sanitized, updatedAt: new Date().toISOString() };
        }
        return p;
      });

      setProfiles(nextProfiles);
      void persistProfilesToServer(nextProfiles, activeProfileId);
      toast.success("Profile Renamed", { description: `Renamed to "${val.sanitized}".` });
      return true;
    },
    [profiles, activeProfileId, persistProfilesToServer]
  );

  // Delete Profile
  const deleteProfile = useCallback(
    (profileId: string) => {
      const target = profiles.find((p) => p.id === profileId);
      const nextProfiles = profiles.filter((p) => p.id !== profileId);
      const nextActiveId = activeProfileId === profileId ? null : activeProfileId;

      setProfiles(nextProfiles);
      if (activeProfileId === profileId) {
        setActiveProfileId(null);
      }
      void persistProfilesToServer(nextProfiles, nextActiveId);

      toast.info("Profile Deleted", {
        description: target ? `Profile "${target.name}" removed.` : "Profile removed.",
      });
    },
    [profiles, activeProfileId, persistProfilesToServer]
  );

  // Select / Apply Profile
  const selectProfile = useCallback((profile: AudioLabProfile) => {
    audioEngine.setAudioLabBands([...profile.bands]);
    audioEngine.setAudioLabPreamp(profile.preamp);
    setActiveProfileId(profile.id);
    setCurrentPresetKey("custom");
    usePlayerStore.getState().setEqPreset("custom");

    toast.success(`Profile Activated: ${profile.name}`, {
      description: "Loaded custom 10-band equalizer curve and preamp.",
    });
  }, []);

  return {
    bands,
    bands20,
    effects,
    preamp,
    enabled,
    engineStatus,
    currentPresetKey,
    profiles,
    activeProfileId,
    isSyncing,
    isAuthenticated: Boolean(userId),
    setBandGain,
    setBand20Gain,
    setEqMode,
    updateEffects,
    setPreampGain,
    setDspEnabled,
    selectPreset,
    resetAll,
    resetBand,
    resetBand20,
    saveProfile,
    renameProfile,
    deleteProfile,
    selectProfile,
  };
}
