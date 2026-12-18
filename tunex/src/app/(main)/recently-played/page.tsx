import Link from "next/link";
import { redirect } from "next/navigation";
import { History, ArrowRight } from "lucide-react";
import { getLibraryData, getUserStats } from "@/app/actions/library";
import { auth } from "@clerk/nextjs/server";
import { buildLoginRedirectUrl } from "@/lib/auth/route-protection";
import { RecentlyPlayed } from "@/components/library/RecentlyPlayed";
import { LibraryHeader } from "@/components/library/LibraryHeader";
import { Button } from "@/components/ui/button";

export default async function RecentlyPlayedPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(buildLoginRedirectUrl("/recently-played"));
  }

  const [data, stats] = await Promise.all([
    getLibraryData(userId),
    getUserStats(userId),
  ]);

  return (
    <div className="min-h-screen bg-[#080B16] text-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-32">
        <LibraryHeader stats={stats} />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-[#F8FAFC]">
              Recently Played Tracks
            </h2>
            <p className="text-xs text-[#8291AA] mt-0.5">
              Frequencies you tuned into recently
            </p>
          </div>
          <Link href="/history">
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-xl border-[#263451] bg-[#111A32] text-[#B8C4D9] hover:text-[#06B6D4] text-xs font-semibold gap-1.5"
            >
              <History className="size-3.5 text-[#06B6D4]" />
              <span>Full Listening History</span>
              <ArrowRight className="size-3" />
            </Button>
          </Link>
        </div>
        <RecentlyPlayed songs={data.recentlyPlayed} />
      </div>
    </div>
  );
}
