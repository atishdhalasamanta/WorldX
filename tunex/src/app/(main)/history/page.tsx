import { auth } from "@clerk/nextjs/server";
import { getDetailedListeningHistory } from "@/app/actions/listening-insights";
import { HistoryClientView } from "./HistoryClientView";

export const metadata = {
  title: "Listening History — TuneX",
  description: "Review your recent listening sessions, tracks, and music playback history.",
};

export default async function HistoryPage() {
  const { userId } = await auth();
  const historyItems = await getDetailedListeningHistory(userId || undefined, 60);

  return <HistoryClientView initialItems={historyItems} />;
}
