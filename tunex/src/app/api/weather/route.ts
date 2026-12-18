import { NextRequest, NextResponse } from "next/server";
import { getLocationForTimezone, normalizeTimezone, isValidTimezone } from "@/lib/timezone";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface OpenMeteoCurrent {
  time: string;
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  weather_code: number;
  wind_speed_10m: number;
  visibility?: number;
  uv_index?: number;
  is_day: number;
}

interface OpenMeteoAirQuality {
  time: string;
  us_aqi?: number;
  pm2_5?: number;
  pm10?: number;
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent;
  current_units?: Record<string, string>;
}

interface OpenMeteoAirResponse {
  current?: OpenMeteoAirQuality;
}

// In-memory cache (per server process) to throttle Open-Meteo calls.
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
type CacheEntry = { data: WeatherResponse; ts: number };
const cache = new Map<string, CacheEntry>();

export interface WeatherResponse {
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

export interface WeatherError {
  ok: false;
  error: string;
  retryable: boolean;
}

// WMO weather code -> human label
function describeCode(code: number, isDay: boolean): { condition: string; description: string } {
  // Reference: https://open-meteo.com/en/docs
  if (code === 0) return { condition: isDay ? "Clear" : "Clear Night", description: isDay ? "Clear sky" : "Clear sky" };
  if (code === 1) return { condition: isDay ? "Mostly Clear" : "Mostly Clear", description: "Mainly clear" };
  if (code === 2) return { condition: "Partly Cloudy", description: "Partly cloudy" };
  if (code === 3) return { condition: "Cloudy", description: "Overcast" };
  if (code === 45 || code === 48) return { condition: "Fog", description: "Foggy" };
  if (code === 51 || code === 53 || code === 55) return { condition: "Drizzle", description: "Light drizzle" };
  if (code === 56 || code === 57) return { condition: "Drizzle", description: "Freezing drizzle" };
  if (code === 61) return { condition: "Rain", description: "Light rain" };
  if (code === 63) return { condition: "Rain", description: "Moderate rain" };
  if (code === 65) return { condition: "Heavy Rain", description: "Heavy rain" };
  if (code === 66 || code === 67) return { condition: "Rain", description: "Freezing rain" };
  if (code === 71) return { condition: "Snow", description: "Light snow" };
  if (code === 73) return { condition: "Snow", description: "Moderate snow" };
  if (code === 75) return { condition: "Snow", description: "Heavy snow" };
  if (code === 77) return { condition: "Snow", description: "Snow grains" };
  if (code === 80) return { condition: "Rain", description: "Rain showers" };
  if (code === 81) return { condition: "Rain", description: "Heavy rain showers" };
  if (code === 82) return { condition: "Heavy Rain", description: "Violent rain showers" };
  if (code === 85) return { condition: "Snow", description: "Snow showers" };
  if (code === 86) return { condition: "Snow", description: "Heavy snow showers" };
  if (code === 95) return { condition: "Thunderstorm", description: "Thunderstorm" };
  if (code === 96 || code === 99) return { condition: "Thunderstorm", description: "Thunderstorm with hail" };
  return { condition: "Unknown", description: "Unknown conditions" };
}

function err(reason: string, retryable = true): NextResponse<WeatherError> {
  return NextResponse.json({ ok: false, error: reason, retryable } satisfies WeatherError, { status: 200 });
}

export async function GET(req: NextRequest) {
  const tzParam = req.nextUrl.searchParams.get("tz") || "";
  const latParam = req.nextUrl.searchParams.get("lat");
  const lonParam = req.nextUrl.searchParams.get("lon");

  if (!tzParam || !isValidTimezone(tzParam)) {
    return err("Invalid or missing timezone", false);
  }

  const timezone = normalizeTimezone(tzParam);
  const location = getLocationForTimezone(timezone);

  // If caller didn't override lat/lon, use the location for this timezone.
  const lat = latParam !== null && latParam !== "" ? Number(latParam) : location.lat;
  const lon = lonParam !== null && lonParam !== "" ? Number(lonParam) : location.lon;

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) {
    return err("No coordinates available for this timezone", false);
  }

  const cacheKey = `${timezone}:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return NextResponse.json(cached.data, { headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=300" } });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set("current", "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,visibility,uv_index,is_day");
    url.searchParams.set("timezone", timezone);
    url.searchParams.set("wind_speed_unit", "kmh");
    url.searchParams.set("temperature_unit", "celsius");

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { "User-Agent": "TuneX/1.0" },
      // Allow Next.js to cache for 10 minutes
      next: { revalidate: 600 },
    });
    if (!res.ok) {
      return err(`Weather provider error (${res.status})`);
    }
    const json = (await res.json()) as OpenMeteoResponse;
    if (!json.current) {
      return err("Weather data unavailable");
    }

    // Air quality (best-effort, non-fatal)
    let aqi: number | null = null;
    let pm25: number | null = null;
    let pm10: number | null = null;
    try {
      const aqUrl = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
      aqUrl.searchParams.set("latitude", String(lat));
      aqUrl.searchParams.set("longitude", String(lon));
      aqUrl.searchParams.set("current", "us_aqi,pm2_5,pm10");
      aqUrl.searchParams.set("timezone", timezone);
      const aqRes = await fetch(aqUrl.toString(), {
        signal: controller.signal,
        headers: { "User-Agent": "TuneX/1.0" },
        next: { revalidate: 600 },
      });
      if (aqRes.ok) {
        const aqJson = (await aqRes.json()) as OpenMeteoAirResponse;
        if (aqJson.current) {
          aqi = typeof aqJson.current.us_aqi === "number" ? Math.round(aqJson.current.us_aqi) : null;
          pm25 = typeof aqJson.current.pm2_5 === "number" ? Math.round(aqJson.current.pm2_5 * 10) / 10 : null;
          pm10 = typeof aqJson.current.pm10 === "number" ? Math.round(aqJson.current.pm10 * 10) / 10 : null;
        }
      }
    } catch {
      // AQI is best-effort; ignore failures.
    }

    const cur = json.current;
    const isDay = cur.is_day === 1;
    const { condition, description } = describeCode(cur.weather_code, isDay);
    const visibilityM = typeof cur.visibility === "number" ? cur.visibility : null;

    const data: WeatherResponse = {
      ok: true,
      city: location.city,
      country: location.country,
      timezone,
      temperature: Math.round(cur.temperature_2m),
      feelsLike: Math.round(cur.apparent_temperature),
      humidity: Math.round(cur.relative_humidity_2m),
      windSpeed: Math.round(cur.wind_speed_10m),
      windUnit: "km/h",
      visibility: visibilityM !== null ? Math.round(visibilityM / 100) / 10 : null, // km
      uvIndex: typeof cur.uv_index === "number" ? Math.round(cur.uv_index * 10) / 10 : null,
      aqi,
      pm25,
      pm10,
      weatherCode: cur.weather_code,
      condition,
      description,
      isDay,
      fetchedAt: new Date().toISOString(),
    };

    cache.set(cacheKey, { data, ts: Date.now() });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=300" },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    if (message.toLowerCase().includes("abort")) {
      return err("Weather request timed out");
    }
    return err("Weather service unavailable");
  } finally {
    clearTimeout(timeout);
  }
}
