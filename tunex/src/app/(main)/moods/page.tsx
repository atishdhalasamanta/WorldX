import type { Metadata } from "next";
import { getSmartRecommendationsBundle } from "@/lib/services/ai-recommendations";
import { MoodDiscoveryClient } from "@/components/moods/MoodDiscoveryClient";

export const metadata: Metadata = {
  title: "Mood Discovery — TuneX",
  description: "Explore music across 12 curated mood dimensions, personalized to your taste.",
};

export const dynamic = "force-dynamic";

export default async function MoodsPage({
  searchParams,
}: {
  searchParams: Promise<{ mood?: string }>;
}) {
  const resolved = await searchParams;
  const bundle = await getSmartRecommendationsBundle({
    mood: resolved?.mood || null,
    limit: 30,
  });

  return (
    <MoodDiscoveryClient
      songs={bundle.personalizedHome}
      initialSavedMoods={bundle.preferenceProfile.selectedMoods}
      initialMood={resolved?.mood}
    />
  );
}
