import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getDiscoverData, getFeaturedSections } from "@/app/actions/discover";
import { DiscoverClient } from "@/components/discover/DiscoverClient";

export const metadata: Metadata = {
  title: "Discover Frequencies — TuneX",
  description: "Explore curated sound waves, mood vibrations, and new frequencies on TuneX.",
};

interface DiscoverPageProps {
  searchParams:
    | Promise<{
        genre?: string;
        mood?: string;
        language?: string;
        sort?: string;
        search?: string;
        page?: string;
      }>
    | {
        genre?: string;
        mood?: string;
        language?: string;
        sort?: string;
        search?: string;
        page?: string;
      };
}

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const { userId } = await auth();
  const resolvedParams = await Promise.resolve(searchParams);

  const filters = {
    genre: resolvedParams?.genre,
    mood: resolvedParams?.mood,
    language: resolvedParams?.language,
    sort: resolvedParams?.sort,
    search: resolvedParams?.search,
    page: resolvedParams?.page ? parseInt(resolvedParams.page, 10) : 1,
    limit: 20,
  };

  const [data, featured] = await Promise.all([
    getDiscoverData(filters),
    getFeaturedSections(filters.mood, userId || undefined),
  ]);

  return (
    <DiscoverClient
      initialData={data}
      initialFeatured={featured}
      initialFilters={filters}
    />
  );
}
