import type { Song } from "@/lib/playerStore";
import { splitArtistCredits } from "./artist-utils";
import type {
  ConnectionDimension,
  DimensionScore,
  SongDnaScore,
  SongWithDna,
} from "./types";

/**
 * Normalizes a string for robust case-insensitive comparison.
 */
function clean(str?: string | null): string {
  if (!str || typeof str !== "string") return "";
  return str.trim().toLowerCase();
}

/**
 * Extracts a 4-digit release year from date strings or timestamps.
 */
function extractYear(dateValue?: string | number | null): number | null {
  if (!dateValue) return null;
  const str = String(dateValue);
  const match = str.match(/\b(19\d\d|20\d\d)\b/);
  if (match) return parseInt(match[1], 10);
  return null;
}

/**
 * Related genre taxonomy clusters for intelligent cross-genre kinship.
 */
const GENRE_CLUSTERS: Record<string, string[]> = {
  pop: ["indie pop", "synthpop", "dance pop", "electropop", "k-pop", "bollywood"],
  rock: ["indie rock", "alternative", "hard rock", "punk", "metal", "grunge"],
  hiphop: ["rap", "trap", "boom bap", "desi hip hop", "r&b", "urban"],
  electronic: ["edm", "house", "techno", "synthwave", "dance", "ambient", "trance"],
  classical: ["orchestral", "soundtrack", "instrumental", "acoustic", "devotional"],
  romantic: ["soul", "acoustic", "bollywood romantic", "ballad", "lo-fi"],
  folk: ["indie folk", "acoustic", "punjabi folk", "sufi", "traditional"],
};

function areGenresRelated(g1: string, g2: string): boolean {
  if (!g1 || !g2) return false;
  const n1 = clean(g1);
  const n2 = clean(g2);
  if (n1 === n2) return true;
  if (n1.includes(n2) || n2.includes(n1)) return true;

  for (const [key, cluster] of Object.entries(GENRE_CLUSTERS)) {
    const inCluster1 = n1 === key || cluster.some((c) => n1.includes(c));
    const inCluster2 = n2 === key || cluster.some((c) => n2.includes(c));
    if (inCluster1 && inCluster2) return true;
  }
  return false;
}

/**
 * Computes a weighted, transparent similarity score between a source song and a candidate song.
 */
export function calculateSongDnaScore(
  source: Song,
  candidate: Song
): SongDnaScore {
  // 1. ARTIST KINSHIP (Max: 35)
  const sourceArtists = splitArtistCredits(source.artist || "");
  const candidateArtists = splitArtistCredits(candidate.artist || "");
  const cleanSourceArtists = sourceArtists.map(clean);
  const cleanCandidateArtists = candidateArtists.map(clean);

  const matchedArtistNames = cleanCandidateArtists.filter((a) =>
    cleanSourceArtists.some((sa) => sa === a || sa.includes(a) || a.includes(sa))
  );

  let artistScore = 0;
  let artistReason = "Different artists";

  if (
    clean(source.artist) === clean(candidate.artist) &&
    clean(source.artist).length > 0
  ) {
    artistScore = 35;
    artistReason = `Primary artist match (${source.artist})`;
  } else if (matchedArtistNames.length > 0) {
    const ratio = matchedArtistNames.length / Math.max(1, sourceArtists.length);
    artistScore = Math.min(35, Math.round(20 + ratio * 15));
    artistReason = `Shared collaboration: ${matchedArtistNames.join(", ")}`;
  } else if (
    source.artist_id &&
    candidate.artist_id &&
    String(source.artist_id) === String(candidate.artist_id)
  ) {
    artistScore = 35;
    artistReason = "Catalog primary artist ID link";
  }

  const artistDim: DimensionScore = {
    score: artistScore,
    maxScore: 35,
    percentage: Math.round((artistScore / 35) * 100),
    matchedValues: matchedArtistNames,
    reason: artistReason,
  };

  // 2. GENRE ALIGNMENT (Max: 25)
  const sGenre = clean(source.genre);
  const cGenre = clean(candidate.genre);
  let genreScore = 0;
  let genreReason = "Different genres";

  if (sGenre && cGenre && sGenre === cGenre) {
    genreScore = 25;
    genreReason = `Exact genre kinship (${source.genre})`;
  } else if (sGenre && cGenre && areGenresRelated(sGenre, cGenre)) {
    genreScore = 15;
    genreReason = `Related genre cluster (${source.genre} ~ ${candidate.genre})`;
  }

  const genreDim: DimensionScore = {
    score: genreScore,
    maxScore: 25,
    percentage: Math.round((genreScore / 25) * 100),
    matchedValues: sGenre && cGenre && genreScore > 0 ? [candidate.genre || ""] : [],
    reason: genreReason,
  };

  // 3. LANGUAGE & REGION (Max: 15)
  const sLang = clean(source.language);
  const cLang = clean(candidate.language);
  let langScore = 0;
  let langReason = "Different linguistic origin";

  if (sLang && cLang && sLang === cLang) {
    langScore = 15;
    langReason = `Shared language (${source.language})`;
  } else if (!sLang || !cLang) {
    langReason = "Language unspecified";
  }

  const langDim: DimensionScore = {
    score: langScore,
    maxScore: 15,
    percentage: Math.round((langScore / 15) * 100),
    matchedValues: sLang && cLang && langScore > 0 ? [candidate.language || ""] : [],
    reason: langReason,
  };

  // 4. PROJECT / SOUNDTRACK / ALBUM (Max: 15)
  let projectScore = 0;
  let projectReason = "Independent release";
  const matchedProject: string[] = [];

  const sMovie = clean(source.movie_name);
  const cMovie = clean(candidate.movie_name);
  const sAlbum = clean(source.album);
  const cAlbum = clean(candidate.album);

  if (
    (source.movie_id && candidate.movie_id && String(source.movie_id) === String(candidate.movie_id)) ||
    (sMovie && cMovie && sMovie === cMovie)
  ) {
    projectScore = 15;
    projectReason = `Same cinema soundtrack (${source.movie_name || "OST"})`;
    matchedProject.push(source.movie_name || "Movie Soundtrack");
  } else if (
    (source.album_id && candidate.album_id && String(source.album_id) === String(candidate.album_id)) ||
    (sAlbum && cAlbum && sAlbum === cAlbum)
  ) {
    projectScore = 15;
    projectReason = `Same studio album (${source.album})`;
    matchedProject.push(source.album || "Studio Album");
  }

  const projectDim: DimensionScore = {
    score: projectScore,
    maxScore: 15,
    percentage: Math.round((projectScore / 15) * 100),
    matchedValues: matchedProject,
    reason: projectReason,
  };

  // 5. MOOD & ATMOSPHERE (Max: 10)
  const sMood = clean(source.mood);
  const cMood = clean(candidate.mood);
  let moodScore = 0;
  let moodReason = "Distinct atmospheric vibe";

  if (sMood && cMood && sMood === cMood) {
    moodScore = 10;
    moodReason = `Harmonious mood (${source.mood})`;
  }

  const moodDim: DimensionScore = {
    score: moodScore,
    maxScore: 10,
    percentage: Math.round((moodScore / 10) * 100),
    matchedValues: sMood && cMood && moodScore > 0 ? [candidate.mood || ""] : [],
    reason: moodReason,
  };

  // 6. ERA / RELEASE TIME (Max: 5)
  const sYear = extractYear(source.release_date || (source.created_at as string));
  const cYear = extractYear(candidate.release_date || (candidate.created_at as string));
  let eraScore = 0;
  let eraReason = "Different musical period";

  if (sYear && cYear) {
    const diff = Math.abs(sYear - cYear);
    if (diff <= 2) {
      eraScore = 5;
      eraReason = `Contemporary release (${sYear} ~ ${cYear})`;
    } else if (diff <= 5) {
      eraScore = 3;
      eraReason = `Same musical era (±${diff} years)`;
    }
  }

  const eraDim: DimensionScore = {
    score: eraScore,
    maxScore: 5,
    percentage: Math.round((eraScore / 5) * 100),
    matchedValues: sYear && cYear && eraScore > 0 ? [`${cYear}`] : [],
    reason: eraReason,
  };

  // COMPUTE OVERALL SCORE (Normalized out of 100%)
  const totalRaw =
    artistScore + genreScore + langScore + projectScore + moodScore + eraScore;
  const overallScore = Math.min(100, Math.round((totalRaw / 105) * 100));

  // Determine Primary Connection Dimension
  let primaryConnection: ConnectionDimension = "genre";
  let primaryExplanation = "Musical compatibility";

  if (projectScore >= 15) {
    primaryConnection = "project";
    primaryExplanation = projectReason;
  } else if (artistScore >= 20) {
    primaryConnection = "artist";
    primaryExplanation = artistReason;
  } else if (genreScore >= 20) {
    primaryConnection = "genre";
    primaryExplanation = genreReason;
  } else if (langScore >= 15 && moodScore >= 10) {
    primaryConnection = "language";
    primaryExplanation = `${langReason} with ${moodReason.toLowerCase()}`;
  } else if (moodScore >= 10) {
    primaryConnection = "mood";
    primaryExplanation = moodReason;
  } else {
    primaryConnection = "genre";
    primaryExplanation = genreReason;
  }

  // DETECT SERENDIPITY (Discover Something Different)
  // Moderate similarity (25-55%), but has cross-genre or cross-cultural divergence while having an anchor (artist or mood or project)
  const hasAnchor = artistScore > 0 || projectScore > 0 || moodScore > 0;
  const hasDivergence = genreScore < 15 || langScore === 0;
  const isSerendipitous =
    overallScore >= 25 && overallScore <= 58 && hasAnchor && hasDivergence;

  let serendipityBridge: string | undefined;
  if (isSerendipitous) {
    if (artistScore > 0 && genreScore < 15) {
      serendipityBridge = `Acoustic departure: Shared artist (${candidate.artist}) exploring a distinct genre (${candidate.genre || "Alternative"})`;
    } else if (moodScore > 0 && (genreScore < 15 || langScore === 0)) {
      serendipityBridge = `Cross-genre mood mirror: Shares the '${source.mood || "vibrant"}' atmosphere in a distinct musical space`;
    } else {
      serendipityBridge = "Curated horizon: Harmonic bridge connecting adjacent sonic worlds";
    }
  }

  // Visual Badge & Styling
  let badgeLabel = "Kinship";
  let badgeColor = "border-cyan-500/40 text-cyan-300 bg-cyan-950/30";

  if (overallScore >= 80) {
    badgeLabel = "Direct DNA";
    badgeColor = "border-cyan-400 text-cyan-200 bg-cyan-500/20 shadow-[0_0_12px_rgba(6,182,212,0.3)]";
  } else if (projectScore >= 15) {
    badgeLabel = "Soundtrack Kin";
    badgeColor = "border-fuchsia-400 text-fuchsia-200 bg-fuchsia-500/20 shadow-[0_0_12px_rgba(217,70,239,0.3)]";
  } else if (artistScore >= 20) {
    badgeLabel = "Artist Overlap";
    badgeColor = "border-violet-400 text-violet-200 bg-violet-500/20 shadow-[0_0_12px_rgba(139,92,246,0.3)]";
  } else if (isSerendipitous) {
    badgeLabel = "Serendipity";
    badgeColor = "border-amber-400 text-amber-200 bg-amber-500/20 shadow-[0_0_12px_rgba(245,158,11,0.3)]";
  } else if (genreScore >= 15) {
    badgeLabel = "Genre Alignment";
    badgeColor = "border-blue-400 text-blue-200 bg-blue-500/20";
  }

  return {
    overallScore,
    dimensions: {
      artist: artistDim,
      genre: genreDim,
      language: langDim,
      project: projectDim,
      mood: moodDim,
      era: eraDim,
    },
    primaryConnection,
    primaryExplanation,
    isSerendipitous,
    serendipityBridge,
    badgeLabel,
    badgeColor,
  };
}

/**
 * Ranks all candidate tracks against the source song and segments them into the 4 discovery categories.
 */
export function analyzeCatalogueDna(
  sourceSong: Song,
  candidateSongs: Song[]
): {
  closestMatches: SongWithDna[];
  artistKinship: SongWithDna[];
  genreAndLanguageKinship: SongWithDna[];
  serendipityMatches: SongWithDna[];
  allScored: SongWithDna[];
} {
  const scoredList: SongWithDna[] = [];

  for (const candidate of candidateSongs) {
    // Exclude the source track itself
    if (String(candidate.id) === String(sourceSong.id)) continue;
    // Must have valid audio or id
    if (!candidate.id) continue;

    const dna = calculateSongDnaScore(sourceSong, candidate);
    scoredList.push({ song: candidate, dna });
  }

  // 1. Closest Matches: Highest overall score
  const closestMatches = [...scoredList]
    .sort((a, b) => b.dna.overallScore - a.dna.overallScore)
    .slice(0, 16);

  // 2. Artist Kinship: Share at least 1 artist or primary artist
  const artistKinship = scoredList
    .filter((item) => item.dna.dimensions.artist.score > 0)
    .sort((a, b) => b.dna.dimensions.artist.score - a.dna.dimensions.artist.score || b.dna.overallScore - a.dna.overallScore)
    .slice(0, 16);

  // 3. Genre & Language Kinship: Share genre and/or language
  const genreAndLanguageKinship = scoredList
    .filter(
      (item) =>
        item.dna.dimensions.genre.score > 0 ||
        item.dna.dimensions.language.score > 0
    )
    .sort(
      (a, b) =>
        b.dna.dimensions.genre.score + b.dna.dimensions.language.score -
        (a.dna.dimensions.genre.score + a.dna.dimensions.language.score) ||
        b.dna.overallScore - a.dna.overallScore
    )
    .slice(0, 16);

  // 4. Serendipity Matches: Curated horizon
  const serendipityMatches = scoredList
    .filter((item) => item.dna.isSerendipitous)
    .sort((a, b) => {
      // Prioritize tracks with concrete serendipity bridges
      const hasBridgeA = a.dna.serendipityBridge ? 1 : 0;
      const hasBridgeB = b.dna.serendipityBridge ? 1 : 0;
      return hasBridgeB - hasBridgeA || b.dna.overallScore - a.dna.overallScore;
    })
    .slice(0, 12);

  return {
    closestMatches,
    artistKinship,
    genreAndLanguageKinship,
    serendipityMatches,
    allScored: scoredList,
  };
}
