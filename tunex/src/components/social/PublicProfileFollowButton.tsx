"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PublicProfileFollowButton({
  targetUserId,
  initialFollowing,
}: {
  targetUserId: string;
  initialFollowing: boolean;
}) {
  const { isSignedIn } = useUser();
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    if (!isSignedIn) {
      toast.info("Sign in to follow listeners.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/social/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ targetUserId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed");
      }
      setFollowing(Boolean(json.data?.following));
      toast.success(json.data?.following ? "Followed listener" : "Unfollowed listener");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update follow");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      disabled={loading}
      onClick={() => void handleToggle()}
      variant={following ? "outline" : "default"}
      className={cn(
        "rounded-xl text-xs gap-1.5",
        following
          ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-300"
          : "bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white"
      )}
    >
      {following ? (
        <>
          <UserCheck className="size-4" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="size-4" />
          Follow Listener
        </>
      )}
    </Button>
  );
}
