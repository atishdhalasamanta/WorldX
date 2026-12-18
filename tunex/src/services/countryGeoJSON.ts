const countryCache: Record<string, unknown> = {};

export function getCountryGeoJSON(countryName: string): unknown | null {
  if (countryCache[countryName]) {
    return countryCache[countryName];
  }
  return null;
}
