"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase/client";

export interface PlayerFeatureConfig {
  enabled: boolean;
}

export interface PlayerConfig {
  sleep_timer: PlayerFeatureConfig;
  connect_device: PlayerFeatureConfig;
  lyrics: PlayerFeatureConfig;
  download: PlayerFeatureConfig;
  queue: PlayerFeatureConfig;
  theater_mode: PlayerFeatureConfig;
  crossfade: PlayerFeatureConfig;
  waveform: PlayerFeatureConfig;
  smart_dj: PlayerFeatureConfig;
  radio: PlayerFeatureConfig;
  mood_radio: PlayerFeatureConfig;
  fusion: PlayerFeatureConfig;
  tunex_jam: PlayerFeatureConfig;
}

export interface SleepTimerConfig {
  enabled: boolean;
  available_durations: number[];
  allow_end_of_song: boolean;
  default_duration: number;
  default_mode: "minutes" | "end_of_track";
}

const DEFAULT_PLAYER_CONFIG: PlayerConfig = {
  sleep_timer: { enabled: true },
  connect_device: { enabled: true },
  lyrics: { enabled: true },
  download: { enabled: true },
  queue: { enabled: true },
  theater_mode: { enabled: true },
  crossfade: { enabled: true },
  waveform: { enabled: true },
  smart_dj: { enabled: true },
  radio: { enabled: true },
  mood_radio: { enabled: true },
  fusion: { enabled: true },
  tunex_jam: { enabled: true },
};

const DEFAULT_SLEEP_TIMER_CONFIG: SleepTimerConfig = {
  enabled: true,
  available_durations: [5, 10, 15, 30, 45, 60],
  allow_end_of_song: true,
  default_duration: 30,
  default_mode: "minutes",
};

export function usePlayerConfig() {
  const [playerConfig, setPlayerConfig] = useState<PlayerConfig>(DEFAULT_PLAYER_CONFIG);
  const [sleepTimerConfig, setSleepTimerConfig] = useState<SleepTimerConfig>(DEFAULT_SLEEP_TIMER_CONFIG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  const fetchConfig = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Both player settings are loaded together. The player never blocks on
      // configuration: the safe defaults above remain active while this runs.
      const { data: settingsData, error: settingsError } = await supabase
        .from("app_settings")
        .select("key, value")
        .in("key", ["player_features_config", "sleep_timer_config"]);

      if (settingsError) {
        console.warn("[usePlayerConfig] Error fetching player configuration:", settingsError);
      }

      const featuresData = settingsData?.find((setting) => setting.key === "player_features_config");
      const sleepData = settingsData?.find((setting) => setting.key === "sleep_timer_config");

      if (featuresData?.value && typeof featuresData.value === "object") {
        // Older rows do not contain newer feature flags. Merge rather than
        // accidentally disabling a feature when a migration rolls out.
        setPlayerConfig({
          ...DEFAULT_PLAYER_CONFIG,
          ...(featuresData.value as Partial<PlayerConfig>),
        });
      }

      if (sleepData?.value) {
        setSleepTimerConfig({
          ...DEFAULT_SLEEP_TIMER_CONFIG,
          ...(sleepData.value as Partial<SleepTimerConfig>),
        });
      }
    } catch (err) {
      console.error("[usePlayerConfig] Error fetching config:", err);
      setError("Failed to load player configuration");
      // Use defaults on error
      setPlayerConfig(DEFAULT_PLAYER_CONFIG);
      setSleepTimerConfig(DEFAULT_SLEEP_TIMER_CONFIG);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasLoaded.current) {
      hasLoaded.current = true;
      fetchConfig();
    }
  }, [fetchConfig]);

  useEffect(() => {
    const channel = supabase
      .channel("player-configuration")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        (payload) => {
          const key = (payload.new as { key?: string } | null)?.key ??
            (payload.old as { key?: string } | null)?.key;
          if (key === "player_features_config" || key === "sleep_timer_config") {
            void fetchConfig();
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchConfig]);

  const isFeatureEnabled = useCallback((feature: keyof PlayerConfig): boolean => {
    return playerConfig[feature]?.enabled ?? false;
  }, [playerConfig]);

  return {
    playerConfig,
    sleepTimerConfig,
    loading,
    error,
    isFeatureEnabled,
    refetch: fetchConfig,
  };
}
