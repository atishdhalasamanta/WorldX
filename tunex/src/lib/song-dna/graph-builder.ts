import type { Song } from "@/lib/playerStore";
import { splitArtistCredits } from "./artist-utils";
import type {
  SongDnaEdge,
  SongDnaGraphData,
  SongDnaNode,
  SongWithDna,
} from "./types";

const DIMENSION_COLORS = {
  artist: "#a855f7", // Violet
  genre: "#06b6d4", // Electric Cyan
  language: "#3b82f6", // Blue
  project: "#ec4899", // Magenta
  mood: "#10b981", // Emerald
  era: "#8b5cf6", // Indigo
  serendipity: "#f59e0b", // Amber
};

/**
 * Builds nodes and edges for the TuneX Song Connection Map.
 */
export function buildSongDnaGraph(
  sourceSong: Song,
  scoredSongs: SongWithDna[],
  maxNodes = 14
): SongDnaGraphData {
  const centerNode: SongDnaNode = {
    id: `song-${sourceSong.id}`,
    type: "source_song",
    label: sourceSong.title,
    subLabel: sourceSong.artist,
    imageUrl: sourceSong.image || (sourceSong.cover_url as string) || "/placeholder-album.png",
    song: sourceSong,
    score: 100,
    color: "#06b6d4",
    glowColor: "rgba(6, 182, 212, 0.6)",
    radius: 36,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    fixed: true,
  };

  const nodes: SongDnaNode[] = [centerNode];
  const edges: SongDnaEdge[] = [];
  const existingNodeIds = new Set<string>([centerNode.id]);

  // Extract primary artists for artist hub nodes (max 2)
  const artistNames = splitArtistCredits(sourceSong.artist || "").slice(0, 2);
  const artistNodeMap = new Map<string, string>(); // artistName -> nodeId

  artistNames.forEach((artistName, idx) => {
    const artistId = `artist-${artistName.toLowerCase().replace(/\s+/g, "-")}`;
    if (!existingNodeIds.has(artistId)) {
      existingNodeIds.add(artistId);
      artistNodeMap.set(artistName.toLowerCase(), artistId);

      // Place artists in distinct polar angles
      const angle = (idx * Math.PI) + (Math.PI / 4);
      const distance = 160;

      const artistNode: SongDnaNode = {
        id: artistId,
        type: "artist",
        label: artistName,
        subLabel: "Primary Artist",
        color: "#ec4899",
        glowColor: "rgba(236, 72, 153, 0.5)",
        radius: 26,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        vx: 0,
        vy: 0,
      };

      nodes.push(artistNode);

      // Edge from center song to artist
      edges.push({
        id: `edge-${centerNode.id}-${artistId}`,
        source: centerNode.id,
        target: artistId,
        weight: 0.9,
        connectionType: "artist",
        color: "#ec4899",
      });
    }
  });

  // Select top candidates across categories to populate the network
  const candidates = scoredSongs.slice(0, maxNodes);
  const totalCandidates = candidates.length;

  candidates.forEach((item, index) => {
    const candidateSong = item.song;
    const nodeId = `song-${candidateSong.id}`;

    if (existingNodeIds.has(nodeId)) return;
    existingNodeIds.add(nodeId);

    // Calculate orbital radius based on score
    // Higher score = closer to center
    const normalizedScore = item.dna.overallScore;
    let distance = 200;
    let radius = 20;

    if (normalizedScore >= 75) {
      distance = 150 + (index % 3) * 20;
      radius = 24;
    } else if (normalizedScore >= 50) {
      distance = 220 + (index % 4) * 25;
      radius = 20;
    } else {
      distance = 300 + (index % 4) * 30;
      radius = 17;
    }

    // Distribute angles evenly around the center with an offset to avoid clustering on top of artists
    const angleStep = (2 * Math.PI) / Math.max(1, totalCandidates);
    const angle = index * angleStep + 0.35;

    const color = DIMENSION_COLORS[item.dna.primaryConnection] || "#06b6d4";

    const songNode: SongDnaNode = {
      id: nodeId,
      type: "related_song",
      label: candidateSong.title,
      subLabel: candidateSong.artist,
      imageUrl: candidateSong.image || (candidateSong.cover_url as string) || "/placeholder-album.png",
      song: candidateSong,
      score: normalizedScore,
      connectionType: item.dna.primaryConnection,
      color,
      glowColor: `${color}88`,
      radius,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      vx: 0,
      vy: 0,
    };

    nodes.push(songNode);

    // Primary edge from source song
    edges.push({
      id: `edge-${centerNode.id}-${nodeId}`,
      source: centerNode.id,
      target: nodeId,
      weight: Math.max(0.2, normalizedScore / 100),
      connectionType: item.dna.primaryConnection,
      color,
      dashed: item.dna.isSerendipitous,
    });

    // Secondary edge: if this candidate matches an artist node, connect them too!
    if (item.dna.dimensions.artist.score >= 20) {
      for (const [artistName, artistNodeId] of artistNodeMap.entries()) {
        if (
          candidateSong.artist &&
          candidateSong.artist.toLowerCase().includes(artistName)
        ) {
          edges.push({
            id: `edge-${artistNodeId}-${nodeId}`,
            source: artistNodeId,
            target: nodeId,
            weight: 0.7,
            connectionType: "artist",
            color: "#ec4899",
            dashed: true,
          });
          break;
        }
      }
    }
  });

  return {
    centerNode,
    nodes,
    edges,
  };
}
