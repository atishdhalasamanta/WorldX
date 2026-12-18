"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";

import { AdminAuthShell } from "@/components/admin-approval/shell";
import { fetchAdminRequestStatus } from "@/lib/admin-approval/client";

function RequestWaitingContent() {
  const router = useRouter();
  const params = useSearchParams();
  const requestId = params.get("id");
  const [status, setStatus] = React.useState<"pending" | "approved" | "rejected">("pending");
  const [reason, setReason] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!requestId) return;
    let active = true;
    const check = async () => {
      try {
        const result = await fetchAdminRequestStatus(requestId);
        if (!active || !result.success || !result.found || !result.status) return;
        setStatus(result.status);
        setReason(result.rejection_reason ?? null);
      } catch {
        // A temporary network error should not interrupt the waiting state.
      }
    };
    void check();
    const interval = window.setInterval(() => void check(), 10_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [requestId]);

  React.useEffect(() => {
    if (status !== "approved") return;
    const timeout = window.setTimeout(() => router.replace("/admin/login"), 3_000);
    return () => window.clearTimeout(timeout);
  }, [router, status]);

  if (!requestId) {
    return <State icon={<XCircle className="size-12 text-cyan-400" />} title="Registration request not found" description="Please submit your administrator registration again." />;
  }

  if (status === "approved") {
    return <State icon={<CheckCircle2 className="size-12 text-emerald-400" />} title="✅ Your request has been approved." description="Preparing your account..." />;
  }

  if (status === "rejected") {
    return <State icon={<XCircle className="size-12 text-cyan-400" />} title="❌ Your administrator request has been rejected." description={reason ? `Reason: ${reason}` : "Please contact an administrator if you need more information."} />;
  }

  return <State icon={<Loader2 className="size-12 animate-spin text-cyan-300" />} title="✔ Registration Submitted Successfully" description="Your administrator registration request has been received. Your request is currently under review. Please wait while an administrator approves your account." status="Pending Approval" />;
}

function State({ icon, title, description, status }: { icon: React.ReactNode; title: string; description: string; status?: string }) {
  return (
    <AdminAuthShell>
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="rounded-full bg-violet-950/40 p-5">{icon}</div>
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-heading">{title}</h1>
          <p className="max-w-md leading-7 text-secondary-text">{description}</p>
        </div>
        {status && <div className="flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200"><Clock3 className="size-4" /> Status: {status}</div>}
      </div>
    </AdminAuthShell>
  );
}

export default function AdminRequestPage() {
  return <Suspense fallback={<AdminAuthShell><div className="flex justify-center"><Loader2 className="size-8 animate-spin" /></div></AdminAuthShell>}><RequestWaitingContent /></Suspense>;
}

