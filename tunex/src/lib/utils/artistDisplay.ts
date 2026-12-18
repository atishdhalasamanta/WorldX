export interface ArtistDisplay {
  id: string;
  name: string;
  slug?: string;
}

/**
 * Formats artist names for display.
 * - 1 artist: "Arijit Singh"
 * - 2 artists: "Arijit Singh, Shreya Ghoshal"
 * - 3+ artists: "Arijit Singh, Shreya Ghoshal + 2 more"
 */
export function formatArtistNames(artists: ArtistDisplay[], maxDisplay = 2): string {
  if (!artists || artists.length === 0) return "Unknown Artist";
  
  if (artists.length === 1) {
    return artists[0].name;
  }
  
  if (artists.length <= maxDisplay) {
    return artists.map(a => a.name).join(", ");
  }
  
  const displayed = artists.slice(0, maxDisplay).map(a => a.name).join(", ");
  const remaining = artists.length - maxDisplay;
  return `${displayed} + ${remaining} more`;
}
