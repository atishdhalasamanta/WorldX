import { auth } from "@clerk/nextjs/server";
import { getListeningInsights } from "@/app/actions/listening-insights";
import { ReportsClientView } from "./ReportsClientView";

export const metadata = {
  title: "Monthly Music Reports & Statistics — TuneX",
  description: "Monthly streaming analytics, genre distributions, listening duration trends, and artist breakdowns.",
};

export default async function ReportsPage() {
  const { userId } = await auth();
  const insights = await getListeningInsights(userId || undefined);

  return <ReportsClientView stats={insights} />;
}
