"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Eye,
  Gauge,
  Loader2,
  Moon,
  RefreshCcw,
  Sun,
  Wind,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react";
import { useZonedTime } from "@/hooks/useZonedTime";
import { cn } from "@/lib/utils";

interface WeatherPanelProps {
  timezone: string | null | undefined;
  lat?: number | null;
  lon?: number | null;
  className?: string;
}

interface WeatherData {
  ok: true;
  city: string;
  country: string;
  timezone: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windUnit: string;
  visibility: number | null;
  uvIndex: number | null;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  weatherCode: number;
  condition: string;
  description: string;
  isDay: boolean;
  fetchedAt: string;
}

interface WeatherError {
  ok: false;
  error: string;
  retryable: boolean;
}

type FetchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; data: WeatherData }
  | { kind: "error"; message: string; retryable: boolean };

const REFRESH_INTERVAL_MS = 12 * 60 * 1000; // 12 minutes

function iconForCondition(condition: string, isDay: boolean): LucideIcon {
  const c = condition.toLowerCase();
  if (c.includes("thunder")) return CloudLightning;
  if (c.includes("heavy rain") || c.includes("rain shower")) return CloudRain;
  if (c.includes("drizzle") || c.includes("light rain") || c.includes("moderate rain")) return CloudDrizzle;
  if (c === "rain") return CloudRain;
  if (c.includes("snow")) return CloudSnow;
  if (c.includes("fog")) return CloudFog;
  if (c.includes("partly cloudy") || c.includes("mostly clear")) return isDay ? CloudSun : Moon;
  if (c.includes("cloudy") || c.includes("overcast")) return Cloud;
  if (c.includes("clear night")) return Moon;
  if (c.includes("clear") || c.includes("sunny")) return Sun;
  return CloudSun;
}

function renderWeatherIcon(condition: string, isDay: boolean, className?: string) {
  const Comp = iconForCondition(condition, isDay);
  return <Comp className={className} strokeWidth={1.5} aria-hidden />;
}

function aqiLabel(aqi: number): { label: string; color: string } {
  if (aqi <= 50) return { label: "Good", color: "text-emerald-300" };
  if (aqi <= 100) return { label: "Moderate", color: "text-yellow-300" };
  if (aqi <= 150) return { label: "Unhealthy for sensitive", color: "text-orange-300" };
  if (aqi <= 200) return { label: "Unhealthy", color: "text-rose-400" };
  if (aqi <= 300) return { label: "Very unhealthy", color: "text-rose-500" };
  return { label: "Hazardous", color: "text-fuchsia-400" };
}

function animationClass(condition: string, isDay: boolean): string {
  const c = condition.toLowerCase();
  if (c.includes("thunder")) return "tunex-anim-thunder";
  if (c.includes("heavy rain") || c.includes("rain")) return "tunex-anim-rain";
  if (c.includes("drizzle")) return "tunex-anim-drizzle";
  if (c.includes("snow")) return "tunex-anim-snow";
  if (c.includes("cloud")) return "tunex-anim-cloud";
  if (c.includes("fog")) return "tunex-anim-fog";
  if (!isDay) return "tunex-anim-night";
  return "tunex-anim-clear";
}

export function WeatherPanel({ timezone, lat, lon, className }: WeatherPanelProps) {
  const { zoned, ready } = useZonedTime(timezone, { enabled: true, tickIntervalMs: 1000 });
  const [state, setState] = useState<FetchState>({ kind: "idle" });
  const lastTzRef = useRef<string | null>(null);
  const lastLatRef = useRef<number | null | undefined>(null);
  const lastLonRef = useRef<number | null | undefined>(null);
  const inflight = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    if (inflight.current) inflight.current.abort();
    const controller = new AbortController();
    inflight.current = controller;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const url = new URL("/api/weather", window.location.origin);
      url.searchParams.set("tz", zoned.timezone);
      if (lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon)) {
        url.searchParams.set("lat", String(lat));
        url.searchParams.set("lon", String(lon));
      }
      const res = await fetch(url.toString(), { signal: controller.signal });
      const json: WeatherData | WeatherError = await res.json();
      if (!json.ok) {
        setState({ kind: "error", message: json.error, retryable: json.retryable });
        return;
      }
      setState({ kind: "ok", data: json });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setState({ kind: "error", message: "Network error", retryable: true });
    } finally {
      if (inflight.current === controller) inflight.current = null;
    }
  }, [ready, zoned.timezone, lat, lon]);

  // Fetch when timezone changes or when first ready.
  useEffect(() => {
    if (!ready) return;
    if (
      lastTzRef.current === zoned.timezone &&
      lastLatRef.current === lat &&
      lastLonRef.current === lon &&
      state.kind === "ok"
    ) {
      // Even on same tz/coords, refresh on the interval below
      return;
    }
    lastTzRef.current = zoned.timezone;
    lastLatRef.current = lat;
    lastLonRef.current = lon;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, zoned.timezone, lat, lon]);

  // Periodic refresh (12 min) — only when we already have a successful fetch.
  useEffect(() => {
    if (!ready) return;
    if (state.kind !== "ok") return;
    const id = setInterval(() => {
      void load();
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, zoned.timezone, state.kind]);

  // Cleanup on unmount
  useEffect(() => {
    return () => inflight.current?.abort();
  }, []);

  // Skeleton
  if (!ready || state.kind === "idle" || state.kind === "loading") {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-primary/20 bg-card/60 backdrop-blur-xl p-4 md:p-5",
          "min-h-[140px] flex items-center justify-center",
          className
        )}
        aria-busy
        aria-live="polite"
      >
        <div className="flex items-center gap-2 text-muted-text text-sm">
          <Loader2 className="size-4 animate-spin" />
          <span>Loading weather…</span>
        </div>
      </div>
    );
  }

  // Error
  if (state.kind === "error") {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-amber-500/30 bg-amber-500/5 backdrop-blur-xl p-4 md:p-5",
          "min-h-[140px]",
          className
        )}
        role="alert"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="size-5 text-amber-300 mt-0.5 shrink-0" aria-hidden />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-200">Weather unavailable</p>
            <p className="text-xs text-amber-200/80 mt-1">{state.message}</p>
            {state.retryable && (
              <button
                type="button"
                onClick={() => void load()}
                className="mt-2 inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/30 transition-colors"
              >
                <RefreshCcw className="size-3" />
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const data = state.data;
  const aqi = data.aqi !== null ? aqiLabel(data.aqi) : null;
  const anim = animationClass(data.condition, data.isDay);

  // Pre-compute the 4 stat cells (no conditional component creation in render).
  const fourthStat: StatProps = (() => {
    if (data.visibility !== null) {
      return { icon: Eye, label: "Visibility", value: `${data.visibility} km` };
    }
    if (data.uvIndex !== null) {
      return { icon: Sun, label: "UV index", value: `${data.uvIndex}` };
    }
    if (data.aqi !== null && aqi) {
      return { icon: Gauge, label: "AQI", value: `${data.aqi}`, hint: aqi.label, hintClass: aqi.color };
    }
    return { icon: Gauge, label: "Air", value: "—" };
  })();

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-primary/25 bg-card/60 backdrop-blur-xl p-4 md:p-5",
        anim,
        className
      )}
      aria-live="polite"
    >
      {/* Decorative corner gradient */}
      <div
        className="pointer-events-none absolute -top-12 -right-12 size-40 rounded-full blur-3xl opacity-40"
        style={{
          background: data.isDay
            ? "radial-gradient(circle, rgba(251,191,36,0.45), transparent 70%)"
            : "radial-gradient(circle, rgba(99,102,241,0.45), transparent 70%)",
        }}
        aria-hidden
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div
              className="absolute inset-0 rounded-full blur-md opacity-60"
              style={{
                background: data.isDay
                  ? "radial-gradient(circle, rgba(251,191,36,0.5), transparent 70%)"
                  : "radial-gradient(circle, rgba(99,102,241,0.5), transparent 70%)",
              }}
              aria-hidden
            />
            {renderWeatherIcon(
              data.condition,
              data.isDay,
              cn(
                "relative size-9 md:size-11",
                data.isDay ? "text-amber-300" : "text-indigo-200"
              )
            )}
          </div>
          <div className="min-w-0">
            <p className="text-3xl md:text-4xl font-bold leading-none tracking-tight text-primary-text">
              {data.temperature}°<span className="text-base md:text-lg text-muted-text font-medium">C</span>
            </p>
            <p className="text-xs md:text-sm text-secondary-text truncate">
              {data.description}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="shrink-0 p-1.5 rounded-md text-muted-text hover:text-primary-text hover:bg-primary/10 transition-colors"
          aria-label="Refresh weather"
          title="Refresh"
        >
          <RefreshCcw className="size-3.5" />
        </button>
      </div>

      <div className="relative mt-3 md:mt-4 grid grid-cols-2 gap-2 md:gap-3 text-xs md:text-sm">
        <Stat icon={Sun} label="Feels like" value={`${data.feelsLike}°C`} />
        <Stat icon={Droplets} label="Humidity" value={`${data.humidity}%`} />
        <Stat icon={Wind} label={`Wind (${data.windUnit})`} value={`${data.windSpeed}`} />
        <Stat {...fourthStat} />
        {data.uvIndex !== null && data.visibility !== null && (
          <Stat icon={Sun} label="UV index" value={`${data.uvIndex}`} />
        )}
        {data.uvIndex !== null && data.visibility === null && data.aqi === null && (
          <Stat icon={Sun} label="UV index" value={`${data.uvIndex}`} />
        )}
        {data.aqi !== null && aqi && (data.visibility !== null || data.uvIndex !== null) && (
          <Stat
            icon={Gauge}
            label="AQI"
            value={`${data.aqi}`}
            hint={aqi.label}
            hintClass={aqi.color}
          />
        )}
      </div>

      <p className="relative mt-2.5 text-[10px] md:text-xs text-muted-text/70 truncate">
        {data.city}, {data.country}
      </p>
    </div>
  );
}

interface StatProps {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  hintClass?: string;
}

function Stat({ icon: Icon, label, value, hint, hintClass }: StatProps) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-background/40 border border-primary/10 px-2.5 py-2">
      <Icon className="size-3.5 md:size-4 text-accent shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wider text-muted-text leading-none mb-0.5 truncate">
          {label}
        </p>
        <p className="text-xs md:text-sm font-semibold text-primary-text leading-none truncate">
          {value}
          {hint && <span className={cn("ml-1 text-[10px] font-normal", hintClass)}>· {hint}</span>}
        </p>
      </div>
    </div>
  );
}
