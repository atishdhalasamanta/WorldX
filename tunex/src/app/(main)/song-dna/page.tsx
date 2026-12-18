import type { Metadata } from "next";
import { getSongDnaAnalysis } from "@/app/actions/song-dna";
import { SongDnaClient } from "@/components/song-dna/SongDnaClient";

export const metadata: Metadata = {
  title: "TuneX Song DNA — Intelligent Music Discovery System",
  description:
    "Explore multi-attribute musical kinships, interactive connection maps, artist networks, and cross-genre serendipitous discoveries on TuneX — Powered by WorldX Team.",
};

export const dynamic = "force-dynamic";

interface SongDnaPageProps {
  searchParams: Promise<{ id?: string }>;
}

export default async function SongDnaPage({ searchParams }: SongDnaPageProps) {
  const resolvedParams = await searchParams;
  const songId = resolvedParams?.id || null;

  const initialAnalysis = await getSongDnaAnalysis(songId);

  return (
    <SongDnaClient
      initialAnalysis={initialAnalysis}
      initialSongId={songId || undefined}
    />
  );
}
