/**
 * IP Geolocation Service
 * Fetches location information from IP addresses using multiple geolocation APIs with fallback
 */

export interface GeoLocationData {
  country: string;
  country_code: string;
  state: string;
  city: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isp: string;
}

/**
 * Reverse geocode coordinates to get location details (server-side)
 * Uses OpenStreetMap Nominatim API (free, no API key required)
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<{
  country: string | null;
  country_code: string | null;
  state: string | null;
  city: string | null;
  timezone: string | null;
} | null> {
  try {
    console.log("[ip-geolocation] Reverse geocoding coordinates:", latitude, longitude);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`,
      {
        headers: {
          'User-Agent': 'TuneX-Geolocation/1.0'
        },
        signal: controller.signal
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn('[ip-geolocation] Reverse geocoding failed with status:', response.status);
      return null;
    }

    const data = await response.json();

    if (data.error) {
      console.warn('[ip-geolocation] Reverse geocoding error:', data.error);
      return null;
    }

    const address = data.address || {};

    console.log('[ip-geolocation] Reverse geocoding success:', {
      country: address.country,
      state: address.state || address.region,
      city: address.city || address.town || address.village
    });

    return {
      country: address.country || null,
      country_code: address.country_code || null,
      state: address.state || address.region || null,
      city: address.city || address.town || address.village || null,
      timezone: data.timezone || null,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.warn('[ip-geolocation] Reverse geocoding timed out');
    } else {
      console.error('[ip-geolocation] Reverse geocoding error:', error);
    }
    return null;
  }
}

/**
 * Fetch geolocation data from IP address using ip-api.com (free, no API key required)
 */
async function getGeoLocationFromIPAPI(ipAddress: string): Promise<GeoLocationData | null> {
  try {
    console.log("[ip-geolocation] Trying ip-api.com for IP:", ipAddress);
    const response = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,country,countryCode,regionName,city,lat,lon,timezone,isp`);
    const data = await response.json();

    if (data.status === "fail") {
      console.warn("[ip-geolocation] ip-api.com failed for IP:", ipAddress, data.message);
      return null;
    }

    console.log("[ip-geolocation] ip-api.com success for IP:", ipAddress);
    return {
      country: data.country || null,
      country_code: data.countryCode || null,
      state: data.regionName || null,
      city: data.city || null,
      latitude: data.lat || null,
      longitude: data.lon || null,
      timezone: data.timezone || null,
      isp: data.isp || null,
    };
  } catch (error) {
    console.error("[ip-geolocation] ip-api.com error:", error);
    return null;
  }
}

/**
 * Fallback to ipapi.co (free tier, no API key required for basic usage)
 */
async function getGeoLocationFromIpapiCo(ipAddress: string): Promise<GeoLocationData | null> {
  try {
    console.log("[ip-geolocation] Trying ipapi.co fallback for IP:", ipAddress);
    const response = await fetch(`https://ipapi.co/${ipAddress}/json/`);
    const data = await response.json();

    if (data.error) {
      console.warn("[ip-geolocation] ipapi.co failed for IP:", ipAddress, data.reason);
      return null;
    }

    console.log("[ip-geolocation] ipapi.co success for IP:", ipAddress);
    return {
      country: data.country_name || null,
      country_code: data.country_code || null,
      state: data.region || null,
      city: data.city || null,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      timezone: data.timezone || null,
      isp: data.org || null,
    };
  } catch (error) {
    console.error("[ip-geolocation] ipapi.co error:", error);
    return null;
  }
}

/**
 * Fallback to ipwhois.app (free, no API key required)
 */
async function getGeoLocationFromIpwhois(ipAddress: string): Promise<GeoLocationData | null> {
  try {
    console.log("[ip-geolocation] Trying ipwhois.app fallback for IP:", ipAddress);
    const response = await fetch(`https://ipwhois.app/json/${ipAddress}`);
    const data = await response.json();

    if (data.success === false) {
      console.warn("[ip-geolocation] ipwhois.app failed for IP:", ipAddress, data.message);
      return null;
    }

    console.log("[ip-geolocation] ipwhois.app success for IP:", ipAddress);
    return {
      country: data.country || null,
      country_code: data.country_code || null,
      state: data.region || null,
      city: data.city || null,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      timezone: data.timezone?.name || null,
      isp: data.connection?.isp || null,
    };
  } catch (error) {
    console.error("[ip-geolocation] ipwhois.app error:", error);
    return null;
  }
}

/**
 * Resolve the server's public IP address by querying an external service.
 * Used when the incoming request IP is a private/localhost address so we can
 * still obtain an approximate geographic location for login tracking.
 */
export async function resolvePublicIP(): Promise<string | null> {
  const services = [
    'https://api.ipify.org?format=json',
    'https://icanhazip.com',
    'https://ifconfig.me/ip',
  ];

  for (const url of services) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'TuneX-Geolocation/1.0' } });
      clearTimeout(timeoutId);

      if (!response.ok) continue;

      const text = await response.text();
      const trimmed = text.trim();

      if (url.includes('ipify')) {
        try {
          const json = JSON.parse(trimmed);
          const ip = json.ip;
          if (ip && !isPrivateIP(ip)) return ip;
        } catch {
          continue;
        }
      } else {
        if (trimmed && !isPrivateIP(trimmed)) return trimmed;
      }
    } catch {
      continue;
    }
  }

  console.warn("[ip-geolocation] Could not resolve public IP");
  return null;
}

/**
 * Main function to get geolocation with multiple fallbacks.
 * For private/localhost IPs, resolves the public IP first before geolocating.
 */
export async function getGeoLocationFromIP(ipAddress: string): Promise<GeoLocationData | null> {
  let targetIP = ipAddress;

  if (isPrivateIP(ipAddress)) {
    console.log("[ip-geolocation] Private/localhost IP detected, resolving public IP:", ipAddress);
    const publicIP = await resolvePublicIP();
    if (!publicIP) {
      console.log("[ip-geolocation] Could not resolve public IP from private IP");
      return null;
    }
    targetIP = publicIP;
    console.log("[ip-geolocation] Resolved public IP:", targetIP);
  }

  // Try primary service first
  let location = await getGeoLocationFromIPAPI(targetIP);

  // Fallback to secondary service
  if (!location) {
    location = await getGeoLocationFromIpapiCo(targetIP);
  }

  // Fallback to tertiary service
  if (!location) {
    location = await getGeoLocationFromIpwhois(targetIP);
  }

  if (!location) {
    console.error("[ip-geolocation] All geolocation services failed for IP:", targetIP);
  }

  return location;
}

/**
 * Check if IP is a private/local IP
 */
function isPrivateIP(ip: string): boolean {
  if (!ip || ip === "unknown") return true;
  if (ip === "127.0.0.1" || ip === "::1" || ip === "localhost") return true;

  const parts = ip.split(".");
  if (parts.length !== 4) return false;

  const firstOctet = parseInt(parts[0], 10);
  const secondOctet = parseInt(parts[1], 10);

  // 10.0.0.0/8
  if (firstOctet === 10) return true;

  // 172.16.0.0/12
  if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) return true;

  // 192.168.0.0/16
  if (firstOctet === 192 && secondOctet === 168) return true;

  return false;
}

/**
 * Get client IP address from request headers.
 * Returns the raw IP (including private/localhost) so callers can decide
 * how to handle it. Use getGeoLocationFromIP for geolocation which handles
 * private IP resolution automatically.
 */
export async function getClientIP(req: Request): Promise<string> {
  const headers = req.headers;

  const ip =
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    headers.get("x-client-ip") ||
    "unknown";

  return ip;
}
