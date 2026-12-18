import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getPartyMixRooms } from "@/app/actions/partymix";
import { PartyMixLobbyClient } from "@/components/partymix/PartyMixLobbyClient";

export const metadata: Metadata = {
  title: "TuneX PartyMix — Collaborative Music Queue & Fair Voting",
  description:
    "Listen together in real time. Host live collaborative rooms, suggest songs from the TuneX catalogue, and vote democratically on what plays next.",
};

export default async function PartyMixPage() {
  const { userId } = await auth();
  const res = await getPartyMixRooms();
  const rooms = res.success && res.rooms ? res.rooms : [];

  return <PartyMixLobbyClient initialRooms={rooms} userId={userId} />;
}
