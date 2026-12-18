export const GENRES = [
  "Pop", "Rock", "Hip Hop", "Rap", "R&B", "Soul", "Jazz", "Blues",
  "Classical", "Country", "Folk", "Indie", "Alternative", "Metal", "Punk",
  "Reggae", "Ska", "Gospel", "Latin", "Electronic", "EDM", "House",
  "Deep House", "Tech House", "Progressive House", "Techno", "Trance",
  "Dubstep", "Drum & Bass", "Hardstyle", "Chillout", "Synthwave",
  "Vaporwave", "Electropop", "Dancehall", "Reggaeton", "Bachata", "Cumbia",
  "Afrobeats", "Amapiano", "Highlife", "Mandopop", "Cantopop", "Bhangra",
  "Ghazal", "Qawwali", "Bhajan", "Rabindra", "Sangeet", "Other",
];

export const MOVIE_GENRES = [
  "Action", "Adventure", "Animation", "Biography", "Comedy", "Crime",
  "Documentary", "Drama", "Family", "Fantasy", "Film Noir", "History",
  "Horror", "Musical", "Mystery", "Romance", "Sci-Fi", "Sport",
  "Thriller", "War", "Western", "Other",
];

export function getDisplayGenre(genre: string, customGenre?: string): string {
  if (genre === "Other" && customGenre?.trim()) {
    return customGenre.trim();
  }
  return genre;
}

export function isCustomGenre(genre: string): boolean {
  return genre === "Other";
}

export function getGenreOptions(includeOther = true): string[] {
  const base = [...GENRES];
  if (includeOther && !base.includes("Other")) {
    base.push("Other");
  }
  return base;
}

export function getMovieGenreOptions(includeOther = true): string[] {
  const base = [...MOVIE_GENRES];
  if (includeOther && !base.includes("Other")) {
    base.push("Other");
  }
  return base;
}