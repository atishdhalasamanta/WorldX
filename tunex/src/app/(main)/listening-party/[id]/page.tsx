import type { Metadata } from "next";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getListeningRoom, joinListeningRoom } from "@/app/actions/listening-party";
import { ListeningPartyRoomClient } from "@/components/listening-party/ListeningPartyRoomClient";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Radio } from "lucide-react";

interface ListeningPartyRoomPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; passcode?: string }>;
}

export async function generateMetadata({
  params,
}: ListeningPartyRoomPageProps): Promise<Metadata> {
  const { id } = await params;
  const res = await getListeningRoom(id);
  const title = res.success && res.room ? `${res.room.name} — Listening Party` : "TuneX Listening Party";

  return {
    title: `${title} — TuneX`,
    description: "Join this live synchronized TuneX listening room.",
  };
}

export default async function ListeningPartyRoomPage({
  params,
  searchParams,
}: ListeningPartyRoomPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const { userId } = await auth();
  const user = await currentUser();

  const userName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "Listener";

  const userAvatar = user?.imageUrl || null;

  // Auto-join room on page load if user is authenticated
  if (userId) {
    await joinListeningRoom({
      roomId: id,
      inviteToken: resolvedSearchParams?.token,
      passcode: resolvedSearchParams?.passcode,
    });
  }

  const roomRes = await getListeningRoom(id, {
    inviteToken: resolvedSearchParams?.token,
    passcode: resolvedSearchParams?.passcode,
  });

  if (!roomRes.success && !roomRes.requiresPasscode) {
    return (
      <div className="relative min-h-[70vh] flex flex-col items-center justify-center px-4 max-w-xl mx-auto text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Radio className="h-8 w-8 opacity-60" />
        </div>
        <h2 className="text-2xl font-bold text-tx-heading">Party Room Not Found</h2>
        <p className="text-sm text-cyan-200/60 leading-relaxed">
          {roomRes.error || "This party room does not exist or has already expired."}
        </p>
        <div className="pt-2">
          <Link href="/listening-party">
            <Button className="rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-tx-primary font-semibold shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              Back to Party Lobby
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isHost = Boolean(userId && roomRes.room && roomRes.room.hostId === userId);

  return (
    <ListeningPartyRoomClient
      roomId={id}
      initialRoom={roomRes.room || null}
      initialParticipants={roomRes.participants || []}
      initialQueue={roomRes.queue || []}
      initialMessages={roomRes.messages || []}
      currentUserId={userId}
      currentUserName={userName}
      currentUserAvatar={userAvatar}
      isHost={isHost}
      requiresPasscode={roomRes.requiresPasscode}
    />
  );
}
