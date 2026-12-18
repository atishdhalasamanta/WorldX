import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getSocialDirectory } from "@/lib/services/social";
import { SocialHubClient } from "@/components/social/SocialHubClient";

export const metadata: Metadata = {
  title: "Social & Friends Activity — TuneX",
  description: "Connect with friends, follow listeners, explore public profiles, and join shared listening rooms.",
};

export const dynamic = "force-dynamic";

export default async function SocialPage() {
  const { userId } = await auth();
  const { users, friendsActivity } = await getSocialDirectory(userId);

  return <SocialHubClient initialUsers={users} initialActivity={friendsActivity} />;
}
