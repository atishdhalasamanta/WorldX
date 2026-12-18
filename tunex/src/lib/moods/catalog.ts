export interface MoodDefinition {
  id: string;
  name: string;
  tagline: string;
  description: string;
  accentGradient: string;
  borderClass: string;
  badgeClass: string;
  keywords: string[];
  genres: string[];
}

/**
 * TuneX 12 Canonical Mood Categories for manual mood-based discovery.
 * Strictly user-selected (no microphone/camera emotion inference).
 */
export const TUNEX_MOODS: readonly MoodDefinition[] = [
  {
    id: "happy",
    name: "Happy",
    tagline: "Uplifting & Radiant",
    description: "Bright melodies, feel-good grooves, and joyful anthems.",
    accentGradient: "from-cyan-500/20 via-indigo-500/15 to-sky-500/20",
    borderClass: "border-cyan-400/35 hover:border-cyan-300",
    badgeClass: "text-cyan-300 bg-cyan-500/15 border-cyan-500/30",
    keywords: ["happy", "joyful", "feel-good", "feel good", "uplifting", "bright", "smile"],
    genres: ["pop", "dance", "bollywood", "remix", "disco"],
  },
  {
    id: "sad",
    name: "Sad",
    tagline: "Reflective & Soulful",
    description: "Deep emotional ballads, heartbreak echoes, and acoustic solace.",
    accentGradient: "from-indigo-600/25 via-slate-700/20 to-blue-900/25",
    borderClass: "border-indigo-400/35 hover:border-indigo-300",
    badgeClass: "text-indigo-300 bg-indigo-500/15 border-indigo-500/30",
    keywords: ["sad", "heartbreak", "emotional", "melancholy", "pain", "tears"],
    genres: ["ballad", "sad", "sufi", "acoustic", "ghazal"],
  },
  {
    id: "romantic",
    name: "Romantic",
    tagline: "Love & Warmth",
    description: "Intimate duets, tender harmonies, and timeless love songs.",
    accentGradient: "from-violet-500/25 via-indigo-500/15 to-cyan-500/20",
    borderClass: "border-violet-400/35 hover:border-violet-300",
    badgeClass: "text-violet-300 bg-violet-500/15 border-violet-500/30",
    keywords: ["romantic", "love", "passionate", "heartfelt", "sufi", "wedding"],
    genres: ["romantic", "ballad", "sufi", "pop", "folk"],
  },
  {
    id: "energetic",
    name: "Energetic",
    tagline: "High Voltage",
    description: "Adrenaline-fueled beats, bold drops, and kinetic momentum.",
    accentGradient: "from-cyan-500/25 via-indigo-600/20 to-violet-600/25",
    borderClass: "border-cyan-400/40 hover:border-cyan-300",
    badgeClass: "text-cyan-200 bg-cyan-500/20 border-cyan-400/35",
    keywords: ["energetic", "powerful", "heroic", "anthemic", "action", "motivational"],
    genres: ["hip-hop", "electronic", "action", "dance", "rap"],
  },
  {
    id: "chill",
    name: "Chill",
    tagline: "Easy & Mellow",
    description: "Smooth textures, laid-back rhythms, and effortless calm.",
    accentGradient: "from-teal-500/20 via-cyan-600/15 to-indigo-700/20",
    borderClass: "border-teal-400/35 hover:border-teal-300",
    badgeClass: "text-teal-300 bg-teal-500/15 border-teal-500/30",
    keywords: ["chill", "mellow", "dreamy", "breeze", "smooth", "easy"],
    genres: ["chill", "indie", "ambient", "lo-fi", "pop"],
  },
  {
    id: "focus",
    name: "Focus",
    tagline: "Deep Flow State",
    description: "Clean instrumental clarity and steady sonic backdrops for study & work.",
    accentGradient: "from-indigo-500/25 via-blue-600/15 to-cyan-700/20",
    borderClass: "border-indigo-400/35 hover:border-indigo-300",
    badgeClass: "text-indigo-200 bg-indigo-500/15 border-indigo-500/30",
    keywords: ["focus", "reflective", "peaceful", "minimal", "calm", "instrumental"],
    genres: ["instrumental", "ambient", "soundtrack", "classical", "sufi"],
  },
  {
    id: "workout",
    name: "Workout",
    tagline: "Peak Drive",
    description: "Hard-hitting basslines and relentless tempo for training sessions.",
    accentGradient: "from-sky-500/25 via-indigo-600/20 to-cyan-500/25",
    borderClass: "border-sky-400/35 hover:border-sky-300",
    badgeClass: "text-sky-300 bg-sky-500/15 border-sky-500/30",
    keywords: ["workout", "energetic", "powerful", "motivational", "heroic", "pump"],
    genres: ["hip-hop", "electronic", "action", "rap", "dance"],
  },
  {
    id: "party",
    name: "Party",
    tagline: "Club & Dancefloor",
    description: "Floor-filling remixes, bhangra grooves, and late-night celebration.",
    accentGradient: "from-violet-500/25 via-cyan-500/20 to-indigo-600/25",
    borderClass: "border-violet-400/40 hover:border-cyan-300",
    badgeClass: "text-violet-200 bg-violet-500/20 border-violet-400/35",
    keywords: ["party", "dance", "club", "celebration", "bhangra", "disco"],
    genres: ["party", "dance", "disco", "remix", "bhangra", "electro"],
  },
  {
    id: "relax",
    name: "Relax",
    tagline: "Unwind & Breathe",
    description: "Serene acoustics, devotional stillness, and restorative soundscapes.",
    accentGradient: "from-emerald-500/20 via-teal-600/15 to-cyan-700/20",
    borderClass: "border-emerald-400/30 hover:border-emerald-300",
    badgeClass: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
    keywords: ["relax", "peaceful", "spiritual", "soulful", "serene", "devotional"],
    genres: ["devotional", "sufi", "acoustic", "ambient", "folk"],
  },
  {
    id: "travel",
    name: "Travel",
    tagline: "Open Highway",
    description: "Expansive road-trip anthems, folk fusion, and horizon melodies.",
    accentGradient: "from-cyan-500/20 via-emerald-500/15 to-indigo-600/20",
    borderClass: "border-cyan-400/35 hover:border-emerald-300",
    badgeClass: "text-cyan-300 bg-cyan-500/15 border-cyan-500/30",
    keywords: ["travel", "hopeful", "road", "journey", "folk", "discovery"],
    genres: ["folk", "indie", "pop", "fusion", "melodic"],
  },
  {
    id: "sleep",
    name: "Sleep",
    tagline: "Midnight Drift",
    description: "Soft nocturnal harmonies and quiet rhythms for winding down.",
    accentGradient: "from-slate-800/40 via-indigo-900/30 to-cyan-950/30",
    borderClass: "border-indigo-500/30 hover:border-indigo-400",
    badgeClass: "text-indigo-200 bg-indigo-900/40 border-indigo-500/30",
    keywords: ["sleep", "dreamy", "peaceful", "quiet", "night", "soft"],
    genres: ["ballad", "ambient", "sufi", "acoustic", "devotional"],
  },
  {
    id: "nostalgic",
    name: "Nostalgic",
    tagline: "Retro Echoes",
    description: "Golden-era classics, retro remixes, and timeless memories.",
    accentGradient: "from-indigo-500/25 via-violet-600/20 to-cyan-500/15",
    borderClass: "border-indigo-400/35 hover:border-violet-300",
    badgeClass: "text-violet-200 bg-indigo-500/20 border-indigo-400/35",
    keywords: ["nostalgic", "retro", "classic", "memory", "disco", "vintage"],
    genres: ["retro", "disco", "classic", "folk", "remix"],
  },
] as const;

export function findMoodDefinition(moodIdOrName: string): MoodDefinition | undefined {
  const clean = moodIdOrName.trim().toLowerCase();
  return TUNEX_MOODS.find(
    (m) => m.id === clean || m.name.toLowerCase() === clean
  );
}

export function songMatchesMood(
  song: { mood?: string | null; genre?: string | null; title?: string | null },
  moodDef: MoodDefinition
): number {
  const moodText = (song.mood || "").toLowerCase();
  const genreText = (song.genre || "").toLowerCase();
  const titleText = (song.title || "").toLowerCase();

  let score = 0;
  if (moodText.includes(moodDef.id) || moodText.includes(moodDef.name.toLowerCase())) {
    score += 10;
  }
  for (const kw of moodDef.keywords) {
    if (moodText.includes(kw)) score += 5;
    if (titleText.includes(kw)) score += 2;
  }
  for (const g of moodDef.genres) {
    if (genreText.includes(g)) score += 4;
  }
  return score;
}
