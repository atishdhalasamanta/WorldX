import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getUserMemories } from "@/app/actions/time-capsule";
import { TimeCapsuleClient } from "@/components/time-capsule/TimeCapsuleClient";
import type { TimeCapsuleMemory } from "@/types/time-capsule";

export const metadata: Metadata = {
  title: "TuneX Time Capsule — Musical Memories Journal",
  description:
    "Preserve personal memories, emotional moods, and reflections anchored to the songs that soundtracked your life on TuneX.",
};

export const dynamic = "force-dynamic";

export default async function TimeCapsulePage() {
  const { userId } = await auth();

  // If user is not authenticated, Clerk middleware handles redirection to sign in
  // or getUserMemories safely returns an empty array.
  let initialMemories: TimeCapsuleMemory[] = [];
  if (userId) {
    const res = await getUserMemories();
    if (res.success && res.data) {
      initialMemories = res.data;
    }
  }

  return <TimeCapsuleClient initialMemories={initialMemories} />;
}
