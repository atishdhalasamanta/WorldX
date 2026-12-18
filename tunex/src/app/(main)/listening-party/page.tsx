import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getListeningRooms } from "@/app/actions/listening-party";
import { ListeningPartyLobbyClient } from "@/components/listening-party/ListeningPartyLobbyClient";

export const metadata: Metadata = {
  title: "Listening Party — TuneX Frequencies",
  description:
    "Synchronized live music listening rooms with friends. Host audio rooms, suggest upcoming tracks, and vote in real-time.",
};

export default async function ListeningPartyPage() {
  const { userId } = await auth();
  const res = await getListeningRooms("all");
  const rooms = res.success && res.rooms ? res.rooms : [];

  return <ListeningPartyLobbyClient initialRooms={rooms} userId={userId} />;
}
