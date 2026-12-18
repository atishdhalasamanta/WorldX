import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export default function RegionRestrictedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#111A32] px-4">
      <div className="w-full max-w-md rounded-3xl border border-cyan-500/25 bg-black/80 p-8 text-center text-cyan-100">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-cyan-500/10">
          <ShieldAlert className="size-8 text-cyan-400" />
        </div>

        <h1 className="text-2xl font-bold text-cyan-50">Access unavailable</h1>

        <p className="mt-3 text-sm text-violet-300/70">
          This service is currently unavailable in your region.
        </p>

        <Button asChild className="mt-8 w-full">
          <Link href="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
}
