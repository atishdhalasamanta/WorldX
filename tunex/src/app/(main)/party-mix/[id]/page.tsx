import type { Metadata } from "next";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getPartyMixRoom, joinPartyMixRoom } from "@/app/actions/partymix";
import { PartyMixRoomClient } from "@/components/partymix/PartyMixRoomClient";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Radio, ChevronLeft } from "lucide-react";

interface PartyMixRoomPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; code?: string }>;
}

export async function generateMetadata({
  params,
}: PartyMixRoomPageProps): Promise<Metadata> {
  const { id } = await params;
  const res = await getPartyMixRoom(id);
  const title =
    res.success && res.room ? `${res.room.name} — PartyMix` : "TuneX PartyMix";

  return {
    title: `${title} | WorldX TuneX`,
    description: "Collaborative music queue with real-time fair voting.",
  };
}

export default async function PartyMixRoomPage({
  params,
  searchParams,
}: PartyMixRoomPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const { userId } = await auth();
  const user = await currentUser();

  const userName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username ||
        user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ||
        "Listener";

  const userAvatar = user?.imageUrl || null;

  // Auto-join room on page load if user is authenticated
  if (userId) {
    await joinPartyMixRoom({
      roomId: id,
      inviteToken: resolvedSearchParams?.token,
      joinCode: resolvedSearchParams?.code,
    });
  }

  const roomRes = await getPartyMixRoom(id, {
    inviteToken: resolvedSearchParams?.token,
    joinCode: resolvedSearchParams?.code,
  });

  if (!roomRes.success || !roomRes.room) {
    return (
      <div className="relative min-h-[70vh] flex flex-col items-center justify-center px-4 max-w-xl mx-auto text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Radio className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-tx-heading">PartyMix Room Unavailable</h1>
        <p className="text-sm text-violet-300/70">
          {roomRes.error || "This PartyMix room either does not exist, has expired, or has ended."}
        </p>
        <Link href="/party-mix">
          <Button className="rounded-xl bg-violet-600 hover:bg-violet-500 text-tx-heading text-xs px-5 py-2.5">
            <ChevronLeft className="h-4 w-4 mr-1.5" /> Return to PartyMix Lobby
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <PartyMixRoomClient
      initialRoom={roomRes.room}
      initialMembers={roomRes.members}
      initialQueue={roomRes.queue}
      currentUserId={userId}
      currentUserName={userName}
      currentUserAvatar={userAvatar}
    />
  );
}
