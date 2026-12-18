import { auth } from "@clerk/nextjs/server";
import { getListeningInsights } from "@/app/actions/listening-insights";
import { WrappedClientView } from "./WrappedClientView";

export const metadata = {
  title: "TuneX Music Wrapped — Your Listening Statistics",
  description: "Explore your real listening time, top songs, artists, albums, genres, languages, and downloadable music reports.",
};

export const dynamic = "force-dynamic";

export default async function WrappedPage() {
  const { userId } = await auth();
  const insights = await getListeningInsights(userId || undefined, "yearly");

  return <WrappedClientView initialStats={insights} isSignedIn={Boolean(userId)} />;
}
