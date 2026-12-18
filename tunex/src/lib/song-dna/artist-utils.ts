/**
 * Universal client/server safe utility to split collaboration credits
 * on commas, ampersands, and standalone "and" while preserving
 * legitimate artist names that contain these characters.
 */
export function splitArtistCredits(artistString: string): string[] {
  if (!artistString || typeof artistString !== "string") {
    return [];
  }

  const trimmed = artistString.trim();
  if (!trimmed) {
    return [];
  }

  // Split on comma first (most common separator)
  const commaSplit = trimmed.split(/,\s*/).filter(Boolean);
  const result: string[] = [];

  for (const part of commaSplit) {
    // Check if this part contains ampersand or "and" that might be a collaboration separator
    const andSplit = part.split(/\s+&\s+|\s+and\s+/i);

    if (andSplit.length > 1) {
      result.push(...andSplit.map((s) => s.trim()).filter(Boolean));
    } else {
      result.push(part.trim());
    }
  }

  // Filter out empty strings and duplicates while preserving order
  const uniqueArtists = new Set<string>();
  const final: string[] = [];

  for (const artist of result) {
    if (artist && !uniqueArtists.has(artist)) {
      uniqueArtists.add(artist);
      final.push(artist);
    }
  }

  return final;
}
