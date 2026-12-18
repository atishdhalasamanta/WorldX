import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getReleaseRadarData, getCatalogueArtists } from "@/lib/release-radar/repository";
import { ReleaseRadarClient } from "@/components/release-radar/ReleaseRadarClient";
import type { ReleaseRadarTab, ReleaseRadarSort } from "@/types/release-radar";

export const metadata: Metadata = {
  title: "Release Radar — TuneX",
  description:
    "Personalized music release tracker. Track new frequencies, upcoming drops, and set release reminders on TuneX.",
};

interface ReleaseRadarPageProps {
  searchParams?:
    | Promise<{
        tab?: string;
        type?: string;
        sort?: string;
        search?: string;
        artistId?: string;
        page?: string;
      }>
    | {
        tab?: string;
        type?: string;
        sort?: string;
        search?: string;
        artistId?: string;
        page?: string;
      };
}

export default async function ReleaseRadarPage({ searchParams }: ReleaseRadarPageProps) {
  const { userId } = await auth();
  const resolvedParams = await Promise.resolve(searchParams);

  const tab = (resolvedParams?.tab || "new") as ReleaseRadarTab;
  const type = (resolvedParams?.type || "all") as "all" | "single" | "album";
  const sort = (resolvedParams?.sort || undefined) as ReleaseRadarSort | undefined;
  const search = resolvedParams?.search || undefined;
  const artistId = resolvedParams?.artistId || undefined;
  const page = resolvedParams?.page ? parseInt(resolvedParams.page, 10) : 1;

  const [data, artists] = await Promise.all([
    getReleaseRadarData(
      {
        tab,
        type,
        sort,
        search,
        artistId,
        page,
        limit: 24,
      },
      userId
    ),
    getCatalogueArtists(userId),
  ]);

  return (
    <ReleaseRadarClient
      initialData={data}
      initialArtists={artists}
      initialTab={tab}
    />
  );
}
