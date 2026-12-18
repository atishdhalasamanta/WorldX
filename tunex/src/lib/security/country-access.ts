import { getClientIP, getGeoLocationFromIP } from "@/lib/ip-geolocation";

export const REGION_RESTRICTED = "REGION_RESTRICTED";

const BLOCKED_COUNTRIES = new Set(["PK", "BD"]);

export function isBlockedCountry(countryCode?: string | null): boolean {
  return BLOCKED_COUNTRIES.has(String(countryCode ?? "").trim().toUpperCase());
}

const countryCache = new Map<string, string | null>();

export async function getCountryFromRequest(request: Request): Promise<string | null> {
  const ip = await getClientIP(request);

  if (countryCache.has(ip)) {
    return countryCache.get(ip) ?? null;
  }

  const geo = await getGeoLocationFromIP(ip);
  const countryCode = geo?.country_code ?? null;

  countryCache.set(ip, countryCode);

  return countryCode;
}

export async function assertCountryAccess(request: Request): Promise<void> {
  const countryCode = await getCountryFromRequest(request);

  if (isBlockedCountry(countryCode)) {
    console.log("[country-access] Blocked request from country:", countryCode);
    throw new Error(REGION_RESTRICTED);
  }
}
